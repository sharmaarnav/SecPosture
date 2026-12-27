#!/usr/bin/env node
// Builds the site from data/questions.js. Run: node build.js
'use strict';
const fs = require('fs');
const path = require('path');
const { AUTHOR, esc, page, sitemap } = require('./lib/layout.js');
const areas = require('./data/questions.js');

const CHECKED = '2026-12-27';
const site = {
  name: 'SecPosture',
  base: 'https://secposture.arnav.au/',
  nav: [['Assessment', ''], ['Checklist', 'cloud-security-checklist.html'], ['How it scores', 'scoring.html']],
  foot: '<p>SecPosture is a free tool by <a href="https://arnav.au/">Arnav Sharma</a>, a cybersecurity architect. Advice last checked on 27 December 2026.</p><p>Your answers stay in your browser.</p>',
};
const total = areas.reduce((n, a) => n + a.questions.length, 0);
const WEIGHT = { 3: 'Critical', 2: 'Important', 1: 'Good practice' };
const CLOUD = { azure: 'Azure', aws: 'AWS', gcp: 'Google Cloud' };
const FUNCTION = { GV: 'govern', ID: 'identify', PR: 'protect', DE: 'detect' };
const csfUrl = (id) => `https://secframe.arnav.au/f/nist-csf/${FUNCTION[id.slice(0, 2)]}/${id}`;
const written = [];
function write(p) {
  fs.writeFileSync(path.join(__dirname, p.path), page(site, p));
  if (!p.noindex) written.push(p.path);
}
const option = (q, value, label) => `<label><input type="radio" name="${q.id}" value="${value}"> ${label}</label>`;

write({
  path: 'index.html',
  nav: '',
  title: 'Free Cloud Security Assessment for Azure, AWS and Google Cloud',
  description: `Check your cloud security posture with ${total} questions on identity, network, data, logging and AI. Free, no sign-up, and your answers stay in your browser.`,
  schema: [{ '@type': 'WebApplication', name: site.name, url: site.base, applicationCategory: 'SecurityApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, author: AUTHOR }],
  body: `<h1>Check your cloud security posture</h1>
<p class="lede">Answer ${total} questions in about ten minutes. You get a score for each area and a list of what to fix first, with the right service for your cloud.</p>
<noscript><p class="note">The score needs JavaScript. The <a href="cloud-security-checklist.html">checklist</a> has the same questions and advice.</p></noscript>
<form id="assessment">
<fieldset class="q clouds"><legend>Which cloud do you use?</legend>
<div class="answers"><label><input type="radio" name="cloud" value="azure"> Azure</label><label><input type="radio" name="cloud" value="aws"> AWS</label><label><input type="radio" name="cloud" value="gcp"> Google Cloud</label><label><input type="radio" name="cloud" value="multi" checked> More than one</label></div></fieldset>
<div class="two"><div>
${areas.map((a, i) => `<section id="${a.id}"><h2>${i + 1}. ${esc(a.name)}</h2><p>${esc(a.intro)}</p>
${a.questions.map((q) => `<fieldset class="q" data-id="${q.id}"><legend>${esc(q.text)}</legend><div class="answers">${option(q, 'yes', 'Yes')}${option(q, 'partial', 'Partly')}${option(q, 'no', 'No or not sure')}${option(q, 'na', 'Does not apply')}</div></fieldset>`).join('\n')}</section>`).join('\n')}
<p><button class="btn" type="submit">Show my results</button> <button class="btn quiet" type="button" id="clear">Clear answers</button></p>
<p id="missing" class="warn-text" role="alert"></p>
</div><aside class="side progress"><h2>Progress</h2><p id="progress" role="status">0 of ${total} answered</p><ul>${areas.map((a) => `<li><a href="#${a.id}">${esc(a.name)}</a> <span class="meta" data-area="${a.id}"></span></li>`).join('')}</ul></aside></div>
</form>
<section id="results" tabindex="-1" hidden></section>`,
  scripts: ['assets/data.js', 'assets/assessment.js'],
});

const advice = (q) => `<p>${esc(q.first)}</p><dl class="facts">${Object.keys(CLOUD).map((c) => `<dt>${CLOUD[c]}</dt><dd>${esc(q[c].charAt(0).toUpperCase() + q[c].slice(1))}</dd>`).join('')}</dl>`;
write({
  path: 'cloud-security-checklist.html',
  nav: 'cloud-security-checklist.html',
  title: 'Cloud Security Checklist for Azure, AWS and Google Cloud',
  description: `A cloud security checklist with ${total} checks in ${areas.length} areas. Each one names the Azure, AWS and Google Cloud service to use and its NIST CSF 2.0 reference.`,
  crumbs: [['SecPosture', ''], ['Checklist', 'cloud-security-checklist.html']],
  schema: [{ '@type': 'TechArticle', headline: 'Cloud security checklist for Azure, AWS and Google Cloud', url: `${site.base}cloud-security-checklist.html`, author: AUTHOR, dateModified: CHECKED }],
  body: `<h1>Cloud security checklist</h1>
<p class="lede">${total} checks for Azure, AWS and Google Cloud, with what to do and which service helps. To get a score, take the <a href="./">assessment</a>.</p>
<div class="two"><div class="read">
${areas.map((a) => `<h2 id="${a.id}">${esc(a.name)}</h2><p>${esc(a.intro)}</p>
${a.questions.map((q) => `<section id="${q.id.toLowerCase()}"><h3>${esc(q.text)}</h3>${advice(q)}<p class="meta">${WEIGHT[q.weight]}. NIST CSF 2.0: <a href="${csfUrl(q.csf)}">${q.csf}</a></p></section>`).join('\n')}`).join('\n')}
</div><aside class="side"><h2>On this page</h2><ul>${areas.map((a) => `<li><a href="#${a.id}">${esc(a.name)}</a></li>`).join('')}</ul></aside></div>`,
});

write({
  path: 'scoring.html',
  nav: 'scoring.html',
  title: 'How the Cloud Security Posture Score Works | SecPosture',
  description: 'How SecPosture turns your answers into a cloud security posture score, what the ratings mean, what the tool cannot tell you, and what happens to your data.',
  crumbs: [['SecPosture', ''], ['How it scores', 'scoring.html']],
  body: `<h1>How the score works</h1><div class="read">
<p class="lede">The score is a guide to where to look first. It is not an audit.</p>
<h2>Points</h2><p>Each question has a weight: 3 for critical, 2 for important, 1 for good practice. "Yes" earns all of it, "Partly" earns half and "No or not sure" earns nothing. Questions marked "Does not apply" are left out.</p>
<h2>Ratings</h2><dl class="facts"><dt>75% and above</dt><dd>Good</dd><dt>40% to 74%</dt><dd>Needs work</dd><dt>Below 40%</dt><dd>At risk</dd></dl>
<p>These limits are our own choice, not an industry standard.</p>
<h2>What it cannot tell you</h2><p>The tool trusts your answers and never connects to your cloud. A high score can hide one serious gap, so read the list as well as the number. Use your provider's posture tool to check the real settings.</p>
<h2>Your data</h2><p>Answers are saved in your browser so that you can come back later. "Clear answers" removes them. Nothing is sent to us. If you ask for an AI summary with your own Anthropic API key, your results go from your browser to Anthropic. The key is not saved.</p>
<h2>Where the questions come from</h2><p>Each question is linked to a subcategory of the <a href="https://secframe.arnav.au/f/nist-csf">NIST Cybersecurity Framework 2.0</a>. The links are our reading of the framework.</p>
</div>`,
});
write({ path: '404.html', noindex: true, title: 'Page not found | SecPosture', description: 'This page does not exist.', body: '<h1>Page not found</h1><p>Go to the <a href="/">assessment</a> or the <a href="/cloud-security-checklist.html">checklist</a>.</p>' });

const data = areas.map((a) => ({ id: a.id, name: a.name, questions: a.questions.map((q) => ({ ...q, url: csfUrl(q.csf) })) }));
fs.writeFileSync(path.join(__dirname, 'assets/data.js'), `// Generated by build.js from data/questions.js\nwindow.SECPOSTURE = ${JSON.stringify(data)};\n`);
fs.writeFileSync(path.join(__dirname, 'sitemap.xml'), sitemap(site, written, CHECKED));
fs.writeFileSync(path.join(__dirname, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${site.base}sitemap.xml\n`);
console.log(`${written.length} pages, ${total} questions`);
