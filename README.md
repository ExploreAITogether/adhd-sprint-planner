# ADHD Sprint Planner

Type or say everything that's in your head. The app turns it into one to five small tasks, and you check them off.

It's free, there's no account, and your tasks are saved on your own computer. Made by [Explore AI Together](https://exploreaitogether.com).

![Five sample tasks in the app, with two checked off](docs/images/sprint.png)

## Download

### [⬇ Download for Mac](https://github.com/ExploreAITogether/adhd-sprint-planner/releases/latest/download/ADHD-Sprint-Planner-Mac.dmg)

macOS 10.15 or newer, any Mac

### [⬇ Download for Windows](https://github.com/ExploreAITogether/adhd-sprint-planner/releases/latest/download/ADHD-Sprint-Planner-Windows-setup.exe)

Windows 10 or 11, 64-bit

You don't need anything else on this page. The files listed above are the app's source code.

## Install it

Your computer will warn you the first time, because certifying an app costs money and I haven't done that for a free one. Only continue if you downloaded it from this page.

**Mac**

1. Open the downloaded file and drag the app into **Applications**.
2. Open the app from Applications. Your Mac will say it can't verify it. Click **Done**.
3. Open **System Settings → Privacy & Security**, scroll down, click **Open Anyway**, and confirm.

The **Open Anyway** button only shows for about an hour after step 2. If it's gone, open the app again. You'll repeat steps 2 and 3 when you install a new version.

**Windows**

1. Open the downloaded file.
2. If a blue "Windows protected your PC" box appears, click **More info**, then **Run anyway**.
3. Follow the installer.

## Add your free Gemini key

The app uses Google's Gemini to sort your thoughts, and Google needs to know who's asking. A key is a long password that does that. It's free and doesn't need a credit card. You must be 18 or older.

1. Go to [Google AI Studio](https://aistudio.google.com/apikey) and sign in with a Google account.
2. Copy the key it made for you, or click **Create API key** if there isn't one.
3. In the app, click **Add key in Settings**, paste the key, and click **Save**. The app checks it with Google and tells you if it was accepted.

Treat the key like a password and don't share it.

## What happens to what you type

- **Saved on your computer:** your tasks, history, settings and key. I can't see any of it.
- **Sent to Google:** the text of a brain dump when you click **Make tasks**, and a task's title and tags when you click **Help**.
- **On the free tier, Google can use that text to improve its products, and human reviewers may read it.** Google says not to submit sensitive, confidential or personal information. Keep names, health details and work secrets out of your brain dumps. The rules are different in the EEA, Switzerland and the UK, and for paid keys: there, Google doesn't use your text to improve its products. See [Google's terms](https://ai.google.dev/gemini-api/terms).
- **Voice input** uses your system's speech recognition, which may send audio to Apple or Microsoft.

## If something goes wrong

| What you see | What to do |
|---|---|
| Google or Gemini didn't accept your key | Copy the whole key from AI Studio again and paste it into Settings. Keys from ChatGPT or Claude don't work here. |
| Google wants a quick phone check | Go to [your AI Studio projects](https://aistudio.google.com/projects), click **Verify project**, and scan the code with your phone. |
| You've hit Gemini's free-tier limit | Wait a minute and try again. If it keeps happening, try tomorrow. |
| Windows says Smart App Control blocked the app | This Windows 11 protection blocks apps without a paid certificate, and it can't be skipped for just one app. I don't recommend turning it off for this. |
| The microphone button is missing or doesn't work | Click in the text box and use your computer's own dictation. On Windows, press **Windows key + H**. |
| Something else | [Tell me what happened](https://github.com/ExploreAITogether/adhd-sprint-planner/issues/new/choose) (needs a free GitHub account) or email me from the [About page](https://exploreaitogether.com/about/). |

**To update:** download the newest version above and install it over the old one. Your tasks and settings stay put.

**To remove it:** on a Mac, drag the app from Applications to the Trash. On Windows, uninstall it from **Settings → Apps**. Your saved tasks stay in this folder until you delete it:

- Mac: `~/Library/Application Support/com.adhd-sprint-planner.app`
- Windows: `%APPDATA%\com.adhd-sprint-planner.app`

## What else it does

- **Help** writes a prompt for a task that you can paste into Claude or ChatGPT.
- **History** keeps every sprint. Search it, filter by tag, or save it as a text file.
- **Day themes** give each weekday a focus, like "📝 Writing".
- Light and dark modes, and sounds you can turn off.

## For developers

Built with Tauri, React and SQLite. See the [developer guide](docs/DEVELOPMENT.md) to run it or build it yourself. The original spec, prompts and AI code review are in [docs/history](docs/history).

[MIT license](LICENSE): use it, change it, share it.
