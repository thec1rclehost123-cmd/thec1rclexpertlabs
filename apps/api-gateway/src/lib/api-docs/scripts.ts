/**
 * ─── API reference browser scripts ────────────────────────────────────────────
 * Plain browser JavaScript, inlined into the pages. Every value from the API is
 * placed with `textContent`, never as HTML.
 */

/** Search, and what changed since this browser last looked. */
export const LANDING_SCRIPT = `
  const SEEN_KEY = 'c1rcle-docs-seen';
  const MAX_RESULTS = 40;
  const $ = (selector) => document.querySelector(selector);
  const input = $('.search input');
  let operations = [];

  function row(operation, tag) {
    const item = document.createElement('li');
    const line = document.createElement(operation.href ? 'a' : 'div');
    if (operation.href) line.href = operation.href; else line.className = 'gone';
    const part = (className, text) => {
      const span = document.createElement('span');
      span.className = className;
      span.textContent = text;
      line.append(span);
    };
    part('method ' + operation.method, operation.method);
    part('title', operation.title);
    part('where', tag || operation.category + ', ' + operation.group);
    part('path', operation.path);
    item.append(line);
    return item;
  }

  function search() {
    const words = input.value.trim().toLowerCase().split(/\\s+/).filter(Boolean);
    const searching = words.length > 0;
    $('.home').hidden = searching;
    $('.results').hidden = !searching;
    if (!searching) return;
    const found = operations.filter((operation) => {
      const text = [operation.method, operation.title, operation.path, operation.category, operation.group].join(' ').toLowerCase();
      return words.every((word) => text.includes(word));
    });
    // Matches in the title first: that is what people usually type.
    const inTitle = (operation) => words.every((word) => operation.title.toLowerCase().includes(word));
    found.sort((a, b) => inTitle(b) - inTitle(a));
    $('.result-count').textContent = found.length === 0
      ? 'No API matches. Try fewer or different words, for example "refund" or "door".'
      : found.length > MAX_RESULTS
        ? 'Showing ' + MAX_RESULTS + ' of ' + found.length + ' APIs. Type more to narrow it down.'
        : found.length + (found.length === 1 ? ' API' : ' APIs');
    const list = $('.results .operations');
    list.hidden = found.length === 0;
    list.replaceChildren(...found.slice(0, MAX_RESULTS).map((operation) => row(operation)));
  }

  function showChanges() {
    const key = (operation) => operation.method + ' ' + operation.path;
    const now = Object.fromEntries(operations.map((operation) => [key(operation), [operation.hash, operation.title]]));
    const save = () => localStorage.setItem(SEEN_KEY, JSON.stringify(now));
    let seen = null;
    try { seen = JSON.parse(localStorage.getItem(SEEN_KEY)); } catch { /* unreadable: start again */ }
    if (!seen) return save();
    const rows = [];
    for (const operation of operations) {
      const before = seen[key(operation)];
      if (!before) rows.push(row(operation, 'New'));
      else if (before[0] !== operation.hash) rows.push(row(operation, 'Changed'));
    }
    for (const [name, [, title]] of Object.entries(seen)) {
      if (now[name]) continue;
      const [method, path] = name.split(' ');
      rows.push(row({ method, path, title }, 'Removed'));
    }
    if (rows.length === 0) return;
    $('.changes h2').textContent = rows.length + (rows.length === 1 ? ' API' : ' APIs') + ' changed since your last visit';
    $('.changes .operations').replaceChildren(...rows);
    $('.changes').hidden = false;
    $('.changes button').onclick = () => { save(); $('.changes').hidden = true; };
  }

  const load = () => fetch('/docs/index.json').then((response) => response.json());

  load().then((index) => {
    operations = index.operations;
    showChanges();
    search();
    // The API restarts when its code is saved: pick that up on the way back.
    window.addEventListener('focus', () => {
      load().then((latest) => { if (latest.revision !== index.revision) location.reload(); }).catch(() => {});
    });
  });
  input.addEventListener('input', search);
  document.addEventListener('keydown', (event) => {
    if (event.key === '/' && document.activeElement !== input) { event.preventDefault(); input.focus(); }
    if (event.key === 'Escape' && document.activeElement === input) { input.value = ''; search(); }
    if (event.key === 'Enter' && document.activeElement === input) $('.results a')?.click();
  });
`;

/**
 * Swagger UI with the tedious parts done: log in once for every page, pick the
 * organization once, and never invent an idempotency key by hand. The document
 * served at `openapi.json` stays exact; these defaults exist only on the page.
 */
export const SWAGGER_SCRIPT = `
  const ORGANIZATION_KEY = 'c1rcle-docs-organization';
  const AUTO_KEY = 'auto';
  const $ = (selector) => document.querySelector(selector);
  const page = JSON.parse($('#page').textContent);
  const api = (path, token, options = {}) =>
    fetch('/api/v2' + path, { credentials: 'omit', ...options, headers: { ...(token ? { authorization: 'Bearer ' + token } : {}), ...options.headers } });
  // Works on http://192.168.x.x too, where crypto.randomUUID does not exist.
  const randomKey = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('');

  function savedToken() {
    try { return JSON.parse(localStorage.getItem('authorized'))?.bearerAuth?.value || ''; } catch { return ''; }
  }

  function withDefaults(spec) {
    const organization = localStorage.getItem(ORGANIZATION_KEY);
    for (const methods of Object.values(spec.paths)) {
      for (const parameter of Object.values(methods).flatMap((operation) => operation.parameters || [])) {
        if (parameter.name === 'idempotency-key') {
          parameter.schema = { ...parameter.schema, default: AUTO_KEY };
          parameter.description += ' Keep "auto" to use a new key every time.';
        }
        if (organization && (parameter.name === 'x-organization-id' || parameter.name === 'organizationId')) {
          parameter.schema = { ...parameter.schema, default: organization };
        }
      }
    }
    return spec;
  }

  /** The built-in filter only looks at section names. */
  function filterOperations(sections, phrase) {
    const words = phrase.toLowerCase().split(/\\s+/).filter(Boolean);
    return sections
      .map((section, name) => section.set('operations', section.get('operations').filter((entry) => {
        const text = [name, entry.get('method'), entry.get('path'), entry.getIn(['operation', 'summary'])].join(' ').toLowerCase();
        return words.every((word) => text.includes(word));
      })))
      .filter((section) => section.get('operations').size > 0);
  }

  async function showAccount() {
    const token = savedToken();
    const session = token ? await api('/auth/session', token).then((response) => (response.ok ? response.json() : null)) : null;
    if (token && !session) ui.authActions.logoutWithPersistOption(['bearerAuth']);
    $('.who').textContent = session ? session.user.email : 'Not logged in';
    $('.log-in').hidden = Boolean(session);
    $('.log-out').hidden = !session;
    const picker = $('.organization');
    picker.hidden = true;
    if (!session || session.user.role === 'guest') return;
    const organizations = await api('/organizations?limit=100', token).then((response) => (response.ok ? response.json() : { items: [] }));
    if (organizations.items.length === 0) return;
    const chosen = localStorage.getItem(ORGANIZATION_KEY);
    if (!organizations.items.some((item) => item.id === chosen)) chooseOrganization(organizations.items[0].id);
    picker.replaceChildren(...organizations.items.map((item) => new Option(item.name, item.id)));
    picker.value = localStorage.getItem(ORGANIZATION_KEY);
    picker.hidden = false;
  }

  function chooseOrganization(id) {
    localStorage.setItem(ORGANIZATION_KEY, id);
    ui.specActions.updateJsonSpec(withDefaults(structuredClone(spec)));
  }

  function setUpAccount() {
    const dialog = $('dialog');
    const error = $('dialog .error');
    const submit = $('dialog .primary');
    $('.log-in').onclick = () => dialog.showModal();
    $('dialog .cancel').onclick = () => dialog.close();
    $('.organization').onchange = (event) => chooseOrganization(event.target.value);
    $('dialog form').onsubmit = async (event) => {
      event.preventDefault();
      error.hidden = true;
      submit.disabled = true;
      try {
        const response = await api('/auth/login', '', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(Object.fromEntries(new FormData(event.target))),
        });
        const body = await response.json();
        if (!response.ok) {
          throw new Error(response.status === 401 ? 'The email or password is wrong. Check both and try again.' : body.message);
        }
        localStorage.removeItem(ORGANIZATION_KEY);
        ui.authActions.authorizeWithPersistOption({
          bearerAuth: { name: 'bearerAuth', schema: spec.components.securitySchemes.bearerAuth, value: body.accessToken },
        });
        event.target.reset();
        dialog.close();
        await showAccount();
      } catch (problem) {
        error.textContent = problem.message;
        error.hidden = false;
      } finally {
        submit.disabled = false;
      }
    };
    $('.log-out').onclick = async () => {
      await api('/auth/logout', savedToken(), { method: 'POST' }).catch(() => {});
      ui.authActions.logoutWithPersistOption(['bearerAuth']);
      localStorage.removeItem(ORGANIZATION_KEY);
      await showAccount();
    };
  }

  // Swagger adds a history entry for every section or API it opens or closes,
  // even while loading a link. Update the address in place instead, so one
  // press of Back leaves the page.
  history.pushState = history.replaceState.bind(history);

  let spec;
  let ui;
  fetch(page.specUrl).then((response) => response.json()).then((document_) => {
    spec = document_;
    ui = SwaggerUIBundle({
      spec: withDefaults(structuredClone(spec)),
      dom_id: '#swagger-ui',
      deepLinking: true,
      docExpansion: 'list',
      filter: true,
      plugins: [{ fn: { opsFilter: filterOperations } }],
      persistAuthorization: true,
      displayRequestDuration: true,
      tryItOutEnabled: true,
      withCredentials: true,
      requestInterceptor: (request) => {
        if (request.headers['idempotency-key'] === AUTO_KEY) request.headers['idempotency-key'] = randomKey();
        return request;
      },
      onComplete: () => {
        setUpAccount();
        // Swagger scrolls a linked API just under the edge, and the bar can
        // grow once the account shows: settle on it when both are done.
        const linked = location.hash.split('/').length > 2;
        showAccount().then(() => {
          if (linked) setTimeout(() => $('.opblock.is-open')?.scrollIntoView(), 700);
        });
      },
    });
    // Swagger draws its filter box later and always labels it "Filter by tag".
    const labelFilter = () => {
      const filter = $('.operation-filter-input');
      if (!filter) return requestAnimationFrame(labelFilter);
      filter.placeholder = 'Filter these APIs by name or path';
      filter.setAttribute('aria-label', filter.placeholder);
    };
    labelFilter();
  });

  window.addEventListener('focus', () => {
    fetch('/docs/index.json').then((response) => response.json())
      .then((index) => { $('.outdated').hidden = index.revision === page.revision; })
      .catch(() => {});
  });
  $('.outdated button').onclick = () => location.reload();
`;
