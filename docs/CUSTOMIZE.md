# Customize and extend

## Add a "circle" tool
1. `report.html`: add `<button data-tool="circle" class="tool">&#9711; Circle</button>` to the toolbar.
2. `report.js`, in `drawShape(s)`:

```js
} else if (s.type === 'circle') {
  var cx = (s.x1 + s.x2) / 2, cy = (s.y1 + s.y2) / 2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, Math.abs(s.x2 - s.x1) / 2, Math.abs(s.y2 - s.y1) / 2, 0, 0, Math.PI * 2);
  ctx.stroke();
}
```
No other change is needed: the mouse handlers already store `x1,y1,x2,y2` for any tool name.

## Record `console.log` as well
In `page-hooks.js` change `['error', 'warn']` to `['error', 'warn', 'log']`. Be careful: noisy pages will hit the 200 event limit quickly.

## Add fields to the report
Add an input to `report.html` (for example `<input id="build">`), read it in `fields()` in `report.js`, and print it in `markdown()` and `jira()`.

## Save the form between tabs
Store values in `chrome.storage.local` on `input` events and restore them in the boot section of `report.js`.

## Test your change
1. Edit the code and press reload on the extension in `chrome://extensions`.
2. Open a page, click the icon, capture.
3. For debugging, `popup.html?tabId=<id>` can be opened in a normal tab (needs host access for that tab).

## Build a release ZIP
`manifest.json` must be at the ZIP root:
```bash
zip -r bug-snap-1.0.0.zip manifest.json popup.html popup.css popup.js page-hooks.js report.html report.css report.js icons LICENSE PRIVACY.md
```
Publishing: see [PUBLISHING.md](PUBLISHING.md).
