# How Bug Snap works

## 1. Popup (popup.js)
When you click the icon, Chrome grants `activeTab` for that tab. The popup asks the page whether the recorder is running by reading `window.__bugsnap` in the MAIN world and shows either the idle or the "Recording N events" panel.

**Capture & report**
1. `chrome.tabs.captureVisibleTab` takes the PNG (falls back to JPEG if the data URL is over ~6.5 MB).
2. `collectEnv()` reads URL, title, user agent, language, timezone, viewport, screen, pixel ratio, scroll, connection and time from the page.
3. `readLogs()` copies `window.__bugsnap.logs` (empty if not recording).
4. Everything is stored under `bugsnap` in `chrome.storage.session`, then `report.html` opens in a new tab.

## 2. Recorder (page-hooks.js)
Injected with `chrome.scripting.executeScript({ world: 'MAIN', files: [...] })`, because wrapping `console` and `fetch` only works in the page's own world.

| Source | How |
|---|---|
| `console.error` / `console.warn` | Wrapped; original is still called |
| Uncaught exceptions | `window` `error` event (capture phase) |
| Failed images, scripts, stylesheets | The same capture-phase `error` event, `e.target` is the element |
| Unhandled promise rejections | `unhandledrejection` event |
| `fetch` | Wrapped; logs non-OK responses and network failures |
| `XMLHttpRequest` | `open` wrapped; `loadend` logs status 0 or >= 400 |

At most 200 events of up to 600 characters each. `window.__bugsnap.stop()` restores every original function and listener.

## 3. Report editor (report.js)
- The screenshot is drawn to a canvas at its real pixel size and displayed scaled to fit.
- Annotations are objects (`arrow`, `rect`, `pen`, `text`, `hide`). Every change redraws the base image plus all shapes, so **undo is exact**.
- Mouse positions are converted from CSS pixels to canvas pixels (`canvas.width / rect.width`). Line width and text size scale the same way, so annotations look the same on any screen.
- The text tool overlays an `<input>`; the canvas `mousedown` calls `preventDefault()` so the input keeps focus.
- **Hide** draws opaque black rectangles into the pixels, so exported images cannot be "un-hidden".
- Export: `canvas.toBlob('image/png')` for clipboard (`ClipboardItem`) and download.

## 4. Reports
`markdown()` and `jira()` build the text from the form fields, the environment rows and (if ticked) the first 30 log lines. Everything from the page is written with `textContent`, never `innerHTML`.
