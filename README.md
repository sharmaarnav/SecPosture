# SecPosture

Source for [secposture.arnav.au](https://secposture.arnav.au/), a free cloud security self-assessment for Azure, AWS and Google Cloud. It has 34 questions in 7 areas, a score for each area, and a list of what to fix first. Answers stay in the browser.

It is a static site with no dependencies. Pages are generated:

    node build.js

| Path | What it holds |
|---|---|
| `data/questions.js` | Questions, weights, advice for each cloud and the NIST CSF 2.0 reference |
| `build.js` | Page text and layout |
| `assets/assessment.js` | Scoring, results, report and AI summary |
| `lib/layout.js`, `assets/site.css` | Shared look of the arnav.au tools |

Edit those files, run the build, and commit the generated pages with your change. Do not edit the HTML pages or `assets/data.js` by hand. To run the site locally, use `python3 -m http.server`.

## Deploy to GitHub Pages

1. Push this repository to GitHub (e.g. `github.com/sharmaarnav/secposture`)
2. Go to **Settings → Pages**
3. Set **Source** to `main` branch, root folder `/`
4. GitHub Pages will publish the site and pick up the `CNAME` file automatically

The site will be available at `https://sharmaarnav.github.io/secposture` (and at your custom domain once DNS is configured).

---

## Custom Domain via Cloudflare

To point `secposture.arnav.au` at GitHub Pages, add this DNS record in Cloudflare:

| Field  | Value                       |
|--------|-----------------------------|
| Type   | CNAME                       |
| Name   | `secposture`                |
| Target | `sharmaarnav.github.io`     |
| Proxy  | DNS only (grey cloud, **not** proxied) |

> Important: set to **DNS only** (grey cloud). Proxied (orange cloud) can interfere with GitHub Pages SSL certificate provisioning.

The `CNAME` file in this repo (`secposture.arnav.au`) is already committed and will be picked up by GitHub Pages automatically.

---

## Embed in WordPress via iframe

Add a **Custom HTML** block in the Gutenberg editor and paste:

```html
<iframe 
  src="https://secposture.arnav.au" 
  width="100%" 
  height="900" 
  frameborder="0" 
  scrolling="auto"
  title="SecPosture: cloud security assessment by arnav.au"
  loading="lazy">
</iframe>
```

---

## Auto-Resize iframe Height (WordPress)

SecPosture broadcasts its scroll height via `postMessage` so WordPress can dynamically resize the iframe as the page changes.

Add the following script to your WordPress page, either in a **Custom HTML** block or via a theme/plugin script injection:

```html
<script>
window.addEventListener('message', function(e) {
  if (e.origin !== 'https://secposture.arnav.au') return;
  if (e.data && e.data.type === 'resize') {
    var iframe = document.querySelector('iframe[src*="secposture.arnav.au"]');
    if (iframe) iframe.style.height = e.data.height + 'px';
  }
});
</script>
```

Place this script on the same page as the iframe embed. The iframe will automatically grow and shrink as the page changes.

---

## AI summary

The results page can write an executive summary with the visitor's own Anthropic API key. The request goes straight from the browser to Anthropic and the key is never saved. The model name is in `assets/assessment.js`; check it when Anthropic retires a model. Visitors without a key can copy the results as a prompt for any AI assistant.
