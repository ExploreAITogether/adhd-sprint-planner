# Developer guide

For people who want to run or change the code. To just use the app, see the [README](../README.md).

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | [Tauri 2](https://tauri.app/) (Rust backend, web frontend) |
| Frontend | React 19 + TypeScript 5.9 |
| Styling | Tailwind CSS 4 + CSS custom properties |
| Build | Vite 7 |
| AI | [Gemini 3.5 Flash-Lite](https://ai.google.dev/) (free tier) |
| Database | SQLite via `tauri-plugin-sql` |
| Audio | Web Audio API |
| Voice | Web Speech API |

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 18+
- [Rust](https://www.rust-lang.org/tools/install) (latest stable)
- Platform build tools:
  - **macOS**: Xcode Command Line Tools (`xcode-select --install`)
  - **Windows**: [Visual Studio Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) with "Desktop development with C++"
  - **Linux**: `sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev`
- A [Gemini API key](https://aistudio.google.com/apikey) (free) -- entered inside the app, see below

### Setup

```bash
# Clone the repo
git clone https://github.com/ExploreAITogether/adhd-sprint-planner.git
cd adhd-sprint-planner

# Install dependencies
npm install

# Run in development
npm run tauri dev
```

### Gemini API key (bring your own)

The app does not ship with an API key. On first launch you'll see a notice
above the brain dump box; click **Add key in Settings** (or the gear icon),
paste a key from [Google AI Studio](https://aistudio.google.com/apikey), and
press **Save**. The app checks the key with Google as it saves. Settings also has a
**How to use Gemini’s free tier** guide below the key field.

For a new key, create a project in Google AI Studio and leave its billing tier
on **Free**. Setting up billing or buying prepaid credits isn't required for
free-tier access. Model availability, region eligibility, and usage limits apply.

If your key's project already uses Tier 1 or another paid tier:

1. In AI Studio, identify the project linked to your key.
2. Open [Google Cloud Billing](https://console.cloud.google.com/billing) and
   select that project's billing account.
3. Scroll down the left sidebar to **Billing management → Account management**.
4. Under **Projects linked to this billing account**, find your project and
   click the **three dots (⋮) in its Actions column**.
5. Choose **Disable billing** and confirm for that project.

This returns Gemini API access to the free tier. Other paid services in the
project will stop, some cloud resources may be deleted, and existing charges
still apply. Check for other services before confirming. If the project already
shows **Free**, no change is needed. After switching, try making tasks in the app.
See [Google's billing instructions](https://docs.cloud.google.com/billing/docs/how-to/modify-project)
for details.

The key is stored in the app's local SQLite database on your machine and is
sent only to Google's Gemini API, in a request header, when you parse a brain
dump or generate a "Help Me" prompt. No `.env` file or rebuild is needed to
change or rotate it.

## Building for Release

### GitHub Actions (recommended — builds both platforms)

The [Release workflow](../.github/workflows/release.yml) builds installers for
**macOS** (universal binary: Apple Silicon + Intel) and **Windows** (.exe) and
attaches them to a draft GitHub Release. The file names never include the version,
so `releases/latest/download/ADHD-Sprint-Planner-Mac.dmg` and
`releases/latest/download/ADHD-Sprint-Planner-Windows-setup.exe` always download the
newest release. The README and blog link straight to them, so don't rename them.

No secrets are needed: the build contains no API key. Each user adds their
own Gemini key in Settings after installing.

**To cut a release**, either:

```bash
# Option A: push a version tag
git tag v1.2.1
git push origin v1.2.1

# Option B: trigger manually
gh workflow run release.yml
```

Then test the draft's installers (see the [README](../README.md#install-it) for the install
steps) and publish it from the GitHub Releases page.

> Bumping the version: update `version` in `package.json`,
> `src-tauri/tauri.conf.json`, and `src-tauri/Cargo.toml`, then tag to match.
> The Settings footer reads the version at runtime.

### Local build — macOS

```bash
npm run tauri build
```

Outputs:
- `.app` bundle in `src-tauri/target/release/bundle/macos/`
- `.dmg` installer in `src-tauri/target/release/bundle/dmg/`

If GitHub has no Mac runner free ("The job was not acquired by Runner"), build the
release installer on a Mac instead. The flags keep your home folder path out of the
public file:

```bash
rustup target add x86_64-apple-darwin
RUSTFLAGS="--remap-path-prefix=$HOME=/build" CFLAGS="-ffile-prefix-map=$HOME=/build" \
  npm run tauri build -- --target universal-apple-darwin --bundles dmg
```

Rename the result to `ADHD-Sprint-Planner-Mac.dmg` and add it to the draft with
`gh release upload`.

### Local build — Windows

```bash
npm run tauri build
```

Outputs:
- `.exe` in `src-tauri/target/release/`
- `.msi` installer in `src-tauri/target/release/bundle/msi/`
- NSIS installer in `src-tauri/target/release/bundle/nsis/`

### Code Signing

Releases are not signed with a paid certificate, which is why the install steps above include a warning.

- **macOS**: Builds are ad-hoc signed (`bundle.macOS.signingIdentity: "-"` in `tauri.conf.json`). Without that, macOS reports a downloaded copy as damaged and offers no Open Anyway. Removing the warning needs an Apple Developer account ($99/year) for Developer ID signing and notarization: replace the `-` identity and add `APPLE_CERTIFICATE`, `APPLE_CERTIFICATE_PASSWORD`, `APPLE_SIGNING_IDENTITY`, `APPLE_ID`, `APPLE_PASSWORD`, and `APPLE_TEAM_ID` as secrets passed to the release workflow. See the [Tauri macOS signing docs](https://v2.tauri.app/distribute/sign/macos/).
- **Windows**: SmartScreen warns about unsigned installers. Removing the warning needs a code signing certificate. See the [Tauri Windows signing docs](https://v2.tauri.app/distribute/sign/windows/).

## Project Structure

```
src/                        # React frontend
  components/
    LandingScreen.tsx       # Brain dump input
    SprintView.tsx          # Active sprint with task cards
    TaskCard.tsx            # Individual task with animations
    HistoryView.tsx         # Past sprints with search & export
    HelpPromptModal.tsx     # AI prompt generator modal
    SettingsModal.tsx       # Settings panel
    ErrorBoundary.tsx       # Global error handler
  contexts/
    ThemeContext.tsx         # Light/dark/system theme provider
  hooks/
    useSpeechRecognition.ts # Voice input hook
  lib/
    database.ts             # SQLite operations
    gemini.ts               # Gemini API integration
    promptGenerator.ts      # Help prompt generation
    sounds.ts               # Web Audio sound effects
  types/
    index.ts                # TypeScript interfaces
  App.tsx                   # Main app with view routing
  index.css                 # Theme variables & animations

src-tauri/                  # Rust backend
  src/
    lib.rs                  # Tauri plugin initialization
    main.rs                 # Entry point
  capabilities/
    default.json            # Security permissions
  tauri.conf.json           # App configuration
  Cargo.toml                # Rust dependencies
```

## Testing Checklist

- [ ] App launches without errors
- [ ] Text brain dump creates tasks correctly
- [ ] Voice input works in an installed build, on both Mac and Windows
- [ ] Tasks check off with animations and sounds
- [ ] Progress bar and celebration on sprint completion
- [ ] History view loads and displays grouped by date
- [ ] Search filters by title and `#tag` syntax
- [ ] Markdown export creates valid file
- [ ] Help prompts generate and cache correctly
- [ ] Settings persist across app restart
- [ ] Fresh install shows the "add a Gemini key" notice; saving a key in Settings enables parsing and Help Me prompts
- [ ] Saving a made-up key in Settings says Google didn't accept it; saving a real one says Google accepted it
- [ ] Making tasks with a rejected key shows a message pointing at Settings
- [ ] Clear key in Settings brings the first-run notice back, and AI calls ask for a key again
- [ ] Theme switching (light/dark/system) works
- [ ] Window resizing down to 400px minimum width
- [ ] Error boundary catches unexpected crashes
- [ ] Offline: history viewable, AI shows connection error
- [ ] API rate limit shows friendly message
