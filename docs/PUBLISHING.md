# Publishing to the Chrome Web Store

1. Create a developer account at https://chrome.google.com/webstore/devconsole (one-time $5 fee).
2. Upload `bug-snap-1.0.0.zip`.
3. Add 1 to 5 screenshots (1280x800 or 640x400). Resize the images in `docs/screenshots/`.
4. Privacy: link `PRIVACY.md` and declare that no user data is collected or transmitted.
5. Permission justifications:
   - `activeTab`: capture and read the current page only after the user clicks the icon.
   - `scripting`: read page details (URL, viewport) and, only if the user presses "Start recording errors", inject the error recorder.
   - `storage`: session storage to pass the screenshot from the popup to the report tab.
   - `clipboardWrite`: copy the screenshot and report text.
6. Submit. Minimal permissions usually mean a faster review.

## Suggested listing

**Name:** Bug Snap: Screenshot Bug Reporter with Console Errors

**Short description:** Capture, annotate and report bugs in seconds. Auto-attaches browser info and console errors. Copy for Jira or GitHub.

**Description:**
Bug Snap turns a bug into a ready-to-paste report in about 30 seconds. Click the icon, annotate the screenshot (arrows, boxes, text, and a Hide tool for private data), and get your page URL, browser, OS, screen size and timestamp filled in automatically. Start the error recorder before reproducing the bug to attach console errors, exceptions and failed network requests. Copy the screenshot and a Markdown or Jira report with one click. No accounts, no uploads: everything stays in your browser.
