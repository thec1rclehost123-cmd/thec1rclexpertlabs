/**
 * ─── API reference styles ─────────────────────────────────────────────────────
 * One set of colour variables drives both pages, in light and dark. Colour is
 * kept for meaning: the accent marks what you can act on, and each HTTP method
 * has its own.
 */

export const BASE_STYLES = `
  :root {
    color-scheme: light dark;
    --bg:#f7f7f8; --panel:#ffffff; --raised:#f0f0f2; --line:#dedee3; --text:#17171c; --muted:#5b5b67;
    --accent:#c2401f; --on-accent:#ffffff; --notice:#fff4e8; --notice-line:#f0cfa8;
    --get:#1d5fbf; --post:#1a7440; --put:#8a5a00; --patch:#6b46b8; --delete:#b3261e;
    --glass:rgba(255,255,255,.58); --glass-line:rgba(255,255,255,.9); --glass-shadow:0 10px 30px -12px rgba(40,30,60,.22);
    --glow-1:rgba(255,128,96,.42); --glow-2:rgba(104,138,255,.38); --glow-3:rgba(64,190,170,.32); --glow-4:rgba(176,120,240,.24);
    --mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  }
  @media (prefers-color-scheme: dark) { :root {
    --bg:#0f0f13; --panel:#17171d; --raised:#1f1f27; --line:#2c2c36; --text:#f2f2f5; --muted:#b6b6c4;
    --accent:#ff8a6e; --on-accent:#1f0c06; --notice:#2a1f14; --notice-line:#5a4022;
    --get:#7ab8ff; --post:#6fd39a; --put:#f0b35a; --patch:#c3a6ff; --delete:#ff8f86;
    --glass:rgba(255,255,255,.075); --glass-line:rgba(255,255,255,.16); --glass-shadow:inset 0 1px 0 rgba(255,255,255,.14), 0 14px 36px -14px rgba(0,0,0,.6);
    --glow-1:rgba(255,98,66,.38); --glow-2:rgba(74,104,255,.36); --glow-3:rgba(20,168,150,.26); --glow-4:rgba(150,70,220,.3);
  } }
  * { box-sizing: border-box; }
  body { margin:0; font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; font-size:15px; line-height:1.5; background:var(--bg); color:var(--text); }
  /* Soft light behind the page: glass needs something to show through it. */
  body::before { content:""; position:fixed; inset:0; z-index:-1; background:
    radial-gradient(58vw 56vh at 8% 0%, var(--glow-1), transparent 70%),
    radial-gradient(52vw 60vh at 98% 28%, var(--glow-2), transparent 70%),
    radial-gradient(60vw 52vh at 30% 104%, var(--glow-3), transparent 70%),
    radial-gradient(44vw 50vh at 50% 52%, var(--glow-4), transparent 72%), var(--bg); }
  .glass { background:var(--glass); border:1px solid var(--glass-line); box-shadow:var(--glass-shadow); -webkit-backdrop-filter:blur(18px) saturate(1.5); backdrop-filter:blur(18px) saturate(1.5); }
  @media (prefers-reduced-transparency: reduce) { :root { --glass:var(--panel); --glass-line:var(--line); } body::before { background:var(--bg); } }
  a { color: inherit; }
  button, input, select { font: inherit; }
  :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  [hidden] { display: none !important; }
  .button { border:1px solid var(--line); border-radius:8px; background:var(--panel); color:var(--text); padding:7px 14px; font-weight:600; font-size:14px; cursor:pointer; }
  .button:hover { border-color:var(--muted); }
  .button.primary { background:var(--accent); border-color:var(--accent); color:var(--on-accent); }
  .button:disabled { opacity:.6; cursor:default; }
  .method { font:700 12px/1 var(--mono); }
  .method.GET { color:var(--get); } .method.POST { color:var(--post); } .method.PUT { color:var(--put); }
  .method.PATCH { color:var(--patch); } .method.DELETE { color:var(--delete); }
`;

export const LANDING_STYLES = `
  main { max-width:1160px; margin:0 auto; padding:48px 24px 80px; }
  h1 { font-size:32px; line-height:1.2; letter-spacing:-.02em; margin:0 0 8px; }
  h2 { font-size:18px; margin:0; }
  .lead { color:var(--muted); margin:0; max-width:62ch; }
  .search { position:relative; margin:28px 0 0; }
  .search input { width:100%; height:52px; padding:0 64px 0 18px; font-size:17px; border-radius:14px; border:1px solid var(--glass-line); background:var(--glass); box-shadow:var(--glass-shadow); -webkit-backdrop-filter:blur(18px) saturate(1.5); backdrop-filter:blur(18px) saturate(1.5); color:var(--text); }
  .search input::placeholder { color:var(--muted); }
  .search kbd { position:absolute; right:16px; top:14px; padding:1px 8px; font:13px/22px var(--mono); color:var(--muted); border:1px solid var(--glass-line); border-radius:6px; }
  .result-count { margin:14px 0 6px; font-size:14px; color:var(--muted); }
  .operations { list-style:none; margin:0; padding:0; border-radius:14px; overflow:hidden; }
  .operations li + li { border-top:1px solid var(--glass-line); }
  .operations a, .operations .gone { display:grid; grid-template-columns:64px minmax(0,1fr) auto; gap:2px 12px; align-items:baseline; padding:10px 16px; text-decoration:none; }
  .operations a:hover { background:var(--glass); }
  .operations .title { font-weight:600; }
  .operations .where { font-size:13px; color:var(--muted); text-align:right; }
  .operations .path { grid-column:2 / -1; font:13px/1.5 var(--mono); color:var(--muted); overflow-wrap:anywhere; }
  .operations .gone .title { text-decoration:line-through; }
  .changes { margin-top:28px; padding:16px 20px; border-radius:18px; }
  .changes header { display:flex; flex-wrap:wrap; gap:8px 16px; align-items:center; justify-content:space-between; }
  .changes .operations { margin:8px -20px 0; max-height:340px; overflow:auto; border-radius:0; border-top:1px solid var(--glass-line); }
  .start { margin:36px 0 0; padding:0; list-style:none; counter-reset:step; display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:24px; }
  .start li { counter-increment:step; color:var(--muted); font-size:14px; }
  .start strong { display:block; color:var(--text); font-size:15px; }
  .start strong::before { content:counter(step) ". "; }
  .cards { margin-top:32px; display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:20px; }
  .card { display:flex; flex-direction:column; padding:20px; border-radius:20px; }
  .card:not([open]) { align-self:start; }
  .card::details-content { display:flex; flex-direction:column; flex:1; }
  .card summary { display:flex; align-items:center; gap:12px; list-style:none; cursor:pointer; border-radius:10px; }
  .card summary::-webkit-details-marker { display:none; }
  .card summary::after { content:""; flex:none; width:8px; height:8px; margin:0 4px 4px 0; border:solid var(--muted); border-width:0 2px 2px 0; transform:rotate(45deg); transition:transform .15s ease; }
  .card[open] summary::after { margin-bottom:-4px; transform:rotate(-135deg); }
  .card summary:hover::after { border-color:var(--text); }
  .card svg { flex:none; width:24px; height:24px; fill:none; stroke:var(--accent); stroke-width:1.75; stroke-linecap:round; stroke-linejoin:round; }
  .card .total { margin-left:auto; }
  .card p { margin:12px 0 0; font-size:14px; color:var(--muted); }
  .card .groups { list-style:none; margin:12px 0 0; padding:0; }
  .card .groups a { display:flex; justify-content:space-between; gap:12px; margin:0 -10px; padding:5px 10px; border-radius:8px; text-decoration:none; }
  .card .groups a:hover { background:var(--glass); color:var(--accent); }
  .card .groups span, .total { color:var(--muted); font-variant-numeric:tabular-nums; }
  .card .open-all { margin-top:auto; padding-top:16px; font-size:14px; font-weight:600; color:var(--accent); text-decoration:none; }
  .card .open-all:hover { text-decoration:underline; }
  .total { font-size:14px; font-weight:400; }
  footer { margin-top:28px; font-size:13px; color:var(--muted); }
  @media (max-width:1000px) { .cards { grid-template-columns:repeat(2,minmax(0,1fr)); } }
  @media (prefers-reduced-motion: reduce) { .card summary::after { transition:none; } }
  @media (max-width:760px) {
    main { padding:32px 16px 56px; }
    .start, .cards { grid-template-columns:minmax(0,1fr); }
    .start { gap:16px; }
    .operations a, .operations .gone { grid-template-columns:56px minmax(0,1fr); }
    .operations .where { grid-column:2; text-align:left; }
  }
`;

/** The bar and login box around Swagger UI, then Swagger UI itself. */
export const SWAGGER_STYLES = `
  /* The page scrolls below the bar, so opening an API never hides it behind. */
  body { display:flex; flex-direction:column; height:100vh; height:100dvh; }
  .bar, .swagger-ui .opblock { background:var(--glass) !important; border-color:var(--glass-line) !important; }
  .bar { flex:none; display:flex; flex-wrap:wrap; align-items:center; gap:8px 20px; padding:10px 24px; background:var(--panel); border-bottom:1px solid var(--line); }
  .bar .back { text-decoration:none; font-weight:600; font-size:14px; white-space:nowrap; }
  .bar .back:hover { color:var(--accent); }
  .bar nav { display:flex; gap:2px; overflow-x:auto; }
  .bar nav a { text-decoration:none; font-size:14px; padding:6px 10px; border-radius:7px; color:var(--muted); white-space:nowrap; }
  .bar nav a:hover { background:var(--raised); color:var(--text); }
  .bar nav a[aria-current="page"] { background:var(--raised); color:var(--text); font-weight:600; }
  .account { display:flex; flex-wrap:wrap; align-items:center; gap:8px 12px; margin-left:auto; font-size:14px; color:var(--muted); }
  .account select { max-width:200px; height:34px; border-radius:8px; border:1px solid var(--line); background:var(--panel); color:var(--text); padding:0 8px; font-size:14px; }
  .notice { display:flex; flex-wrap:wrap; gap:8px 16px; align-items:center; max-width:1460px; margin:20px auto 0; padding:12px 16px; background:var(--notice); border:1px solid var(--notice-line); border-radius:10px; font-size:14px; }
  .notice .button { margin-left:auto; }
  .page { flex:1; overflow:auto; padding:0 24px 64px; }
  dialog { width:min(400px, calc(100vw - 32px)); padding:24px; border:1px solid var(--line); border-radius:12px; background:var(--panel); color:var(--text); }
  dialog::backdrop { background:rgba(0,0,0,.5); }
  dialog h2 { margin:0 0 4px; font-size:20px; }
  dialog p { margin:0 0 16px; font-size:14px; color:var(--muted); }
  dialog label { display:block; margin-bottom:12px; font-size:14px; font-weight:600; }
  dialog input { display:block; width:100%; height:42px; margin-top:4px; padding:0 12px; border-radius:8px; border:1px solid var(--line); background:var(--bg); color:var(--text); }
  dialog .error { color:var(--delete); }
  dialog .actions { display:flex; justify-content:flex-end; gap:8px; }

  .swagger-ui { font-family:inherit; }
  .swagger-ui .wrapper { max-width:1460px; padding:0; }
  .swagger-ui, .swagger-ui .info .title, .swagger-ui .opblock-tag, .swagger-ui .opblock .opblock-summary-path,
  .swagger-ui .opblock .opblock-summary-description, .swagger-ui .opblock .opblock-section-header h4,
  .swagger-ui .opblock .opblock-section-header > label, .swagger-ui table thead tr td, .swagger-ui table thead tr th,
  .swagger-ui .parameter__name, .swagger-ui .parameter__type, .swagger-ui .response-col_status, .swagger-ui .response-col_links,
  .swagger-ui .responses-inner h4, .swagger-ui .responses-inner h5, .swagger-ui .tab li, .swagger-ui .tab li button.tablinks,
  .swagger-ui .model-title, .swagger-ui .model, .swagger-ui section.models h4, .swagger-ui label, .swagger-ui .btn,
  .swagger-ui .dialog-ux .modal-ux-header h3, .swagger-ui .dialog-ux .modal-ux-content p, .swagger-ui .dialog-ux .modal-ux-content h4,
  .swagger-ui .renderedMarkdown p, .swagger-ui .prop-type, .swagger-ui .json-schema-2020-12__title,
  .swagger-ui .json-schema-2020-12-keyword__name, .swagger-ui .json-schema-2020-12-property .json-schema-2020-12__title { color:var(--text); font-family:inherit; }
  .swagger-ui .parameter__in, .swagger-ui .prop-format, .swagger-ui .info .description p, .swagger-ui .parameter__extension,
  .swagger-ui .json-schema-2020-12__attribute, .swagger-ui .json-schema-2020-12-keyword__value,
  .swagger-ui .json-schema-2020-12-keyword__value--secondary { color:var(--muted); }
  .swagger-ui .json-schema-2020-12, .swagger-ui .json-schema-2020-12-accordion, .swagger-ui .json-schema-2020-12-expand-deep-button { background:transparent; color:var(--muted); }
  .swagger-ui .json-schema-2020-12__constraint { background:var(--raised); color:var(--text); }
  .swagger-ui .json-schema-2020-12-accordion__icon svg { fill:var(--muted); }
  .swagger-ui a, .swagger-ui .info a { color:var(--accent); }
  .swagger-ui .topbar, .swagger-ui .scheme-container .auth-wrapper, .swagger-ui .info hgroup.main > a, .swagger-ui .info .title small,
  .swagger-ui .operation-servers, .swagger-ui .try-out { display:none; }
  .swagger-ui .info { margin:32px 0 16px; }
  .swagger-ui .info .title { font-size:28px; letter-spacing:-.02em; }
  .swagger-ui .info .description p { margin:4px 0 0; font-size:15px; }
  .swagger-ui .scheme-container { background:none; box-shadow:none; padding:0; margin:0 0 16px; }
  .swagger-ui .servers > label, .swagger-ui .servers .computed-url, .swagger-ui .servers h4, .swagger-ui .servers table td:first-child { display:none; }
  .swagger-ui .servers-title { display:block; margin-bottom:4px; font-size:0; }
  .swagger-ui .servers-title::after { content:"Requests go to"; font-size:14px; font-weight:400; color:var(--muted); font-family:inherit; }
  .swagger-ui .servers table { border:0; margin:0; }
  .swagger-ui .servers table td { padding:0; }
  .swagger-ui .servers table input[type=text] { width:340px; max-width:calc(100vw - 48px); margin:0; font-family:var(--mono); }
  .swagger-ui input[type=text], .swagger-ui input[type=password], .swagger-ui input[type=search], .swagger-ui input[type=email],
  .swagger-ui input[type=file], .swagger-ui textarea, .swagger-ui select { background-color:var(--panel); color:var(--text); border:1px solid var(--line); border-radius:8px; box-shadow:none; }
  .swagger-ui select { background-image:url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Cpath fill='%23888894' d='M13.418 7.859a.695.695 0 0 1 .978 0 .68.68 0 0 1 0 .969l-3.908 3.83a.697.697 0 0 1-.979 0l-3.908-3.83a.68.68 0 0 1 0-.969.695.695 0 0 1 .978 0L10 11l3.418-3.141z'/%3E%3C/svg%3E"); background-repeat:no-repeat; background-position:right 10px center; background-size:20px; }
  .swagger-ui .filter { margin:0 auto 12px; }
  .swagger-ui .filter .wrapper, .swagger-ui .filter .col-12 { padding:0; }
  .swagger-ui .filter .operation-filter-input { width:100%; height:48px; margin:0; padding:0 16px; font-size:16px; border:1px solid var(--line); border-radius:10px; }
  .swagger-ui .opblock-tag { padding:14px 0; font-size:19px; border-bottom:1px solid var(--line); }
  .swagger-ui .opblock-tag:hover { background:none; color:var(--accent); }
  .swagger-ui .opblock-tag small { flex:0 0 auto; padding:0 12px; }
  .swagger-ui .opblock-tag small p { margin:0; font-size:14px; color:var(--muted); }
  .swagger-ui .opblock-tag > a { flex:1; }
  .swagger-ui .opblock-tag-section { margin-bottom:8px; }
  .swagger-ui .opblock, .swagger-ui .opblock.opblock-get, .swagger-ui .opblock.opblock-post, .swagger-ui .opblock.opblock-put,
  .swagger-ui .opblock.opblock-patch, .swagger-ui .opblock.opblock-delete { margin:8px 0; background:var(--panel); border:1px solid var(--line); border-radius:10px; box-shadow:none; }
  .swagger-ui .opblock { scroll-margin-top:12px; }
  .swagger-ui .opblock:hover { border-color:var(--muted); }
  .swagger-ui .opblock .opblock-summary, .swagger-ui .opblock.is-open .opblock-summary { padding:8px 12px; border-color:var(--line); }
  .swagger-ui .opblock .opblock-summary-method { min-width:68px; padding:6px 0; background:none !important; text-align:left; text-shadow:none; font:700 13px/1 var(--mono); }
  .swagger-ui .opblock-get .opblock-summary-method { color:var(--get); } .swagger-ui .opblock-post .opblock-summary-method { color:var(--post); }
  .swagger-ui .opblock-put .opblock-summary-method { color:var(--put); } .swagger-ui .opblock-patch .opblock-summary-method { color:var(--patch); }
  .swagger-ui .opblock-delete .opblock-summary-method { color:var(--delete); }
  .swagger-ui .opblock .opblock-summary-path-description-wrapper { flex-direction:row-reverse; justify-content:flex-end; gap:4px 16px; padding:0; }
  .swagger-ui .opblock .opblock-summary-description { flex:0 1 auto; font-size:15px; font-weight:600; }
  .swagger-ui .opblock .opblock-summary-path { flex-shrink:1; max-width:100%; padding:0; font:13px/1.5 var(--mono); }
  .swagger-ui .opblock .opblock-summary-path a { color:var(--muted); }
  .swagger-ui .opblock .opblock-section-header { min-height:44px; padding:6px 16px; background:var(--raised); box-shadow:none; }
  .swagger-ui .opblock-description-wrapper { padding:16px; }
  .swagger-ui .opblock-description-wrapper, .swagger-ui .opblock-description-wrapper p { color:var(--text); font-family:inherit; }
  .swagger-ui .opblock-description-wrapper p { margin:0 0 6px; font-size:14px; }
  .swagger-ui textarea.body-param__text { height:auto; min-height:120px; max-height:480px; field-sizing:content; font-weight:400; }
  .swagger-ui .opblock .tab-header .tab-item.active h4 span::after { background:var(--accent) !important; }
  .swagger-ui table tbody tr td, .swagger-ui table thead tr td, .swagger-ui table thead tr th { border-color:var(--line); }
  .swagger-ui .parameters-col_description input, .swagger-ui .parameters-col_description select { max-width:380px; width:100%; }
  .swagger-ui .parameter__name.required span, .swagger-ui .parameter__name.required::after { color:var(--delete); }
  .swagger-ui .markdown code, .swagger-ui .renderedMarkdown code { background:var(--raised); color:var(--text); }
  .swagger-ui .opblock-body pre.microlight, .swagger-ui .highlight-code > .microlight { background:#17171d !important; border:1px solid var(--line); border-radius:8px; }
  .swagger-ui .model-box { background:var(--raised); border-radius:8px; }
  .swagger-ui section.models { display:none; }
  .swagger-ui .btn { border-color:var(--line); background:transparent; box-shadow:none; border-radius:8px; }
  .swagger-ui .btn.execute { background:var(--accent); border-color:var(--accent); color:var(--on-accent); }
  .swagger-ui .btn.cancel { color:var(--delete); border-color:var(--delete); }
  .swagger-ui .btn-group, .swagger-ui .execute-wrapper { display:flex; gap:12px; padding:16px; }
  .swagger-ui .btn-group .btn, .swagger-ui .execute-wrapper .btn { flex:0 1 200px; width:auto; padding:10px 24px; border-radius:8px !important; }
  .swagger-ui .expand-operation svg, .swagger-ui svg.arrow, .swagger-ui .opblock-control-arrow svg, .swagger-ui button.model-box-control svg,
  .swagger-ui .authorization__btn svg, .swagger-ui .dialog-ux .close-modal svg, .swagger-ui .copy-to-clipboard button svg { fill:var(--muted); }
  .swagger-ui .dialog-ux .modal-ux { background:var(--panel); border-color:var(--line); }
  .swagger-ui .dialog-ux .modal-ux-header, .swagger-ui .auth-container { border-color:var(--line); }
  .swagger-ui .tab li:first-of-type::after { background:var(--line); }
  .swagger-ui .response-control-media-type__accept-message { color:var(--post); }
  .swagger-ui .loading-container .loading::after { color:var(--text); }
  @media (max-width:760px) {
    .bar, .page { padding-left:16px; padding-right:16px; }
    .account { margin-left:0; }
    .swagger-ui .filter .operation-filter-input, .swagger-ui .parameters input { max-width:none; }
    .swagger-ui .opblock .opblock-summary-path-description-wrapper { flex-direction:column-reverse; align-items:flex-start; }
  }
`;
