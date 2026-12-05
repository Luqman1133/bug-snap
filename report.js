(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('canvas'), ctx = canvas.getContext('2d');
  var base = new Image();
  var shapes = [], current = null, tool = 'arrow', color = '#ef4444';
  var data = null;

  function toast(msg) { var t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(function () { t.hidden = true; }, 1800); }
  function scale() { var r = canvas.getBoundingClientRect(); return r.width ? canvas.width / r.width : 1; }

  /* ---------------- drawing ---------------- */
  function drawShape(s) {
    ctx.save();
    ctx.strokeStyle = s.color; ctx.fillStyle = s.color; ctx.lineWidth = s.lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (s.type === 'rect') {
      ctx.strokeRect(Math.min(s.x1, s.x2), Math.min(s.y1, s.y2), Math.abs(s.x2 - s.x1), Math.abs(s.y2 - s.y1));
    } else if (s.type === 'hide') {
      ctx.fillStyle = '#000';
      ctx.fillRect(Math.min(s.x1, s.x2), Math.min(s.y1, s.y2), Math.abs(s.x2 - s.x1), Math.abs(s.y2 - s.y1));
    } else if (s.type === 'pen') {
      ctx.beginPath();
      s.pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
      ctx.stroke();
    } else if (s.type === 'arrow') {
      var a = Math.atan2(s.y2 - s.y1, s.x2 - s.x1), h = s.lw * 5;
      ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(s.x2, s.y2);
      ctx.lineTo(s.x2 - h * Math.cos(a - Math.PI / 6), s.y2 - h * Math.sin(a - Math.PI / 6));
      ctx.lineTo(s.x2 - h * Math.cos(a + Math.PI / 6), s.y2 - h * Math.sin(a + Math.PI / 6));
      ctx.closePath(); ctx.fill();
    } else if (s.type === 'text') {
      ctx.font = '700 ' + s.size + 'px system-ui, Segoe UI, Arial, sans-serif';
      ctx.textBaseline = 'top';
      var w = ctx.measureText(s.text).width;
      ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(s.x - 4, s.y - 2, w + 8, s.size + 6);
      ctx.fillStyle = s.color; ctx.fillText(s.text, s.x, s.y);
    }
    ctx.restore();
  }
  function render(withPreview) {
    ctx.drawImage(base, 0, 0);
    shapes.forEach(drawShape);
    if (withPreview && current) drawShape(current);
  }

  function pos(e) {
    var r = canvas.getBoundingClientRect(), k = canvas.width / r.width;
    return [(e.clientX - r.left) * k, (e.clientY - r.top) * k];
  }

  canvas.addEventListener('mousedown', function (e) {
    if (e.button !== 0) return;
    var p = pos(e), lw = Math.max(2, Math.round(3 * scale()));
    if (tool === 'text') { e.preventDefault(); openTextInput(e, p); return; } // preventDefault keeps focus for the text box
    current = { type: tool, color: color, lw: lw, x1: p[0], y1: p[1], x2: p[0], y2: p[1], pts: [p] };
    e.preventDefault();
  });
  window.addEventListener('mousemove', function (e) {
    if (!current) return;
    var p = pos(e);
    current.x2 = p[0]; current.y2 = p[1];
    if (current.type === 'pen') current.pts.push(p);
    render(true);
  });
  window.addEventListener('mouseup', function () {
    if (!current) return;
    var s = current; current = null;
    var tiny = Math.abs(s.x2 - s.x1) < 3 && Math.abs(s.y2 - s.y1) < 3 && s.type !== 'pen';
    if (!tiny && !(s.type === 'pen' && s.pts.length < 2)) shapes.push(s);
    render(false);
  });

  function openTextInput(e, p) {
    var wrap = $('wrap'), r = canvas.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
    var inp = document.createElement('input');
    inp.type = 'text'; inp.className = 'text-input';
    inp.style.left = (e.clientX - wr.left + wrap.scrollLeft) + 'px';
    inp.style.top = (e.clientY - wr.top + wrap.scrollTop) + 'px';
    wrap.appendChild(inp);
    setTimeout(function () { inp.focus(); }, 0);
    var done = false;
    function commit(save) {
      if (done) return; done = true;
      var v = inp.value.trim();
      inp.remove();
      if (save && v) {
        shapes.push({ type: 'text', color: color, text: v, x: p[0], y: p[1], size: Math.round(18 * (canvas.width / r.width)) });
        render(false);
      }
    }
    inp.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') commit(true);
      if (ev.key === 'Escape') commit(false);
    });
    inp.addEventListener('blur', function () { commit(true); });
  }

  /* ---------------- toolbar ---------------- */
  $('tools').addEventListener('click', function (e) {
    var t = e.target.closest('[data-tool]'), c = e.target.closest('[data-color]');
    if (t) {
      tool = t.getAttribute('data-tool');
      Array.prototype.forEach.call(document.querySelectorAll('[data-tool]'), function (b) { b.classList.toggle('on', b === t); });
    }
    if (c) {
      color = c.getAttribute('data-color');
      Array.prototype.forEach.call(document.querySelectorAll('[data-color]'), function (b) { b.classList.toggle('on', b === c); });
    }
  });
  function undo() { shapes.pop(); render(false); }
  $('undo').addEventListener('click', undo);
  $('clear').addEventListener('click', function () { shapes = []; render(false); });
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && document.activeElement.tagName !== 'TEXTAREA' && document.activeElement.tagName !== 'INPUT') { e.preventDefault(); undo(); }
  });

  /* ---------------- environment ---------------- */
  function parseUA(ua) {
    var b = 'Unknown browser', m;
    if ((m = /Edg\/([\d.]+)/.exec(ua))) b = 'Edge ' + m[1];
    else if ((m = /OPR\/([\d.]+)/.exec(ua))) b = 'Opera ' + m[1];
    else if ((m = /Firefox\/([\d.]+)/.exec(ua))) b = 'Firefox ' + m[1];
    else if ((m = /Chrome\/([\d.]+)/.exec(ua))) b = 'Chrome ' + m[1];
    else if ((m = /Version\/([\d.]+).*Safari/.exec(ua))) b = 'Safari ' + m[1];
    var os = 'Unknown OS';
    if (/Windows NT 10/.test(ua)) os = 'Windows 10/11';
    else if (/Windows/.test(ua)) os = 'Windows';
    else if (/Android ([\d.]+)/.test(ua)) os = 'Android ' + /Android ([\d.]+)/.exec(ua)[1];
    else if (/iPhone|iPad/.test(ua)) os = 'iOS';
    else if (/Mac OS X/.test(ua)) os = 'macOS';
    else if (/CrOS/.test(ua)) os = 'ChromeOS';
    else if (/Linux/.test(ua)) os = 'Linux';
    return { browser: b, os: os };
  }
  function envRows() {
    var e = data.env, u = parseUA(e.userAgent || '');
    return [
      ['Page URL', e.url], ['Page title', e.title], ['Browser', u.browser], ['OS', u.os],
      ['Viewport', e.viewport], ['Screen', e.screen + ' @' + e.pixelRatio + 'x'], ['Language', e.language],
      ['Timezone', e.timezone], ['Scroll (x,y)', e.scroll], ['Connection', e.connection || 'n/a'], ['Captured', e.capturedAt]
    ];
  }
  function renderEnv() {
    var dl = $('env'); dl.textContent = '';
    envRows().forEach(function (r) {
      var dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = r[0]; dd.textContent = r[1] || '-';
      dl.appendChild(dt); dl.appendChild(dd);
    });
  }
  function renderLogs() {
    var box = $('logs'); box.textContent = '';
    $('log-count').textContent = data.logs.length;
    if (!data.logs.length) {
      var p = document.createElement('div'); p.className = 'empty';
      p.textContent = 'No errors recorded. Use "Start recording errors" in the popup before reproducing the bug to capture console errors and failed requests.';
      box.appendChild(p);
      $('include-logs').parentNode.hidden = true;
      return;
    }
    data.logs.forEach(function (l) {
      var d = document.createElement('div'); d.className = 'log';
      var b = document.createElement('b'); b.textContent = '[' + l.type + '] ';
      d.appendChild(b); d.appendChild(document.createTextNode(l.msg));
      box.appendChild(d);
    });
  }

  /* ---------------- reports ---------------- */
  function fields() {
    return { title: $('title').value.trim() || 'Untitled bug', severity: $('severity').value, steps: $('steps').value.trim(), expected: $('expected').value.trim(), actual: $('actual').value.trim() };
  }
  function logsOn() { return data.logs.length && $('include-logs').checked; }
  function markdown() {
    var f = fields(), L = [];
    L.push('## ' + f.title, '', '**Severity:** ' + f.severity, '**URL:** ' + data.env.url, '');
    if (f.steps) L.push('### Steps to reproduce', f.steps, '');
    if (f.expected) L.push('### Expected result', f.expected, '');
    if (f.actual) L.push('### Actual result', f.actual, '');
    L.push('### Environment');
    envRows().slice(2).forEach(function (r) { L.push('- **' + r[0] + ':** ' + (r[1] || '-')); });
    if (logsOn()) {
      L.push('', '### Console and network errors (' + data.logs.length + ')', '```');
      data.logs.slice(0, 30).forEach(function (l) { L.push('[' + l.type + '] ' + l.msg.replace(/\n/g, ' ')); });
      if (data.logs.length > 30) L.push('... and ' + (data.logs.length - 30) + ' more');
      L.push('```');
    }
    L.push('', '_Screenshot: paste or attach the copied image here._');
    return L.join('\n');
  }
  function jira() {
    var f = fields(), L = [];
    L.push('h2. ' + f.title, '*Severity:* ' + f.severity, '*URL:* ' + data.env.url, '');
    if (f.steps) L.push('h3. Steps to reproduce', f.steps, '');
    if (f.expected) L.push('h3. Expected result', f.expected, '');
    if (f.actual) L.push('h3. Actual result', f.actual, '');
    L.push('h3. Environment');
    envRows().slice(2).forEach(function (r) { L.push('* *' + r[0] + ':* ' + (r[1] || '-')); });
    if (logsOn()) {
      L.push('', 'h3. Console and network errors (' + data.logs.length + ')', '{code}');
      data.logs.slice(0, 30).forEach(function (l) { L.push('[' + l.type + '] ' + l.msg.replace(/\n/g, ' ')); });
      L.push('{code}');
    }
    L.push('', '!screenshot attached!');
    return L.join('\n');
  }
  function copyText(t, msg) { navigator.clipboard.writeText(t).then(function () { toast(msg); }, function () { toast('Copy failed'); }); }

  function pngBlob() {
    render(false);
    return new Promise(function (res) { canvas.toBlob(res, 'image/png'); });
  }
  $('copy-md').addEventListener('click', function () { copyText(markdown(), 'Markdown report copied'); });
  $('copy-jira').addEventListener('click', function () { copyText(jira(), 'Jira report copied'); });
  $('copy-img').addEventListener('click', function () {
    pngBlob().then(function (blob) { return navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); })
      .then(function () { toast('Screenshot copied. Paste it into your ticket.'); }, function () { toast('Could not copy the image. Use Download PNG.'); });
  });
  $('dl-img').addEventListener('click', function () {
    pngBlob().then(function (blob) {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'bug-' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.png';
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    });
  });

  /* ---------------- boot ---------------- */
  chrome.storage.session.get('bugsnap').then(function (r) {
    data = r.bugsnap;
    if (!data || !data.shot) {
      document.querySelector('.left').innerHTML = '<p style="padding:30px">No screenshot found. Click the Bug Snap icon on a page and press <b>Capture &amp; report</b>.</p>';
      return;
    }
    base.onload = function () {
      canvas.width = base.naturalWidth; canvas.height = base.naturalHeight;
      render(false);
      document.body.setAttribute('data-ready', '1');
    };
    base.src = data.shot;
    renderEnv(); renderLogs();
    $('title').focus();
  });
})();
