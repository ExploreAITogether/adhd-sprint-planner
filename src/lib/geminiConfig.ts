import { getSettings } from './database';

/** Must be a model with free-tier access: nearly every user is on a free key. */
const GEMINI_MODEL_URL =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite';

export const GEMINI_API_URL = `${GEMINI_MODEL_URL}:generateContent`;

/** Where users create a free Gemini API key. Linked from Settings and the first-run notice. */
export const GEMINI_KEY_URL = 'https://aistudio.google.com/apikey';

/** Setup guide links; each URL is explicitly allowed in the Tauri opener scope. */
export const GOOGLE_BILLING_URL = 'https://console.cloud.google.com/billing';
export const GOOGLE_BILLING_HELP_URL = 'https://docs.cloud.google.com/billing/docs/how-to/modify-project';

export const MISSING_API_KEY_MESSAGE =
  'Add your free Gemini API key in Settings to turn brain dumps into tasks.';

export const INVALID_API_KEY_MESSAGE =
  "Gemini didn't accept your API key. Double-check it in Settings.";

export const VERIFY_PROJECT_MESSAGE =
  'Google wants a quick phone check before this key can use the free tier. Go to aistudio.google.com/projects, click "Verify project", scan the code with your phone, then try again.';

export const UNSUPPORTED_REGION_MESSAGE =
  "Google doesn't offer the Gemini API where you are, so the app can't make tasks for you. If you're on a VPN, try turning it off.";

export const RETIRED_MODEL_MESSAGE =
  'Google has retired the AI model this version of the app uses. Download the newest version of ADHD Sprint Planner to fix it.';

export const GEMINI_BUSY_MESSAGE =
  "Gemini is overloaded right now. That's on Google's side, not yours. Give it a minute and try again.";

export const GEMINI_RATE_LIMIT_MESSAGE =
  "You've hit Gemini's free-tier limit for now. Wait a minute and try again. If it keeps happening, today's free quota may be used up.";

/** Thrown when an AI feature is used before a key has been saved in Settings. */
export class MissingApiKeyError extends Error {
  constructor() {
    super(MISSING_API_KEY_MESSAGE);
    this.name = 'MissingApiKeyError';
  }
}

/**
 * Read the user's Gemini API key from local settings (bring-your-own-key).
 * The key is never baked into the bundle; it lives only in the app's SQLite
 * database on the user's machine.
 */
export async function getApiKey(): Promise<string> {
  const settings = await getSettings();
  const key = settings.api_key?.trim();
  if (!key) {
    throw new MissingApiKeyError();
  }
  return key;
}

/** True when a non-empty key is saved in Settings. */
export async function hasApiKey(): Promise<boolean> {
  try {
    const settings = await getSettings();
    return Boolean(settings.api_key?.trim());
  } catch {
    return false;
  }
}

/**
 * Request headers for Gemini calls. The key goes in a header rather than a
 * `?key=` query parameter so it never lands in URL logs.
 */
export function geminiHeaders(apiKey: string): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    'x-goog-api-key': apiKey,
  };
}

export type GeminiErrorKind =
  | 'timeout'
  | 'network'
  | 'busy'
  | 'rate-limit'
  | 'invalid-key'
  | 'verify-project'
  | 'unsupported-region'
  | 'retired-model'
  | 'http';

/** Problems the user has to act on, so their message must never be hidden. */
const USER_FIXABLE_KINDS = new Set<GeminiErrorKind>([
  'invalid-key',
  'verify-project',
  'unsupported-region',
  'retired-model',
]);

/** A failed Gemini call, with a user-facing message and a kind callers can branch on. */
export class GeminiRequestError extends Error {
  readonly kind: GeminiErrorKind;
  readonly status?: number;

  constructor(kind: GeminiErrorKind, message: string, status?: number) {
    super(message);
    this.name = 'GeminiRequestError';
    this.kind = kind;
    this.status = status;
  }
}

/** True for a missing key or any Gemini error the user has to act on. */
export function isUserFixable(err: unknown): err is Error {
  return (
    err instanceof MissingApiKeyError ||
    (err instanceof GeminiRequestError && USER_FIXABLE_KINDS.has(err.kind))
  );
}

/**
 * Turn a failed response into a message the user can act on. Status alone isn't
 * enough: Gemini answers a mistyped key with 400 (API_KEY_INVALID), not 401,
 * and uses 403 both for rejected keys and for projects awaiting verification.
 */
function toRequestError(status: number, body: string): GeminiRequestError {
  if (body.includes('FREE_TIER_VERIFICATION_REQUIRED') || body.includes('must be verified before')) {
    return new GeminiRequestError('verify-project', VERIFY_PROJECT_MESSAGE, status);
  }
  if (body.includes('User location is not supported')) {
    return new GeminiRequestError('unsupported-region', UNSUPPORTED_REGION_MESSAGE, status);
  }
  if (status === 401 || status === 403 || body.includes('API_KEY_INVALID')) {
    return new GeminiRequestError('invalid-key', INVALID_API_KEY_MESSAGE, status);
  }
  if (status === 404) {
    return new GeminiRequestError('retired-model', RETIRED_MODEL_MESSAGE, status);
  }
  if (status === 429) {
    return new GeminiRequestError('rate-limit', GEMINI_RATE_LIMIT_MESSAGE, status);
  }
  if (RETRYABLE_STATUSES.has(status)) {
    return new GeminiRequestError('busy', GEMINI_BUSY_MESSAGE, status);
  }
  return new GeminiRequestError(
    'http',
    `Something went wrong with the AI (error ${status}). Please try again.`,
    status
  );
}

// Gemini returns 503 ("model is overloaded") and other 5xx errors in short
// bursts, especially on the free tier. These usually clear within seconds, so
// retry them a couple of times before bothering the user. 429 is a quota
// limit, so retrying straight away wouldn't help.
const RETRYABLE_STATUSES = new Set([500, 502, 503, 504]);
const RETRY_DELAYS_MS = [1_500, 4_000];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function send(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new GeminiRequestError('timeout', "That took too long. Let's try again.");
    }
    throw new GeminiRequestError('network', "Couldn't connect to AI. Check your internet and try again.");
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * POST a generateContent request with the saved key, retrying transient
 * server errors. Throws MissingApiKeyError or GeminiRequestError, whose
 * message is safe to show the user as-is.
 */
export async function requestGemini(body: unknown, timeoutMs: number): Promise<GeminiResponse> {
  const apiKey = await getApiKey();

  for (let attempt = 0; ; attempt++) {
    const response = await send(
      GEMINI_API_URL,
      { method: 'POST', headers: geminiHeaders(apiKey), body: JSON.stringify(body) },
      timeoutMs
    );

    if (response.ok) {
      return (await response.json()) as GeminiResponse;
    }

    if (RETRYABLE_STATUSES.has(response.status) && attempt < RETRY_DELAYS_MS.length) {
      await sleep(RETRY_DELAYS_MS[attempt]);
      continue;
    }

    const errorBody = await response.text().catch(() => '');
    console.error(`Gemini request failed (${response.status}):`, errorBody);

    throw toRequestError(response.status, errorBody);
  }
}

/**
 * Check a key with Google without generating anything (it only looks up the
 * model, so no brain dump text is sent). Throws GeminiRequestError if it fails.
 */
export async function checkApiKey(apiKey: string): Promise<void> {
  const response = await send(GEMINI_MODEL_URL, { headers: { 'x-goog-api-key': apiKey } }, 10_000);
  if (!response.ok) {
    throw toRequestError(response.status, await response.text().catch(() => ''));
  }
}

export interface GeminiResponse {
  candidates?: {
    content?: {
      parts?: {
        text?: string;
      }[];
    };
  }[];
  error?: {
    message?: string;
  };
}
