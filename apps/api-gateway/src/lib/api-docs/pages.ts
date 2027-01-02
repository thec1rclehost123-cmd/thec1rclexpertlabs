import { LANDING_SCRIPT, SWAGGER_SCRIPT } from './scripts.js';
import { BASE_STYLES, LANDING_STYLES, SWAGGER_STYLES } from './styles.js';

import type { ApiDocsCategory } from './categories.js';
import type { OperationIndex } from './openapi.js';

/**
 * Swagger UI comes from jsDelivr, pinned to one version and checked with
 * Subresource Integrity, so the gateway ships no UI dependency and a tampered
 * CDN file is refused by the browser. Bump the version and both hashes together
 * (`openssl dgst -sha384 -binary <file> | openssl base64 -A`).
 */
const SWAGGER_UI_VERSION = '5.17.14';
const SWAGGER_UI_BASE = `https://cdn.jsdelivr.net/npm/swagger-ui-dist@${SWAGGER_UI_VERSION}`;
const SWAGGER_UI_CSS_SRI =
  'sha384-wxLW6kwyHktdDGr6Pv1zgm/VGJh99lfUbzSn6HNHBENZlCN7W602k9VkGdxuFvPn';
const SWAGGER_UI_JS_SRI = 'sha384-wmyclcVGX/WhUkdkATwhaK1X1JtiNrr2EoYJ+diV3vj4v6OC5yCeSu+yW13SYJep';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const head = (title: string, extra: string) => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex" />
  <title>${escapeHtml(title)}</title>
  ${extra}
</head>`;

export function renderLandingPage(
  categories: readonly ApiDocsCategory[],
  index: OperationIndex,
  meta: { version: string; buildSha: string },
): string {
  const rows = categories
    .map((category) => {
      const operations = index.operations.filter((entry) => entry.category === category.title);
      const groups = new Map<string, number>();
      for (const { group } of operations) groups.set(group, (groups.get(group) ?? 0) + 1);
      const url = `/docs/${escapeHtml(category.slug)}`;
      const inOrder = [...new Set([...Object.keys(category.groups), ...groups.keys()])];
      const links = inOrder
        .filter((group) => groups.has(group))
        .map(
          (group) =>
            `<li><a href="${url}#/${encodeURIComponent(group)}">${escapeHtml(group)} <span>${groups.get(group)}</span></a></li>`,
        )
        .join('');
      return `
      <details class="card glass" open>
        <summary>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${escapeHtml(category.icon)}" /></svg>
          <h2>${escapeHtml(category.title)}</h2>
          <span class="total">${operations.length} APIs</span>
        </summary>
        <p>${escapeHtml(category.description)}</p>
        <ul class="groups">${links}</ul>
        <a class="open-all" href="${url}">Open all ${escapeHtml(category.title)} APIs</a>
      </details>`;
    })
    .join('');
  const build = meta.buildSha === 'unknown' ? '' : `, build ${escapeHtml(meta.buildSha)}`;

  return `${head('C1RCLE API reference', `<style>${BASE_STYLES}${LANDING_STYLES}</style>`)}
<body>
  <main>
    <h1>C1RCLE API reference</h1>
    <p class="lead">All ${index.operations.length} APIs, read directly from the running code, so new and changed APIs show up here on their own.</p>
    <div class="search">
      <input type="search" placeholder="Search APIs, for example “refund”" aria-label="Search all APIs" autocomplete="off" />
      <kbd aria-hidden="true">/</kbd>
    </div>
    <div class="results" hidden>
      <p class="result-count" role="status"></p>
      <ul class="operations glass"></ul>
    </div>
    <div class="home">
      <section class="changes glass" hidden>
        <header><h2></h2><button class="button" type="button">Mark as seen</button></header>
        <ul class="operations"></ul>
      </section>
      <ol class="start">
        <li><strong>Find an API</strong>Search above, or pick a section below.</li>
        <li><strong>Log in once</strong>Use “Log in” at the top of any section, with an account of the panel you are testing.</li>
        <li><strong>Press Execute</strong>Open an API, fill in the fields and send a real request.</li>
      </ol>
      <div class="cards">${rows}
      </div>
    </div>
    <footer>Version ${escapeHtml(meta.version)}${build}. Every path starts with /api/v2.</footer>
  </main>
  <script>${LANDING_SCRIPT}</script>
</body>
</html>`;
}

export function renderSwaggerPage(
  current: ApiDocsCategory,
  all: readonly ApiDocsCategory[],
  revision: string,
): string {
  const specUrl = `/docs/${current.slug}/openapi.json`;
  const tabs = all
    .map(
      (category) =>
        `<a href="/docs/${escapeHtml(category.slug)}"${category.slug === current.slug ? ' aria-current="page"' : ''}>${escapeHtml(category.title)}</a>`,
    )
    .join('');

  return `${head(
    `${current.title} APIs · C1RCLE API reference`,
    `<link rel="stylesheet" href="${SWAGGER_UI_BASE}/swagger-ui.css" integrity="${SWAGGER_UI_CSS_SRI}" crossorigin="anonymous" />
  <style>${BASE_STYLES}${SWAGGER_STYLES}</style>`,
  )}
<body>
  <div class="bar">
    <a class="back" href="/docs">← All APIs</a>
    <nav aria-label="API sections">${tabs}</nav>
    <div class="account">
      <select class="organization" aria-label="Organization to work in" hidden></select>
      <span class="who" role="status"></span>
      <button class="button primary log-in" type="button" hidden>Log in</button>
      <button class="button log-out" type="button" hidden>Log out</button>
    </div>
  </div>
  <div class="page">
    <div class="notice outdated" role="status" hidden>The API changed since you opened this page.<button class="button" type="button">Reload</button></div>
    <div class="notice"><span><strong>Execute sends a real request.</strong> Anything it creates, changes or deletes is saved in the connected database.</span><a href="${specUrl}" download="c1rcle-${escapeHtml(current.slug)}-openapi.json">Download for Postman (OpenAPI)</a></div>
    <div id="swagger-ui"></div>
  </div>
  <dialog aria-labelledby="log-in-title">
    <form>
      <h2 id="log-in-title">Log in</h2>
      <p>Use a guest, partner or admin account from this environment.</p>
      <label>Email<input name="email" type="email" autocomplete="username" required /></label>
      <label>Password<input name="password" type="password" autocomplete="current-password" required /></label>
      <p class="error" role="alert" hidden></p>
      <div class="actions"><button class="button cancel" type="button">Cancel</button><button class="button primary" type="submit">Log in</button></div>
    </form>
  </dialog>
  <script type="application/json" id="page">${JSON.stringify({ specUrl, revision })}</script>
  <script src="${SWAGGER_UI_BASE}/swagger-ui-bundle.js" integrity="${SWAGGER_UI_JS_SRI}" crossorigin="anonymous"></script>
  <script>${SWAGGER_SCRIPT}</script>
</body>
</html>`;
}
