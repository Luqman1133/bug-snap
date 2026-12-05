/* Injected into the page's MAIN world only when the user presses "Start recording errors".
   Collects console errors/warnings, uncaught exceptions, failed resources and failed network calls. */
(function () {
  'use strict';
  if (window.__bugsnap) return;
  var logs = [];
  var restore = [];
  var api = { logs: logs, started: new Date().toISOString() };
  window.__bugsnap = api;

  function push(type, msg) {
    if (logs.length >= 200) return;
    logs.push({ t: new Date().toISOString(), type: type, msg: String(msg).slice(0, 600) });
  }
  function fmt(a) {
    if (a instanceof Error) return a.stack || a.message;
    if (a && typeof a === 'object') { try { return JSON.stringify(a); } catch (e) { return String(a); } }
    return String(a);
  }

  ['error', 'warn'].forEach(function (level) {
    var orig = console[level];
    console[level] = function () {
      try { push('console.' + level, Array.prototype.map.call(arguments, fmt).join(' ')); } catch (e) {}
      return orig.apply(this, arguments);
    };
    restore.push(function () { console[level] = orig; });
  });

  function onError(e) {
    if (e.target && e.target !== window && e.target.tagName) {
      push('resource', e.target.tagName.toLowerCase() + ' failed to load: ' + (e.target.currentSrc || e.target.src || e.target.href || ''));
    } else {
      push('exception', (e.message || 'Error') + ' (' + (e.filename || '') + ':' + (e.lineno || 0) + ')');
    }
  }
  function onRejection(e) {
    var r = e.reason;
    push('promise', (r && (r.stack || r.message)) || r);
  }
  window.addEventListener('error', onError, true);
  window.addEventListener('unhandledrejection', onRejection);
  restore.push(function () { window.removeEventListener('error', onError, true); window.removeEventListener('unhandledrejection', onRejection); });

  if (window.fetch) {
    var of = window.fetch;
    window.fetch = function () {
      var args = arguments;
      var url = (args[0] && args[0].url) || args[0];
      var method = (args[1] && args[1].method) || (args[0] && args[0].method) || 'GET';
      return of.apply(this, args).then(function (r) {
        if (!r.ok) push('network', method + ' ' + url + ' \u2192 ' + r.status + ' ' + (r.statusText || ''));
        return r;
      }, function (err) {
        push('network', method + ' ' + url + ' failed (' + (err && err.message) + ')');
        throw err;
      });
    };
    restore.push(function () { window.fetch = of; });
  }

  var xo = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (m, u) {
    var self = this;
    this.addEventListener('loadend', function () {
      if (self.status === 0 || self.status >= 400) push('network', m + ' ' + u + ' \u2192 ' + (self.status || 'failed'));
    });
    return xo.apply(this, arguments);
  };
  restore.push(function () { XMLHttpRequest.prototype.open = xo; });

  api.stop = function () {
    restore.forEach(function (fn) { try { fn(); } catch (e) {} });
    window.__bugsnap = null;
  };
})();
