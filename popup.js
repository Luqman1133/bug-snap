(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var tab = null;

  function notice(msg) { var n = $('notice'); n.textContent = msg; n.hidden = !msg; }
  function run(opts) {
    return chrome.scripting.executeScript(Object.assign({ target: { tabId: tab.id } }, opts)).then(function (r) { return r && r[0] ? r[0].result : null; });
  }

  function recordingCount() {
    return run({ world: 'MAIN', func: function () { return window.__bugsnap ? window.__bugsnap.logs.length : -1; } });
  }

  function refresh() {
    return recordingCount().then(function (n) {
      var on = typeof n === 'number' && n >= 0;
      $('rec-idle').hidden = on;
      $('rec-on').hidden = !on;
      if (on) $('rec-n').textContent = n;
    });
  }

  /* Environment details, read in the page. */
  function collectEnv() {
    return run({
      func: function () {
        var c = navigator.connection || {};
        return {
          url: location.href,
          title: document.title,
          userAgent: navigator.userAgent,
          language: navigator.language,
          timezone: (Intl.DateTimeFormat().resolvedOptions() || {}).timeZone || '',
          viewport: window.innerWidth + 'x' + window.innerHeight,
          screen: screen.width + 'x' + screen.height,
          pixelRatio: window.devicePixelRatio,
          scroll: Math.round(window.scrollX) + ',' + Math.round(window.scrollY),
          connection: c.effectiveType ? c.effectiveType + (c.downlink ? ' ~' + c.downlink + ' Mbps' : '') : '',
          capturedAt: new Date().toISOString()
        };
      }
    });
  }
  function readLogs() {
    return run({ world: 'MAIN', func: function () { return window.__bugsnap ? window.__bugsnap.logs.slice() : []; } });
  }

  /* PNG can be large; session storage allows ~10 MB. Fall back to JPEG if needed. */
  function shrinkIfNeeded(dataUrl) {
    if (dataUrl.length < 6500000) return Promise.resolve(dataUrl);
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () {
        var c = document.createElement('canvas');
        c.width = img.naturalWidth; c.height = img.naturalHeight;
        c.getContext('2d').drawImage(img, 0, 0);
        resolve(c.toDataURL('image/jpeg', 0.9));
      };
      img.src = dataUrl;
    });
  }

  function capture() {
    $('capture').disabled = true;
    $('capture').textContent = 'Capturing\u2026';
    var p = tab.active ? Promise.resolve() : chrome.tabs.update(tab.id, { active: true }); // normal use: tab is already active
    p.then(function () { return new Promise(function (r) { setTimeout(r, 150); }); })
      .then(function () { return chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' }); })
      .then(shrinkIfNeeded)
      .then(function (shot) {
        return Promise.all([collectEnv(), readLogs()]).then(function (res) {
          return chrome.storage.session.set({ bugsnap: { shot: shot, env: res[0], logs: res[1] || [], created: Date.now() } });
        });
      })
      .then(function () { return chrome.tabs.create({ url: chrome.runtime.getURL('report.html') }); })
      .then(function () { window.close(); })
      .catch(function (e) {
        $('capture').disabled = false;
        $('capture').innerHTML = '&#128247; Capture &amp; report';
        notice('Could not capture this page. Browser pages (chrome://) and the Chrome Web Store are protected. ' + (e && e.message ? '[' + e.message + ']' : ''));
      });
  }

  $('capture').addEventListener('click', capture);
  $('rec-start').addEventListener('click', function () {
    chrome.scripting.executeScript({ target: { tabId: tab.id }, world: 'MAIN', files: ['page-hooks.js'] }).then(refresh).catch(function (e) {
      notice('Cannot record on this page. ' + (e && e.message ? e.message : ''));
    });
  });
  $('rec-stop').addEventListener('click', function () {
    run({ world: 'MAIN', func: function () { if (window.__bugsnap && window.__bugsnap.stop) window.__bugsnap.stop(); return true; } }).then(refresh);
  });

  var q = new URLSearchParams(location.search).get('tabId'); // ?tabId=N is for development/testing
  (q ? chrome.tabs.get(parseInt(q, 10)).then(function (t) { return [t]; }) : chrome.tabs.query({ active: true, currentWindow: true })).then(function (tabs) {
    tab = tabs[0];
    if (!tab) { notice('No active tab found.'); return; }
    try { $('host').textContent = new URL(tab.url || '').host; } catch (e) { $('host').textContent = ''; }
    refresh().catch(function () {
      $('capture').disabled = true;
      notice('This page cannot be captured (browser pages and the Chrome Web Store are protected). Open a normal website and try again.');
    });
  });
})();
