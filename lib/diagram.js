// Diagrams built from plain HTML, so the text can be read, searched, linked and resized.
'use strict';

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (m) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

// step: { t: title, s: small text, c: class, href }
function box(step) {
  const x = Array.isArray(step) ? { t: step[0], s: step[1], c: step[2], href: step[3] } : step;
  return `<span class="bx${x.c ? ` ${x.c}` : ''}">${x.href ? `<a href="${esc(x.href)}">${esc(x.t)}</a>` : `<b>${esc(x.t)}</b>`}${x.s ? `<small>${esc(x.s)}</small>` : ''}</span>`;
}

// A row of boxes joined by arrows. It turns into a column when there is no room.
function flow(steps, opts = {}) {
  return `<ol class="flow n${steps.length}${opts.down ? ' down' : ''}">${steps.map((x) => `<li>${box(x)}</li>`).join('')}</ol>${opts.loop ? `<p class="loop${opts.mid ? ' mid' : ''}">${esc(opts.loop)}</p>` : ''}`;
}

// One question with an arm for each answer
function branch(ask, arms) {
  return `<div class="branch"><p class="ask">${esc(ask)}</p><ul class="arms">${arms.map((a) => `<li><p class="when">${esc(a.when)}</p>${flow(a.steps, { down: true })}${a.then ? `<p class="then">${a.then}</p>` : ''}</li>`).join('')}</ul></div>`;
}

// Rows of flows that share columns, such as one row per job
function road(rows) {
  return `<div class="road">${rows.map((r) => `<div class="lane"><p>${r.href ? `<a href="${esc(r.href)}">${esc(r.name)}</a>` : esc(r.name)}</p>${flow(r.steps)}</div>`).join('')}</div>`;
}

// Horizontal bars. row: { name, value, href, label }
function bars(rows, unit) {
  const max = Math.max(...rows.map((r) => r.value));
  return `<table class="bars"><tbody>${rows.map((r) => `<tr><th scope="row">${r.href ? `<a href="${esc(r.href)}">${esc(r.name)}</a>` : esc(r.name)}</th><td><span class="bar" style="width:${Math.max(1, Math.round(r.value / max * 100))}%"></span></td><td class="num">${esc(r.label || r.value)}<span class="vh"> ${esc(unit || '')}</span></td></tr>`).join('')}</tbody></table>`;
}

function fig(title, body, note, opts = {}) {
  return `<figure class="fig"${opts.id ? ` id="${opts.id}"` : ''}><figcaption>${esc(title)}</figcaption>${body}${note ? `<p class="meta">${note}</p>` : ''}</figure>`;
}

module.exports = { box, flow, branch, road, bars, fig };
