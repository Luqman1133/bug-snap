# Contributing

Thanks for helping improve Bug Snap!

## Quick start
1. Fork the repo and clone it.
2. Create a branch: `git checkout -b feature/my-change`
3. Make your change. Keep it dependency-free (plain JS).
4. Check syntax: `node --check popup.js report.js page-hooks.js`
5. Load the folder via `chrome://extensions` → Load unpacked, then test on a few real sites (capture, recording on a page with errors, every annotation tool, copy and download).
6. Open a pull request describing what and why.

## Good first issues
- Redo support
- Blur tool
- Circle / highlighter tool
- Full-page capture

## Rules
- Request the minimum permissions. Explain any new permission in the PR.
- Never use `innerHTML` with page-provided text.
- No remote code, no analytics, nothing uploaded without an explicit user action.
