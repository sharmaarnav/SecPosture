(function () {
  'use strict';
  var AREAS = window.SECPOSTURE;
  var KEY = 'secposture-answers';
  var CLOUD = { azure: 'Azure', aws: 'AWS', gcp: 'Google Cloud', multi: 'More than one cloud' };
  var LABEL = { yes: 'Yes', partial: 'Partly', no: 'No or not sure' };
  var form = document.getElementById('assessment');
  var results = document.getElementById('results');
  var missing = document.getElementById('missing');
  var total = AREAS.reduce(function (n, a) { return n + a.questions.length; }, 0);
  var last = null;

  function el(tag, text, attrs) {
    var e = document.createElement(tag);
    if (text != null) e.textContent = text;
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    for (var i = 3; i < arguments.length; i += 1) if (arguments[i]) e.appendChild(arguments[i]);
    return e;
  }
  function answers() { return Object.fromEntries(new FormData(form)); }
  // arnav.au can show this page in a frame and needs to know how tall it is
  function tellParent() {
    if (window.parent !== window) window.parent.postMessage({ type: 'resize', height: document.body.scrollHeight }, 'https://arnav.au');
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(answers())); } catch (e) { /* storage is off */ } }
  function load() {
    var saved = {};
    try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* storage is off */ }
    form.querySelectorAll('input[type=radio]').forEach(function (i) { if (saved[i.name] === i.value) i.checked = true; });
  }
  function progress() {
    var a = answers();
    var done = 0;
    AREAS.forEach(function (area) {
      var n = area.questions.filter(function (q) { return a[q.id]; }).length;
      done += n;
      document.querySelector('[data-area=' + area.id + ']').textContent = n + ' of ' + area.questions.length;
    });
    document.getElementById('progress').textContent = done + ' of ' + total + ' answered';
  }

  function rating(pct) { return pct >= 75 ? 'Good' : pct >= 40 ? 'Needs work' : 'At risk'; }
  function score(questions, a) {
    var got = 0;
    var max = 0;
    questions.forEach(function (q) {
      if (a[q.id] === 'na') return;
      max += q.weight;
      got += a[q.id] === 'yes' ? q.weight : a[q.id] === 'partial' ? q.weight / 2 : 0;
    });
    return max ? Math.round(got / max * 100) : null;
  }
  function services(q, cloud) {
    return (cloud === 'multi' ? ['azure', 'aws', 'gcp'] : [cloud]).map(function (c) { return CLOUD[c] + ': ' + q[c] + '.'; });
  }
  function compute() {
    var a = answers();
    var all = [];
    var areas = AREAS.map(function (area) {
      all = all.concat(area.questions);
      return { name: area.name, pct: score(area.questions, a) };
    });
    var gaps = [];
    AREAS.forEach(function (area) {
      area.questions.forEach(function (q) {
        if (a[q.id] === 'no' || a[q.id] === 'partial') gaps.push({ q: q, area: area.name, answer: a[q.id] });
      });
    });
    // Critical first, then "no" before "partly"
    gaps.sort(function (x, y) { return y.q.weight - x.q.weight || (x.answer === 'no' ? 0 : 1) - (y.answer === 'no' ? 0 : 1); });
    return { cloud: a.cloud, pct: score(all, a), areas: areas, gaps: gaps };
  }

  function gapItem(g) {
    var li = el('li', null, null, el('strong', g.q.text), el('p', g.q.first));
    services(g.q, last.cloud).forEach(function (s) { li.appendChild(el('p', s, { class: 'flat' })); });
    var ref = el('p', g.area + '. You answered: ' + LABEL[g.answer] + '. NIST CSF 2.0: ', { class: 'meta' });
    ref.appendChild(el('a', g.q.csf, { href: g.q.url }));
    li.appendChild(ref);
    return li;
  }
  function render() {
    results.textContent = '';
    if (last.pct === null) {
      results.appendChild(el('h2', 'Nothing to score'));
      results.appendChild(el('p', 'You marked every question as "Does not apply".'));
      results.hidden = false;
      results.focus();
      return;
    }
    results.appendChild(el('h2', 'Your result: ' + last.pct + '%, ' + rating(last.pct).toLowerCase()));
    var body = el('tbody');
    last.areas.forEach(function (x) {
      var bar = x.pct === null ? null : el('meter', null, { min: 0, max: 100, value: x.pct, 'aria-label': x.name });
      body.appendChild(el('tr', null, null, el('th', x.name, { scope: 'row' }), el('td', null, null, bar), el('td', x.pct === null ? 'Does not apply' : x.pct + '%, ' + rating(x.pct).toLowerCase())));
    });
    results.appendChild(el('table', null, { class: 'scores' }, body));
    results.appendChild(el('h3', last.gaps.length ? 'What to fix, most important first' : 'No gaps found'));
    if (last.gaps.length) {
      var top = el('ol', null, { class: 'steps' });
      last.gaps.slice(0, 5).forEach(function (g) { top.appendChild(gapItem(g)); });
      results.appendChild(top);
      if (last.gaps.length > 5) {
        var rest = el('ol', null, { class: 'steps' });
        last.gaps.slice(5).forEach(function (g) { rest.appendChild(gapItem(g)); });
        var box = el('details', null, null, el('summary', 'Show ' + (last.gaps.length - 5) + ' more'), rest);
        box.addEventListener('toggle', tellParent);
        results.appendChild(box);
      }
    } else {
      results.appendChild(el('p', 'You answered "Yes" to everything that applies. Check the real settings with your cloud provider\'s posture tool.'));
    }
    var download = el('button', 'Download report', { class: 'btn', type: 'button' });
    download.addEventListener('click', saveReport);
    var copy = el('button', 'Copy as a prompt for an AI assistant', { class: 'btn quiet', type: 'button' });
    copy.addEventListener('click', function () {
      navigator.clipboard.writeText(prompt()).then(function () { copy.textContent = 'Copied'; }, function () { copy.textContent = 'Could not copy'; });
    });
    var actions = el('p', null, { class: 'actions' }, download, copy);
    results.appendChild(actions);
    results.appendChild(summaryBox());
    results.hidden = false;
    results.focus();
    results.scrollIntoView();
  }

  function report() {
    var lines = ['SecPosture: cloud security posture report', new Date().toLocaleDateString(undefined, { dateStyle: 'long' }), 'Cloud: ' + CLOUD[last.cloud], '', 'Overall: ' + last.pct + '%, ' + rating(last.pct).toLowerCase(), ''];
    last.areas.forEach(function (x) { lines.push(x.name + ': ' + (x.pct === null ? 'does not apply' : x.pct + '%')); });
    lines.push('', 'Gaps, most important first', '');
    last.gaps.forEach(function (g, i) {
      lines.push((i + 1) + '. ' + g.q.text, '   Answer: ' + LABEL[g.answer] + '. NIST CSF 2.0: ' + g.q.csf, '   ' + g.q.first);
      services(g.q, last.cloud).forEach(function (s) { lines.push('   ' + s); });
      lines.push('');
    });
    lines.push('Self-assessment made with https://secposture.arnav.au/');
    return lines.join('\n');
  }
  function saveReport() {
    var url = URL.createObjectURL(new Blob([report()], { type: 'text/plain' }));
    var a = el('a', null, { href: url, download: 'secposture-report.txt' });
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }
  function prompt() {
    return 'Here is the result of a cloud security self-assessment.\n\n' + report()
      + '\n\nWrite a summary for executives in three short paragraphs. Then list the five most important actions, each with an effort of low, medium or high. Use only the findings above, plain text and fewer than 500 words.';
  }

  function summaryBox() {
    var key = el('input', null, { type: 'password', id: 'api-key', autocomplete: 'off', spellcheck: 'false' });
    var go = el('button', 'Write summary', { class: 'btn', type: 'submit' });
    var out = el('div', null, { role: 'status', class: 'summary' });
    var f = el('form', null, null, el('label', 'Anthropic API key', { for: 'api-key' }), el('div', null, { class: 'search' }, key, go));
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!key.value.trim()) { out.textContent = 'Enter your API key first.'; return; }
      go.disabled = true;
      out.textContent = 'Writing the summary. This can take a minute.';
      askClaude(key.value.trim()).then(function (text) { out.textContent = text; }, function (err) { out.textContent = 'No summary: ' + err.message; })
        .then(function () { go.disabled = false; tellParent(); });
    });
    var d = el('details', null, null, el('summary', 'Write an executive summary with your own Anthropic API key'),
      el('p', 'Your results and key go from your browser to Anthropic, and Anthropic bills your account. The key is not saved. Use a key with a low spending limit and delete it afterwards.'), f, out);
    d.addEventListener('toggle', tellParent);
    return d;
  }
  function askClaude(key) {
    return fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
      body: JSON.stringify({ model: 'claude-sonnet-5-6', max_tokens: 8000, output_config: { effort: 'low' }, messages: [{ role: 'user', content: prompt() }] }),
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (data) {
        if (!r.ok) throw new Error((data.error && data.error.message) || 'the API returned error ' + r.status);
        var text = (data.content || []).filter(function (b) { return b.type === 'text'; }).map(function (b) { return b.text; }).join('');
        if (data.stop_reason === 'refusal' || !text) throw new Error('the model did not answer.');
        return text;
      });
    });
  }

  form.addEventListener('change', function () { save(); progress(); missing.textContent = ''; });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var a = answers();
    var open = Array.from(form.querySelectorAll('.q[data-id]')).filter(function (f) { return !a[f.dataset.id]; });
    if (open.length) {
      missing.textContent = open.length + (open.length === 1 ? ' question has' : ' questions have') + ' no answer yet.';
      open[0].scrollIntoView({ block: 'center' });
      open[0].querySelector('input').focus({ preventScroll: true });
      return;
    }
    last = compute();
    render();
    tellParent();
  });
  document.getElementById('clear').addEventListener('click', function () {
    form.reset();
    try { localStorage.removeItem(KEY); } catch (e) { /* storage is off */ }
    results.hidden = true;
    missing.textContent = '';
    progress();
    window.scrollTo(0, 0);
    tellParent();
  });
  window.addEventListener('resize', tellParent);
  load();
  progress();
  tellParent();
}());
