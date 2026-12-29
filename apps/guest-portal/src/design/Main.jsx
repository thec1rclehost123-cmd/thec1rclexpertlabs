import React from 'react';
import Base from './ui/Base.jsx';
import { topEl } from './data/events.js';
import { walletOf } from './data/orders.js';
import About from './pages/About.jsx';
import AppPage from './pages/AppPage.jsx';
import Claim from './pages/Claim.jsx';
import Event from './pages/Event.jsx';
import Explore from './pages/Explore.jsx';
import Help from './pages/Help.jsx';
import Home from './pages/Home.jsx';
import Hosts from './pages/Hosts.jsx';
import Legal from './pages/Legal.jsx';
import Login from './pages/Login.jsx';
import Oops from './pages/Oops.jsx';
import Place from './pages/Place.jsx';
import Profile from './pages/Profile.jsx';
import Saved from './pages/Saved.jsx';
import Search from './pages/Search.jsx';
import Settings from './pages/Settings.jsx';
import Tickets from './pages/Tickets.jsx';
import './styles/Main.css';

// THE C1RCLE website
export default class Main extends Base {
  state = {
    page:
      this.props.page ||
      (this.props.ev || this.props.start || this.props.status ? 'event' : 'home'),
    p: null,
    moved: false,
    fol: {},
    toast: '',
    gate: null,
    me: this.props.me === 'out' ? null : {},
    saves:
      this.props.saves === 'none' ? [] : ['laser', 'signal', 'afro', 'eclipse', 'aqua', 'neon'],
    orders: walletOf(this.props.wallet),
  };
  n = 0;
  // Bought, claimed, requested and waitlisted things all land here, so Tickets shows them.
  add = (o) => {
    this.n += 1;
    const id = o.id || 'n' + this.n;
    const via = { 'your UPI app': 'UPI', 'your bank': 'Card' }[o.via] || o.via;
    this.setState((s) => ({
      orders: [
        Object.assign(
          {
            who: (this.state.me || {}).name,
            no: 'C1 48' + (21 + this.n) + ' ' + (10 + this.n * 7),
          },
          o,
          { id, via },
        ),
      ].concat(s.orders),
    }));
    return id;
  };
  edit = (id, x) =>
    this.setState((s) => ({
      orders: s.orders.map((o) => (o.id === id ? Object.assign({}, o, x) : o)),
    }));
  drop = (id) => this.setState((s) => ({ orders: s.orders.filter((o) => o.id !== id) }));
  take = () => {
    this.drop('c1');
    this.add({ id: 'claimed', ev: 'laser', kind: 'claimed' });
  };
  componentWillUnmount() {
    clearTimeout(this.t);
    if (this.mo) this.mo.disconnect();
    if (this.keys) document.removeEventListener('keydown', this.keys);
  }
  root = (el) => {
    this.el = el;
  };
  // Keyboard: a window takes the focus when it opens, keeps it, closes on Escape and hands it back. When a page or a button goes away, focus moves on to what replaced it.
  componentDidMount() {
    const el = this.el;
    if (!el || typeof MutationObserver !== 'function') return;
    const shown = (x) =>
      !!x &&
      x.isConnected &&
      x.getClientRects().length > 0 &&
      getComputedStyle(x).visibility !== 'hidden';
    const CAN = 'button,a[href],input,select,textarea';
    const list = (x) =>
      [...x.querySelectorAll(CAN)].filter(
        (b) => shown(b) && b.tabIndex >= 0 && !b.disabled && !b.closest('[aria-hidden=true]'),
      );
    const top = () => [...el.querySelectorAll('[role=dialog]')].filter(shown).pop() || null;
    const land = (x) => {
      if (!x.matches(CAN)) x.tabIndex = -1;
      x.focus({ preventScroll: true });
    };
    const note = (x) => {
      const up = [];
      for (let a = x.parentElement; a && a !== el.parentElement; a = a.parentElement) up.push(a);
      return { el: x, up, name: x.getAttribute('aria-label') || x.textContent };
    };
    let due = false;
    const page = () => {
      const m = [...el.querySelectorAll('main')].filter(shown).pop();
      due = !m;
      if (m) land(m);
    };
    this.skip2 = () => {
      const m = [...el.querySelectorAll('main')].filter(shown).pop();
      if (m) {
        land(m);
        m.scrollIntoView({ block: 'start' });
      }
    };
    // Nothing takes focus until the person has pressed or typed something.
    let last = null;
    let back = null;
    let open = top();
    let used = false;
    const seen = (e) => {
      window.c1root = el;
      const x = e.target.closest && (e.target.closest(CAN) || (e.type === 'focusin' && e.target));
      if (x) {
        last = note(x);
        due = false;
      }
    };
    el.addEventListener('focusin', seen);
    el.addEventListener(
      'pointerdown',
      (e) => {
        used = true;
        seen(e);
        const m = el.querySelector('[data-menu][aria-expanded=true]');
        if (m && !m.contains(e.target) && !e.target.closest('.ev-mn')) m.click();
      },
      true,
    );
    const find = (l) => {
      if (!l) return;
      if (shown(l.el)) return land(l.el);
      for (const a of l.up) {
        if (!shown(a)) continue;
        if (a === el || a.querySelector('main')) return page();
        const c = list(a).filter((b) => !b.matches('input,select,textarea'));
        if (c.length)
          return land(
            c.find((b) => (b.getAttribute('aria-label') || b.textContent) === l.name) || c[0],
          );
      }
      page();
    };
    this.mo = new MutationObserver(() => {
      const d = top();
      const at = document.activeElement;
      if (d !== open) {
        const was = open;
        open = d;
        if (d) {
          if (!was) back = last;
          if (!d.contains(at) && used) land(d);
          return;
        }
        const b = back;
        back = null;
        if (!at || at === document.body || !shown(at)) {
          last = null;
          return find(b);
        }
        return;
      }
      // The next page can arrive a moment after the old one has gone.
      if (due) {
        if (!at || at === document.body || !shown(at)) page();
        else due = false;
      } else if (last && !shown(last.el) && (!at || at === document.body || !shown(at))) {
        const l = last;
        last = null;
        find(l);
      }
    });
    this.mo.observe(el, { childList: true, subtree: true });
    this.keys = (e) => {
      used = true;
      if (window.c1root ? window.c1root !== el : topEl() !== el) return;
      const d = top();
      const at = document.activeElement;
      if (e.key === 'Escape') {
        const x = d
          ? d.parentElement.querySelector('[aria-label="Close"]')
          : el.querySelector('[data-menu][aria-expanded=true]');
        if (x) x.click();
        return;
      }
      if (e.key === 'Tab' && d) {
        const l = list(d.closest('header') || d);
        if (!l.length) return;
        const i = l.indexOf(at);
        const n = e.shiftKey ? (i <= 0 ? l.length - 1 : -1) : i < 0 || i === l.length - 1 ? 0 : -1;
        if (n >= 0) {
          e.preventDefault();
          l[n].focus();
        }
        return;
      }
      const g =
        /^Arrow/.test(e.key) &&
        at &&
        at.getAttribute &&
        at.getAttribute('role') === 'radio' &&
        at.closest('[role=radiogroup]');
      if (g) {
        e.preventDefault();
        const l = [...g.querySelectorAll('[role=radio]')];
        const x = l[(l.indexOf(at) + (/Down|Right/.test(e.key) ? 1 : l.length - 1)) % l.length];
        x.focus();
      }
    };
    document.addEventListener('keydown', this.keys);
  }
  tell = (t) => {
    clearTimeout(this.t);
    this.setState({ toast: t });
    this.t = setTimeout(() => this.setState({ toast: '' }), 2400);
  };
  MINE = ['tickets', 'profile', 'saved', 'settings'];
  // Runs f now, or after logging in. The page underneath stays as it was, so a cart survives the login.
  gate = (f) => {
    if (this.state.me) return f();
    this.setState({ gate: { f }, toast: '' });
    this.top();
  };
  signIn = (me) => {
    const g = this.state.gate;
    const x = { me: Object.assign({}, me), gate: null };
    if (me.fresh) Object.assign(x, { orders: [], saves: [], fol: {} });
    this.setState(x);
    setTimeout(() => (g ? g.f() : this.go(this.state.page === 'setup' ? 'explore' : 'profile')), 0);
  };
  setMe = (x) => this.setState((s) => ({ me: Object.assign({}, s.me, x) }));
  save = (id) =>
    this.setState((s) => ({
      saves: s.saves.includes(id) ? s.saves.filter((k) => k !== id) : s.saves.concat(id),
    }));
  out = (t) => {
    this.setState({ me: null, page: 'home', p: null, moved: true, gate: null });
    if (this.props.onPage) this.props.onPage('home', null);
    this.top();
    this.tell(t);
  };
  go = (page, p) => {
    if (!this.state.me && this.MINE.includes(page)) return this.gate(() => this.go(page, p));
    this.setState({ page, p: p || null, moved: true, toast: '', gate: null });
    if (this.props.onPage) this.props.onPage(page, p || null);
    this.top();
  };
  top = () => {
    setTimeout(() => {
      let el = topEl();
      while (el) {
        el.scrollTop = 0;
        el = el.parentElement;
      }
      if (typeof scrollTo === 'function') scrollTo(0, 0);
    }, 0);
  };
  flip = (key, n) =>
    this.gate(() => {
      const on = !!this.state.fol[key];
      this.setState({ fol: Object.assign({}, this.state.fol, { [key]: !on }) });
      this.tell(on ? 'Unfollowed ' + n : 'Following ' + n + '. We’ll tell you about new nights');
    });
  renderVals() {
    const S = this.state;
    const P = this.props;
    const first = !S.moved;
    const is = (n) => S.page === n;
    const q = S.p || {};
    const me = Object.assign(
      { name: 'Aayush', bio: 'Front left, next to the speaker.' },
      S.me && S.me.fresh ? { bio: '' } : {},
      S.me || {},
    );
    const setup = is('setup') || is('verify');
    const login = !!S.gate || is('login') || setup;
    return {
      root: this.root,
      skip: () => this.skip2 && this.skip2(),
      page: S.page,
      under: login ? 'none' : 'block',
      isLogin: login,
      isProfile: is('profile'),
      isSaved: is('saved'),
      isSettings: is('settings'),
      isHelp: is('help'),
      isApp: is('app'),
      isAbout: is('about'),
      isLegal: is('privacy') || is('terms') || is('refunds'),
      isOops: is('missing') || is('offline') || is('error'),
      me,
      who1: me.name,
      fresh: !!me.fresh,
      saves: S.me ? S.saves : [],
      save: this.save,
      gate: this.gate,
      signIn: this.signIn,
      setMe: this.setMe,
      out: this.out,
      at: first ? P.at : undefined,
      sec: first ? P.sec : q.sec,
      panel: first ? P.panel : undefined,
      ask: q.ask,
      note: q.note,
      thread: first ? P.thread : undefined,
      isHome: is('home'),
      isExplore: is('explore'),
      isSearch: is('search'),
      isHosts: is('hosts'),
      isPlace: is('venue') || is('host') || is('artist'),
      isEvent: is('event'),
      isTickets: is('tickets'),
      isClaim: is('claim'),
      orders: S.me ? S.orders : [],
      add: this.add,
      edit: this.edit,
      drop: this.drop,
      take: this.take,
      open: first ? P.open : (S.p || {}).open,
      view: first ? P.view : undefined,
      flipped: first && P.mode === 'qr',
      about: first ? P.about : 'offer',
      who: first ? P.who : S.p,
      tab: first ? P.tab : undefined,
      q: first ? P.q : '',
      mode:
        (first && P.mode) || (S.gate ? undefined : { setup: 'su-name', verify: 'verify' }[S.page]),
      init: first ? null : S.p,
      e: first ? P : S.p || {},
      go: this.go,
      tell: this.tell,
      fol: S.me ? S.fol : {},
      flip: this.flip,
      toastOn: !!S.toast,
      toastT: S.toast,
    };
  }

  render() {
    const {
      about,
      add,
      ask,
      at,
      drop,
      e,
      edit,
      flip,
      flipped,
      fol,
      fresh,
      gate,
      go,
      init,
      isAbout,
      isApp,
      isClaim,
      isEvent,
      isExplore,
      isHelp,
      isHome,
      isHosts,
      isLegal,
      isLogin,
      isOops,
      isPlace,
      isProfile,
      isSaved,
      isSearch,
      isSettings,
      isTickets,
      me,
      mode,
      note,
      open,
      orders,
      out,
      page,
      panel,
      q,
      root,
      save,
      saves,
      sec,
      setMe,
      signIn,
      skip,
      tab,
      take,
      tell,
      thread,
      toastOn,
      toastT,
      under,
      view,
      who,
      who1,
    } = { ...this.props, ...this.renderVals() };
    return (
      <div>
        <div
          data-top
          ref={root}
          style={{
            position: 'relative',
            background: '#000',
            color: '#fff',
            fontFamily: '-apple-system,BlinkMacSystemFont,system-ui,sans-serif',
          }}
        >
          <button type="button" className="skip" onClick={skip}>
            Skip to content
          </button>
          <div style={{ display: under }}>
            {isHome ? <Home go={go} tell={tell} /> : null}
            {isExplore ? <Explore mode={mode} go={go} tell={tell} /> : null}
            {isSearch ? <Search q={q} init={init} go={go} tell={tell} /> : null}
            {isHosts ? <Hosts tab={tab} fol={fol} flip={flip} go={go} tell={tell} /> : null}
            {isPlace ? (
              <Place kind={page} who={who} fol={fol} flip={flip} go={go} tell={tell} />
            ) : null}
            {isEvent ? (
              <Event
                ev={e.ev}
                status={e.status}
                key={e.start || 'event'}
                start={e.start}
                noPoster={e.noPoster}
                separateHost={e.separateHost}
                showArtists={e.showArtists}
                orders={orders}
                add={add}
                drop={drop}
                saves={saves}
                save={save}
                gate={gate}
                who={who1}
                go={go}
              />
            ) : null}
            {isTickets ? (
              <Tickets
                orders={orders}
                edit={edit}
                drop={drop}
                open={open}
                tab={tab}
                mode={view}
                flip={flipped}
                go={go}
                tell={tell}
              />
            ) : null}
            {isClaim ? <Claim who={who1} about={about} take={take} go={go} tell={tell} /> : null}
            {isProfile ? (
              <Profile me={me} orders={orders} saves={saves} fol={fol} go={go} tell={tell} />
            ) : null}
            {isSaved ? <Saved saves={saves} save={save} go={go} tell={tell} /> : null}
            {isSettings ? (
              <Settings
                sec={sec}
                panel={panel}
                me={me}
                setMe={setMe}
                out={out}
                go={go}
                tell={tell}
              />
            ) : null}
            {isHelp ? (
              <Help
                ask={ask}
                note={note}
                thread={thread}
                orders={orders}
                fresh={fresh}
                go={go}
                tell={tell}
              />
            ) : null}
            {isApp ? <AppPage at={at} go={go} tell={tell} /> : null}
            {isAbout ? <About go={go} tell={tell} /> : null}
            {isLegal ? <Legal doc={page} go={go} tell={tell} /> : null}
            {isOops ? <Oops kind={page} go={go} tell={tell} /> : null}
          </div>
          {isLogin ? <Login key={page} mode={mode} done={signIn} go={go} tell={tell} /> : null}
          {toastOn ? (
            <div
              role="status"
              style={{
                position: 'fixed',
                left: '16px',
                right: '16px',
                top: '88px',
                zIndex: '90',
                pointerEvents: 'none',
                display: 'flex',
                justifyContent: 'center',
              }}
            >
              <div
                style={{
                  minHeight: '52px',
                  boxSizing: 'border-box',
                  display: 'flex',
                  alignItems: 'center',
                  padding: '10px 22px',
                  borderRadius: '26px',
                  background: 'rgba(28,28,28,.96)',
                  boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.12),0 12px 30px rgba(0,0,0,.5)',
                  fontSize: '16px',
                  fontWeight: '500',
                  animation: 'sitetoast .25s ease-out',
                }}
              >
                {toastT}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    );
  }
}
