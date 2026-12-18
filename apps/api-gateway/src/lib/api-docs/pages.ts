import type { ApiDocsCategory } from './categories.js';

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

export interface CategoryCard {
  category: ApiDocsCategory;
  routeCount: number;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const BASE_STYLES = `
  :root { color-scheme: light dark; --bg:#0b0b10; --panel:#15151d; --line:#262633; --text:#f4f4f6; --muted:#9a9aab; }
  @media (prefers-color-scheme: light) { :root { --bg:#f6f6f9; --panel:#ffffff; --line:#e4e4ec; --text:#14141c; --muted:#5f5f70; } }
  * { box-sizing: border-box; }
  body { margin:0; font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; background:var(--bg); color:var(--text); }
  a { color: inherit; }
`;

/** Dark overrides for Swagger UI, which ships a light theme only. */
const DARK_SWAGGER_STYLES = `
  .swagger-ui, .swagger-ui .info .title, .swagger-ui .info p, .swagger-ui .info li, .swagger-ui .info table,
  .swagger-ui .opblock-tag, .swagger-ui .opblock .opblock-summary-path, .swagger-ui .opblock .opblock-summary-path__deprecated,
  .swagger-ui .opblock .opblock-summary-description, .swagger-ui .opblock-description-wrapper p,
  .swagger-ui .opblock-external-docs-wrapper p, .swagger-ui .opblock-title_normal p, .swagger-ui .opblock .opblock-section-header h4,
  .swagger-ui .opblock .opblock-section-header > label, .swagger-ui table thead tr td, .swagger-ui table thead tr th,
  .swagger-ui .parameter__name, .swagger-ui .parameter__type, .swagger-ui .parameter__in, .swagger-ui .parameter__extension,
  .swagger-ui .response-col_status, .swagger-ui .response-col_links, .swagger-ui .responses-inner h4, .swagger-ui .responses-inner h5,
  .swagger-ui .tab li, .swagger-ui .model-title, .swagger-ui .model, .swagger-ui section.models h4, .swagger-ui .servers-title,
  .swagger-ui .servers > label, .swagger-ui .scheme-container .schemes > label, .swagger-ui label, .swagger-ui .btn,
  .swagger-ui .dialog-ux .modal-ux-header h3, .swagger-ui .dialog-ux .modal-ux-content p, .swagger-ui .dialog-ux .modal-ux-content h4,
  .swagger-ui .renderedMarkdown p, .swagger-ui .markdown p, .swagger-ui .prop-type, .swagger-ui .prop-format,
  .swagger-ui .opblock-tag small, .swagger-ui .info .base-url, .swagger-ui .loading-container .loading:after { color: var(--text); }
  .swagger-ui .opblock-tag small, .swagger-ui .opblock .opblock-summary-description, .swagger-ui .parameter__in,
  .swagger-ui .prop-format, .swagger-ui .info .base-url { color: var(--muted); }
  .swagger-ui .info a, .swagger-ui a.nostyle, .swagger-ui .info .url { color: #a78bfa; }
  .swagger-ui .info { margin: 32px 0 20px; }
  .swagger-ui .info .title { font-size: 28px; }
  .swagger-ui .info .description p { margin: 6px 0; color: var(--muted); }
  .swagger-ui .scheme-container { background: var(--panel); box-shadow: none; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); padding: 18px 0; }
  .swagger-ui .opblock-tag { border-bottom: 1px solid var(--line); }
  .swagger-ui .opblock-tag:hover { background: rgba(255,255,255,.03); }
  .swagger-ui .opblock { background: var(--panel); border-color: var(--line); box-shadow: none; }
  .swagger-ui .opblock .opblock-section-header { background: #1c1c27; box-shadow: none; }
  .swagger-ui .opblock.opblock-get { background: rgba(97,175,254,.08); border-color: rgba(97,175,254,.45); }
  .swagger-ui .opblock.opblock-post { background: rgba(73,204,144,.08); border-color: rgba(73,204,144,.45); }
  .swagger-ui .opblock.opblock-put { background: rgba(252,161,48,.08); border-color: rgba(252,161,48,.45); }
  .swagger-ui .opblock.opblock-patch { background: rgba(80,227,194,.08); border-color: rgba(80,227,194,.45); }
  .swagger-ui .opblock.opblock-delete { background: rgba(249,62,62,.08); border-color: rgba(249,62,62,.45); }
  .swagger-ui .opblock .opblock-summary { border-color: var(--line); }
  .swagger-ui .opblock-body pre.microlight, .swagger-ui .highlight-code > .microlight, .swagger-ui .model-box,
  .swagger-ui .responses-inner pre { background: #0f0f16 !important; border: 1px solid var(--line); }
  .swagger-ui section.models { border-color: var(--line); }
  .swagger-ui section.models .model-container { background: var(--panel); }
  .swagger-ui section.models .model-container:hover { background: #1c1c27; }
  .swagger-ui input[type=text], .swagger-ui input[type=password], .swagger-ui input[type=search], .swagger-ui input[type=email],
  .swagger-ui input[type=file], .swagger-ui textarea, .swagger-ui select, .swagger-ui .filter .operation-filter-input {
    background: var(--panel); color: var(--text); border: 1px solid var(--line); }
  .swagger-ui select { background-image: url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Cpath fill='%23f4f4f6' d='M13.418 7.859a.695.695 0 0 1 .978 0 .68.68 0 0 1 0 .969l-3.908 3.83a.697.697 0 0 1-.979 0l-3.908-3.83a.68.68 0 0 1 0-.969.695.695 0 0 1 .978 0L10 11l3.418-3.141z'/%3E%3C/svg%3E"); }
  .swagger-ui select { background-repeat: no-repeat; background-position: right 10px center; background-size: 20px; }
  .swagger-ui .servers > label, .swagger-ui .servers .computed-url, .swagger-ui .servers h4 { display: none; }
  .swagger-ui .servers table.variables { border: 0; margin: 0; }
  .swagger-ui .servers table.variables td { padding: 0; }
  .swagger-ui .servers table.variables td:first-child { display: none; }
  .swagger-ui .servers table.variables input { width: 320px; margin: 0; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  .swagger-ui .btn { border-color: var(--line); background: transparent; box-shadow: none; }
  .swagger-ui .btn.authorize { color: #49cc90; border-color: #49cc90; }
  .swagger-ui .btn.authorize svg, .swagger-ui .authorization__btn svg, .swagger-ui .expand-operation svg,
  .swagger-ui .opblock-tag svg, .swagger-ui .model-toggle:after, .swagger-ui .arrow { fill: var(--text); filter: none; }
  .swagger-ui svg.arrow, .swagger-ui .opblock-control-arrow svg, .swagger-ui button.model-box-control svg { fill: var(--text); }
  .swagger-ui .model-toggle:after { filter: invert(1); }
  .swagger-ui .dialog-ux .modal-ux { background: var(--panel); border-color: var(--line); }
  .swagger-ui .dialog-ux .modal-ux-header { border-color: var(--line); }
  .swagger-ui .dialog-ux .modal-ux-header .close-modal svg { fill: var(--text); }
  .swagger-ui .auth-container { border-color: var(--line); }
  .swagger-ui table tbody tr td { border-color: var(--line); }
  .swagger-ui .parameters-col_description input, .swagger-ui .parameters-col_description select { max-width: 340px; }
  .swagger-ui .tab li:first-of-type:after { background: var(--line); }
  .swagger-ui .response-control-media-type__accept-message { color: #49cc90; }
  .swagger-ui .markdown code, .swagger-ui .renderedMarkdown code { background: #1c1c27; color: #c4b5fd; }
`;

export function renderLandingPage(
  cards: readonly CategoryCard[],
  meta: { version: string; buildSha: string },
): string {
  const total = cards.reduce((sum, card) => sum + card.routeCount, 0);
  const cardHtml = cards
    .map(({ category, routeCount }) => {
      const slug = escapeHtml(category.slug);
      return `
      <a class="card" href="/docs/${slug}" style="--accent:${escapeHtml(category.accent)}" data-search="${escapeHtml(`${category.title} ${category.description}`.toLowerCase())}">
        <div class="card-head">
          <span class="icon" aria-hidden="true">${escapeHtml(category.icon)}</span>
          <span class="count">${routeCount} endpoint${routeCount === 1 ? '' : 's'}</span>
        </div>
        <h2>${escapeHtml(category.title)} APIs</h2>
        <p>${escapeHtml(category.description)}</p>
        <span class="open">Open reference <span aria-hidden="true">→</span></span>
      </a>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex" />
  <title>C1RCLE API reference</title>
  <style>
    ${BASE_STYLES}
    main { max-width: 1120px; margin: 0 auto; padding: 56px 24px 72px; }
    header h1 { font-size: 32px; margin: 0 0 8px; letter-spacing: -0.02em; }
    header p { color: var(--muted); margin: 0; line-height: 1.5; }
    .meta { margin-top: 12px; font-size: 13px; color: var(--muted); }
    .meta code { background: var(--panel); border: 1px solid var(--line); border-radius: 6px; padding: 1px 6px; }
    .search { margin: 28px 0 24px; width: 100%; max-width: 420px; padding: 11px 14px; border-radius: 10px; border: 1px solid var(--line); background: var(--panel); color: var(--text); font-size: 15px; }
    .search:focus { outline: 2px solid #7c3aed; outline-offset: 1px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 18px; }
    .card { display: flex; flex-direction: column; gap: 10px; text-decoration: none; background: var(--panel); border: 1px solid var(--line); border-top: 3px solid var(--accent); border-radius: 14px; padding: 22px; transition: transform .15s ease, box-shadow .15s ease, border-color .15s ease; }
    .card:hover, .card:focus-visible { transform: translateY(-3px); border-color: var(--accent); box-shadow: 0 12px 28px -12px var(--accent); outline: none; }
    .card-head { display: flex; align-items: center; justify-content: space-between; }
    .icon { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 10px; background: var(--accent); color: #fff; font-weight: 700; font-size: 18px; }
    .count { font-size: 12px; color: var(--muted); border: 1px solid var(--line); border-radius: 999px; padding: 3px 10px; }
    .card h2 { margin: 6px 0 0; font-size: 20px; }
    .card p { margin: 0; color: var(--muted); line-height: 1.5; font-size: 14px; flex: 1; }
    .open { color: var(--accent); font-weight: 600; font-size: 14px; }
    .empty { color: var(--muted); display: none; }
  </style>
</head>
<body>
  <main>
    <header>
      <h1>C1RCLE API reference</h1>
      <p>Choose an audience to open its interactive Swagger reference. ${total} endpoints across ${cards.length} categories.</p>
      <div class="meta">Version <code>${escapeHtml(meta.version)}</code> · Build <code>${escapeHtml(meta.buildSha)}</code> · Base path <code>/api/v2</code></div>
    </header>
    <input class="search" type="search" placeholder="Filter categories…" aria-label="Filter categories" />
    <section class="grid">${cardHtml}</section>
    <p class="empty">No category matches.</p>
  </main>
  <script>
    const input = document.querySelector('.search');
    const cards = [...document.querySelectorAll('.card')];
    const empty = document.querySelector('.empty');
    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      let shown = 0;
      for (const card of cards) {
        const match = !q || card.dataset.search.includes(q);
        card.style.display = match ? '' : 'none';
        if (match) shown++;
      }
      empty.style.display = shown ? 'none' : 'block';
    });
  </script>
</body>
</html>`;
}

export function renderSwaggerPage(
  current: ApiDocsCategory,
  all: readonly ApiDocsCategory[],
): string {
  const slug = escapeHtml(current.slug);
  const tabs = all
    .map(
      (category) =>
        `<a href="/docs/${escapeHtml(category.slug)}"${category.slug === current.slug ? ' aria-current="page"' : ''} style="--accent:${escapeHtml(category.accent)}">${escapeHtml(category.title)}</a>`,
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex" />
  <title>${escapeHtml(current.title)} APIs · C1RCLE API reference</title>
  <link rel="stylesheet" href="${SWAGGER_UI_BASE}/swagger-ui.css" integrity="${SWAGGER_UI_CSS_SRI}" crossorigin="anonymous" />
  <style>
    ${BASE_STYLES}
    body { background: var(--bg); color: var(--text); color-scheme: dark; --bg:#0b0b10; --panel:#15151d; --line:#262633; --text:#f4f4f6; --muted:#9a9aab; }
    .bar { position: sticky; top: 0; z-index: 10; display: flex; flex-wrap: wrap; align-items: center; gap: 16px; padding: 12px 24px; background: #0b0b10; color: #f4f4f6; border-bottom: 3px solid ${escapeHtml(current.accent)}; }
    .bar .back { text-decoration: none; font-weight: 600; font-size: 14px; opacity: .85; }
    .bar .back:hover { opacity: 1; }
    .bar nav { display: flex; flex-wrap: wrap; gap: 6px; margin-left: auto; }
    .bar nav a { text-decoration: none; font-size: 13px; padding: 6px 12px; border-radius: 999px; border: 1px solid #2c2c3a; color: #c9c9d6; }
    .bar nav a:hover { border-color: var(--accent); color: #fff; }
    .bar nav a[aria-current="page"] { background: var(--accent); border-color: var(--accent); color: #fff; }
    .swagger-ui .topbar { display: none; }
    ${DARK_SWAGGER_STYLES}
  </style>
</head>
<body>
  <div class="bar">
    <a class="back" href="/docs">← All APIs</a>
    <nav aria-label="API categories">${tabs}</nav>
  </div>
  <div id="swagger-ui"></div>
  <script src="${SWAGGER_UI_BASE}/swagger-ui-bundle.js" integrity="${SWAGGER_UI_JS_SRI}" crossorigin="anonymous"></script>
  <script>
    window.ui = SwaggerUIBundle({
      url: '/docs/${slug}/openapi.json',
      dom_id: '#swagger-ui',
      deepLinking: true,
      docExpansion: 'none',
      filter: true,
      persistAuthorization: true,
      displayRequestDuration: true,
      withCredentials: true,
      tryItOutEnabled: false,
    });
  </script>
</body>
</html>`;
}
