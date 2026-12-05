# Bug Snap

[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![Version](https://img.shields.io/badge/version-1.0.0-e11d48.svg)](https://github.com/Luqman1133/bug-snap/raw/main/releases/bug-snap-1.0.0.zip)
[![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-orange.svg)](#how-it-works-for-developers)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

**Report bugs in 30 seconds, not 10 minutes.** Click the icon, annotate the screenshot, and Bug Snap attaches your browser, screen size, page URL and the console errors it recorded. Copy a finished report for Jira, GitHub or Slack.

Made for QA testers, developers, designers and anyone who sends bug reports.

![Report editor](docs/screenshots/report-editor.png)

## Download

| Option | Link |
|---|---|
| **Extension ZIP (recommended)** | [⬇ Download bug-snap-1.0.0.zip](https://github.com/Luqman1133/bug-snap/raw/main/releases/bug-snap-1.0.0.zip) |
| Clone the source | `git clone https://github.com/Luqman1133/bug-snap.git` |

Chrome Web Store: *coming soon*.

## Install (Developer mode, 1 minute)

1. Download and **unzip** the ZIP (keep the folder somewhere permanent).
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the unzipped folder.
4. Pin the extension (puzzle icon) for one-click access.

Works in Chrome, Edge, Brave and other Chromium browsers.

## How to use

**Quick report**
1. On the page with the bug, click the Bug Snap icon → **Capture & report**.
2. A report tab opens with your screenshot. Draw arrows and boxes, add text, and **Hide** private data.
3. Fill in the title, steps and expected/actual result.
4. **Copy screenshot**, then **Copy report (Markdown)** or **Copy for Jira**. Paste both into your ticket.

**Catch console errors too**
1. Click the icon → **Start recording errors**.
2. Reproduce the bug on the page.
3. Click the icon again (it shows how many events were caught) → **Capture & report**.
4. The report lists console errors, uncaught exceptions, unhandled promise rejections, failed images/scripts and failed network requests (4xx/5xx or no response).

![Popup while recording](docs/screenshots/popup-recording.png)

## Features

- **Annotate**: arrow, box, freehand pen, text, four colours, undo (`Ctrl+Z`), clear
- **Hide tool**: permanently blacks out emails, names, tokens before you share. Pixels are covered in the exported image, not just masked on screen
- **Auto-captured environment**: page URL and title, browser and version, OS, viewport, screen and pixel ratio, language, timezone, scroll position, connection type, timestamp
- **Error recorder**: console errors and warnings, exceptions, promise rejections, resource load failures, failed `fetch` and `XMLHttpRequest` calls
- **Copy screenshot** to the clipboard as a PNG, or **download** it
- **Markdown** report (GitHub, Notion, Slack, email) and **Jira** markup report
- Choose whether the error log is included
- Light and dark mode
- **Nothing is uploaded.** Everything stays in your browser

## Privacy and security

- Minimal permissions: `activeTab`, `scripting`, `storage`, `clipboardWrite`. No access to your browsing unless you click the icon.
- The screenshot is held in the browser's **session storage** only to hand it to the report tab. It is cleared when you close the browser.
- Error recording is **off by default** and only starts when you press the button on that page. It records messages (up to 200 per page), never page content, cookies or form values.
- Page text, URLs and error messages shown in the report are inserted as plain text, never as HTML.
- Always use **Hide** on anything private before sharing a screenshot. Error messages can contain private data too, so review the list or untick "Include in report".

See [PRIVACY.md](PRIVACY.md).

## How it works (for developers)

```
bug-snap/
├── manifest.json     # MV3. Permissions: activeTab, scripting, storage, clipboardWrite
├── popup.html/.css/.js   # Capture button, start/stop recording
├── page-hooks.js     # Injected into the page (MAIN world) only when recording
├── report.html/.css/.js  # Annotation editor, environment, logs, report generators
└── icons/
```

- **Capture**: `chrome.tabs.captureVisibleTab` → environment read via `chrome.scripting.executeScript` → everything saved to `chrome.storage.session` → `report.html` opens in a new tab.
- **Recorder**: `page-hooks.js` runs in the page's own JavaScript world so it can wrap `console.error`, `console.warn`, `fetch` and `XMLHttpRequest`, and listen for `error` (capture phase, which also catches failed images and scripts) and `unhandledrejection`. Events are kept in `window.__bugsnap.logs`. The popup finds out whether recording is active by reading that object, so no background process is needed.
- **Editor**: the screenshot is the base layer of a `<canvas>`. Annotations are stored as shapes and redrawn on every change, which makes undo exact. Export flattens everything to a PNG.

More detail: [docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md)

## Improve it yourself

| I want to... | Edit |
|---|---|
| Add another annotation tool (circle, highlighter) | `drawShape()` and the tool buttons in `report.js` / `report.html` |
| Change the report format or fields | `markdown()` / `jira()` and the form in `report.js` / `report.html` |
| Record more event types (e.g. `console.log`) | The `forEach(['error','warn'])` block in `page-hooks.js` |
| Change the log limit | `logs.length >= 200` in `page-hooks.js` |
| Add severity levels or labels | The `<select id="severity">` in `report.html` |
| Change colors | CSS variables at the top of `report.css` and `popup.css` |

Full guide with a worked example: [docs/CUSTOMIZE.md](docs/CUSTOMIZE.md)

## Known limitations

- Captures the **visible area** of the tab, not the full page. Scroll to the problem first.
- Error recording starts when you press the button and is **lost if the page reloads or navigates**. Errors from before that moment are not available.
- Cross-origin script errors may appear as "Script error." because browsers hide details.
- Browser pages (`chrome://`) and the Chrome Web Store cannot be captured.
- Text tool is single-line. There is no redo and no moving of existing annotations yet.
- Very large screenshots are saved as high-quality JPEG instead of PNG to fit the browser's storage limit.

## Roadmap

- [ ] Full-page and selected-area capture
- [ ] Screen recording / GIF of the last 10 seconds
- [ ] Send directly to Jira, GitHub or Linear (opt-in, with your own token)
- [ ] Redo, move and resize annotations
- [ ] Blur tool and automatic detection of emails
- [ ] Chrome Web Store release

## Permissions explained

| Permission | Why |
|---|---|
| `activeTab` | Capture and read the page only when you click the icon |
| `scripting` | Read page details and, if you ask, install the error recorder |
| `storage` | Session storage to pass the screenshot to the report tab (cleared when the browser closes) |
| `clipboardWrite` | Copy the screenshot and reports |

## Tested

Tested in real Chromium on a page that deliberately produces a console error, an uncaught exception, an unhandled promise rejection, a failed API call and a broken image: all five were recorded; the screenshot, environment and error list appear in the report; every annotation tool works (including hiding data, undo and the text box); the Markdown and Jira reports, copied screenshot (PNG on the clipboard) and downloaded PNG are correct; HTML in the page title is shown as text; stopping the recorder restores the page. The automated browser cannot click the toolbar icon, so the test build granted host access in place of the `activeTab` permission a real click gives; the shipped manifest uses `activeTab` only. Not yet tested across many real-world sites. Please [open an issue](https://github.com/Luqman1133/bug-snap/issues) if capture or recording fails on a page.

## License

MIT. See [LICENSE](LICENSE).
