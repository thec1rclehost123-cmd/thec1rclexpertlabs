import React from 'react';
import Base from '../ui/Base.jsx';
import { ui } from '../ui/styles.js';
import { Icon } from '../ui/Icon.jsx';
import PhoneTabs from '../components/PhoneTabs.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import '../styles/Settings.css';

// Settings
export default class Settings extends Base {
  state = (() => {
    const m = this.me0();
    return {
      sec: this.props.sec || 'profile',
      name: m.name,
      bio: m.bio,
      insta: m.insta,
      sc: m.scenes,
      noPhoto: !!m.noPhoto,
      who: 'Friends',
      phone: true,
      ig: true,
      v: { tickets: 'es', guest: 's', wait: 's', hosts: 'e', offers: '' },
      pan: this.props.panel || '',
      a: '',
      b: '',
      code: '',
      msg: '',
      tel: 'Ends in 210',
      mail: m.email,
      goo: true,
    };
  })();
  me0() {
    return Object.assign(
      {
        name: 'Aayush',
        bio: 'Front left, next to the speaker.',
        insta: 'aayush.out',
        scenes: ['Techno', 'Afrobeats'],
        email: 'aayush@example.com',
      },
      this.props.me && this.props.me.fresh ? { bio: '', insta: '', scenes: [] } : {},
      this.props.me || {},
    );
  }
  componentDidMount() {
    this.k = (e) => {
      if (e.key === 'Escape' && this.state.pan) this.open('');
    };
    document.addEventListener('keydown', this.k);
  }
  componentWillUnmount() {
    document.removeEventListener('keydown', this.k);
  }
  say = (t) => this.props.tell && this.props.tell(t);
  open = (pan) => this.setState({ pan, a: '', b: '', code: '', msg: '' });
  submit = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const S = this.state;
    const k = S.pan;
    const no = (msg) => this.setState({ msg });
    if (k === 'phone')
      return S.a.replace(/\D/g, '').length === 10
        ? this.setState({ pan: 'phone2', msg: '' })
        : no('Enter a 10-digit number.');
    if (k === 'email')
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(S.a.trim())
        ? this.setState({ pan: 'email2', msg: '' })
        : no('Enter an email like name@example.com.');
    if (k === 'pw') {
      if (!S.a) return no('Enter your current password.');
      if (S.b.length < 8) return no('Your new password needs at least 8 characters.');
      this.open('');
      return this.say('Password changed');
    }
    if (/2$/.test(k) && S.code.length !== 6) return no('Enter all 6 digits.');
    if (k === 'phone2') {
      this.setState({ tel: 'Ends in ' + S.a.replace(/\D/g, '').slice(-3) });
      this.open('');
      return this.say('Phone number changed');
    }
    if (k === 'email2') {
      this.setState({ mail: S.a.trim() });
      if (this.props.setMe) this.props.setMe({ email: S.a.trim() });
      this.open('');
      return this.say('Email changed');
    }
    if (k === 'goo') {
      this.setState({ goo: false });
      this.open('');
      return this.say('Google disconnected');
    }
    if (k === 'del') return this.setState({ pan: 'del2', msg: '' });
    this.open('');
    if (this.props.out)
      this.props.out(
        k === 'del2'
          ? 'Your account is deleted. Thanks for the nights'
          : 'You’re logged out. See you out there',
      );
  };
  renderVals() {
    const S = this.state;
    const p = this.props;
    const m = this.me0();
    const go = p.go || (() => {});
    const is = (x) => S.sec === x;
    const set = (k, f) => (e) =>
      this.setState({ [k]: f ? f(e.target.value) : e.target.value, msg: '' });
    const dirty =
      !!S.name.trim() &&
      (S.name !== m.name ||
        S.bio !== m.bio ||
        S.insta !== m.insta ||
        S.noPhoto !== !!m.noPhoto ||
        S.sc.join() !== m.scenes.join());
    const code = {
      id: 'st-c',
      n: '6-digit code',
      type: 'text',
      im: 'numeric',
      ac: 'one-time-code',
      v: S.code,
      set: set('code', (x) => x.replace(/\D/g, '').slice(0, 6)),
    };
    const F = (id, k, n, type, im, ac) => ({ id, n, type, im, ac, v: S[k], set: set(k) });
    const PN = {
      phone: [
        'Change phone number',
        'We’ll text a code to the new number.',
        [F('st-t', 'a', 'New number, +91', 'tel', 'tel', 'tel-national')],
        'Send code',
        'Cancel',
      ],
      phone2: [
        'Enter the code',
        'We sent it to +91 ' + S.a + '.',
        [code],
        'Change number',
        'Cancel',
      ],
      email: [
        'Change email',
        'We’ll send a code to the new address.',
        [F('st-e', 'a', 'New email', 'email', 'email', 'email')],
        'Send code',
        'Cancel',
      ],
      email2: ['Enter the code', 'We sent it to ' + S.a + '.', [code], 'Change email', 'Cancel'],
      pw: [
        'Change password',
        'This logs you out everywhere else.',
        [
          F('st-p', 'a', 'Current password', 'password', 'text', 'current-password'),
          F('st-q', 'b', 'New password', 'password', 'text', 'new-password'),
        ],
        'Change password',
        'Cancel',
      ],
      goo: [
        'Disconnect Google?',
        'You’ll log in with your email and password from now on. Your tickets stay where they are.',
        [],
        'Disconnect',
        'Keep it',
      ],
      out: [
        'Log out?',
        'Your tickets stay in your account. Log back in to see them.',
        [],
        'Log out',
        'Stay logged in',
      ],
      del: [
        'Delete your account?',
        'Your passes and guestlist requests stop working, and your saved events, friends and past nights go with them. This can’t be undone.',
        [],
        'Continue',
        'Keep my account',
      ],
      del2: [
        'Check it’s you',
        'Enter the code we sent to ' + S.mail + '.',
        [code],
        'Delete my account',
        'Keep my account',
      ],
    }[S.pan];
    const sw = (k, n, d) => ({
      n,
      d,
      on: S[k],
      bg: S[k] ? '#FF6B3F' : '#5A5A5A',
      x: S[k] ? '22px' : '0px',
      go: () => this.setState({ [k]: !S[k] }),
    });
    const see = (n, on, a, b) => ({
      n,
      on,
      a,
      b,
      c: on ? '#FF6B3F' : '#C8C8C8',
      t: on ? 'You’re there' : 'You’re hidden',
    });
    return {
      go: p.go,
      tell: p.tell,
      back: () => go('profile'),
      help: () => go('help', { ask: 'Your account' }),
      nav: [
        ['profile', 'Profile'],
        ['privacy', 'Privacy'],
        ['notifications', 'Notifications'],
        ['account', 'Account and security'],
      ].map((n) => ({
        n: n[1],
        cur: is(n[0]) ? 'page' : 'false',
        go: () => this.setState({ sec: n[0] }),
      })),
      isProfile: is('profile'),
      isPrivacy: is('privacy'),
      isNotifs: is('notifications'),
      isAccount: is('account'),
      photo: !m.fresh && !S.noPhoto,
      initial: m.fresh || S.noPhoto ? (S.name || 'A').slice(0, 1).toUpperCase() : '',
      noPhoto: () => this.setState({ noPhoto: true }),
      picked: () => this.say('Photo uploads work once this is built'),
      name: S.name,
      insta: S.insta,
      bio: S.bio,
      left: 80 - S.bio.length + ' left',
      setName: set('name'),
      setInsta: set('insta', (x) => x.replace(/[^\w.]/g, '').slice(0, 30)),
      setBio: set('bio', (x) => x.slice(0, 80)),
      dob: m.dob
        ? new Date(m.dob).toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })
        : '12 March 2004',
      scenes: ['Bollywood', 'Techno', 'Hip-hop', 'Afrobeats', 'Live'].map((n) => {
        const on = S.sc.includes(n);
        return {
          n,
          on,
          bg: on ? '#fff' : 'rgba(255,255,255,.12)',
          c: on ? '#000' : '#fff',
          go: () => this.setState({ sc: on ? S.sc.filter((x) => x !== n) : S.sc.concat(n) }),
        };
      }),
      clean: !dirty,
      sb: dirty ? '#FF6B3F' : '#2A2A2A',
      sc: dirty ? '#fff' : '#B8B8B8',
      ss: dirty ? '0 6px 20px rgba(255,90,40,.36)' : 'none',
      save: (e) => {
        if (e && e.preventDefault) e.preventDefault();
        if (!dirty) return;
        if (p.setMe)
          p.setMe({
            name: S.name.trim(),
            bio: S.bio,
            insta: S.insta,
            scenes: S.sc,
            noPhoto: S.noPhoto,
          });
        this.say('Profile saved');
      },
      who: ['Friends', 'Everyone', 'No one'].map((n) => {
        const on = S.who === n;
        return {
          n,
          on,
          bg: on ? '#fff' : 'transparent',
          c: on ? '#000' : '#fff',
          go: () => this.setState({ who: n }),
        };
      }),
      seen: [
        see(
          'Your friends see',
          S.who !== 'No one',
          '/design-assets/img/kabir.webp',
          '/design-assets/img/tara.webp',
        ),
        see(
          'Everyone else sees',
          S.who === 'Everyone',
          '/design-assets/img/riya.webp',
          '/design-assets/img/isha.webp',
        ),
      ],
      pSw: [
        sw('phone', 'Find me by phone number', 'People who have your number saved can find you.'),
        sw(
          'ig',
          'Instagram on my profile',
          'Hosts still get it when you ask for a guestlist spot.',
        ),
      ],
      notifs: [
        ['tickets', 'Tickets', 'Your passes, door times and any changes'],
        ['guest', 'Guestlist', 'When a host says yes or no'],
        ['wait', 'Waitlist', 'When a ticket frees up for you'],
        ['hosts', 'Hosts you follow', 'When they announce a night'],
        ['offers', 'Offers', 'Discounts and promo codes'],
      ].map(([k, n, d]) => ({
        n,
        d,
        ch: [
          ['e', 'email'],
          ['s', 'SMS'],
        ].map(([c, t]) => {
          const on = S.v[k].includes(c);
          const lock = k === 'tickets' && c === 'e';
          return {
            on,
            lock,
            l: n + ' by ' + t + (lock ? ', always on' : ''),
            tc: lock ? '#000' : '#fff',
            bg: lock ? '#D9D9D9' : on ? '#FF6B3F' : 'transparent',
            b: lock ? '#D9D9D9' : on ? '#FF6B3F' : '#8A8A8A',
            go: () => {
              if (!lock)
                this.setState({
                  v: Object.assign({}, S.v, { [k]: on ? S.v[k].replace(c, '') : S.v[k] + c }),
                });
            },
          };
        }),
      })),
      rows: [
        ['Phone', S.tel, 'Change', () => this.open('phone')],
        ['Email', S.mail, 'Change', () => this.open('email')],
        ['Password', 'Changing it logs you out everywhere else', 'Change', () => this.open('pw')],
        [
          'Google',
          S.goo ? 'Connected. You can log in with one tap' : 'Not connected',
          S.goo ? 'Disconnect' : 'Connect',
          () => (S.goo ? this.open('goo') : this.setState({ goo: true })),
        ],
        ['Orders and invoices', 'Every ticket you’ve bought', 'Open', () => go('tickets')],
      ].map((r) => ({ n: r[0], v: r[1], a: r[2], go: r[3] })),
      askOut: () => this.open('out'),
      askDel: () => this.open('del'),
      shut: () => this.open(''),
      panGo: this.submit,
      msg: S.msg,
      pan: PN
        ? {
            t: PN[0],
            p: PN[1],
            f: PN[2],
            y: PN[3],
            no: PN[4],
            bg: /^del/.test(S.pan) ? '#FF6B3F' : '#FF6B3F',
          }
        : null,
    };
  }

  render() {
    const {
      askDel,
      askOut,
      back,
      bio,
      clean,
      dob,
      go,
      help,
      initial,
      insta,
      isAccount,
      isNotifs,
      isPrivacy,
      isProfile,
      left,
      msg,
      name,
      nav,
      noPhoto,
      notifs,
      pSw,
      pan,
      panGo,
      photo,
      picked,
      rows,
      save,
      sb,
      sc,
      scenes,
      seen,
      setBio,
      setInsta,
      setName,
      shut,
      ss,
      tell,
      who,
    } = { ...this.props, ...this.renderVals() };
    return (
      <div>
        <div
          style={{
            container: 'ev / inline-size',
            position: 'relative',
            background: '#000',
            color: '#fff',
            fontFamily: '-apple-system,BlinkMacSystemFont,system-ui,sans-serif',
            WebkitFontSmoothing: 'antialiased',
          }}
        >
          <div style={{ position: 'sticky', top: '0', zIndex: '30', pointerEvents: 'none' }}>
            <SiteHeader active="profile" go={go} tell={tell} />
          </div>
          <main className="wrap" style={{ minHeight: '760px' }}>
            <div className="st">
              <div className="st-l">
                <button
                  type="button"
                  onClick={back}
                  style={{
                    ...ui.bare,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    minHeight: '44px',
                    fontSize: '16px',
                    fontWeight: '600',
                    color: '#E0E0E0',
                  }}
                >
                  <Icon name="back" />
                  Profile
                </button>
                <h1
                  style={{
                    margin: '10px 0 0',
                    fontSize: 'clamp(40px,4.4cqw,62px)',
                    lineHeight: '.92',
                    ...ui.live,
                  }}
                >
                  Settings
                </h1>
                <nav className="st-nav" aria-label="Settings">
                  {nav.map((n, i) => (
                    <button key={i} type="button" onClick={n.go} aria-current={n.cur}>
                      {n.n}
                    </button>
                  ))}
                </nav>
              </div>
              <div style={{ minWidth: '0' }}>
                {isProfile ? (
                  <form onSubmit={save} noValidate>
                    <h2 className="st-h">Profile</h2>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '20px',
                        margin: '26px 0 30px',
                      }}
                    >
                      {photo ? (
                        <img
                          src="/design-assets/img/me.webp"
                          alt="Your photo"
                          style={{
                            width: '104px',
                            height: '104px',
                            boxSizing: 'border-box',
                            borderRadius: '50%',
                            objectFit: 'cover',
                            border: '3px solid #FF6B3F',
                            flexShrink: '0',
                          }}
                        />
                      ) : null}
                      {initial ? (
                        <div
                          aria-hidden="true"
                          style={{
                            width: '104px',
                            height: '104px',
                            borderRadius: '50%',
                            background: '#FF6B3F',
                            color: '#fff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '42px',
                            fontWeight: '700',
                            flexShrink: '0',
                          }}
                        >
                          {initial}
                        </div>
                      ) : null}
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        <label
                          htmlFor="st-photo"
                          style={{
                            ...ui.pill,
                            height: '44px',
                            padding: '0 18px',
                            borderRadius: '22px',
                            background: 'rgba(255,255,255,.14)',
                            color: '#fff',
                          }}
                        >
                          Change photo
                        </label>
                        <input
                          id="st-photo"
                          type="file"
                          accept="image/*"
                          onChange={picked}
                          style={ui.sr}
                        />
                        {photo ? (
                          <button
                            type="button"
                            onClick={noPhoto}
                            style={{
                              ...ui.bare,
                              minHeight: '44px',
                              padding: '0 10px',
                              fontSize: '16px',
                              fontWeight: '600',
                            }}
                          >
                            Remove
                          </button>
                        ) : null}
                      </div>
                    </div>
                    <div className="st-two">
                      <div>
                        <label htmlFor="st-name" className="st-k" style={{ fontSize: '16px' }}>
                          Name
                        </label>
                        <input
                          className="st-i"
                          id="st-name"
                          type="text"
                          autoComplete="name"
                          value={name ?? ''}
                          onChange={setName}
                        />
                      </div>
                      <div>
                        <label htmlFor="st-ig" className="st-k" style={{ fontSize: '16px' }}>
                          Instagram
                        </label>
                        <input
                          className="st-i"
                          id="st-ig"
                          type="text"
                          autoComplete="off"
                          value={insta ?? ''}
                          onChange={setInsta}
                          placeholder="yourname"
                        />
                      </div>
                    </div>
                    <div style={{ marginTop: '22px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <label htmlFor="st-bio" className="st-k" style={{ fontSize: '16px' }}>
                          Bio
                        </label>
                        <span style={{ fontSize: '14px', color: '#BEBEBE' }}>{left}</span>
                      </div>
                      <input
                        className="st-i"
                        id="st-bio"
                        type="text"
                        autoComplete="off"
                        value={bio ?? ''}
                        onChange={setBio}
                      />
                    </div>
                    <div style={{ marginTop: '22px' }}>
                      <div className="st-k" style={{ fontSize: '16px' }}>
                        Date of birth
                      </div>
                      <div style={{ fontSize: '17px', marginTop: '10px' }}>{dob}</div>
                      <p className="st-d" style={{ margin: '4px 0 0' }}>
                        Used for age limits, so it can’t be changed here.{' '}
                        <button
                          type="button"
                          onClick={help}
                          style={{
                            ...ui.bare,
                            fontSize: '15px',
                            textDecoration: 'underline',
                            textUnderlineOffset: '3px',
                            minHeight: '28px',
                          }}
                        >
                          Ask us if it’s wrong
                        </button>
                      </p>
                    </div>
                    <h3 className="st-g" style={{ marginTop: '36px' }}>
                      Your scenes
                    </h3>
                    <div
                      role="group"
                      aria-label="Your scenes"
                      style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}
                    >
                      {scenes.map((s, i) => (
                        <button
                          key={i}
                          type="button"
                          aria-pressed={s.on}
                          onClick={s.go}
                          style={{
                            ...ui.pill,
                            height: '46px',
                            padding: '0 20px',
                            borderRadius: '23px',
                            background: s.bg,
                            color: s.c,
                          }}
                        >
                          {s.n}
                        </button>
                      ))}
                    </div>
                    <button
                      type="submit"
                      aria-disabled={clean}
                      style={{
                        ...ui.cta,
                        justifyContent: 'center',
                        maxWidth: '300px',
                        marginTop: '38px',
                        fontSize: '18px',
                        fontWeight: '600',
                        background: sb,
                        color: sc,
                        boxShadow: ss,
                      }}
                    >
                      Save changes
                    </button>
                  </form>
                ) : null}
                {isPrivacy ? (
                  <div>
                    <h2 className="st-h">Privacy</h2>
                    <h3 className="st-g" style={{ margin: '30px 0 4px' }}>
                      Who sees you on an event
                    </h3>
                    <p className="st-d" style={{ margin: '0 0 18px', fontSize: '16px' }}>
                      Your photo shows under Who’s going when you book.
                    </p>
                    <div
                      role="group"
                      aria-label="Who sees you on an event"
                      style={{
                        display: 'flex',
                        padding: '4px',
                        borderRadius: '30px',
                        background: 'rgba(255,255,255,.1)',
                        boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.14)',
                      }}
                    >
                      {who.map((k, i) => (
                        <button
                          key={i}
                          type="button"
                          aria-pressed={k.on}
                          onClick={k.go}
                          style={{
                            ...ui.pill,
                            flex: '1 1 0',
                            minWidth: '0',
                            padding: '0 8px',
                            height: '52px',
                            borderRadius: '26px',
                            justifyContent: 'center',
                            background: k.bg,
                            color: k.c,
                          }}
                        >
                          {k.n}
                        </button>
                      ))}
                    </div>
                    <div className="st-see">
                      {seen.map((s, i) => (
                        <div
                          key={i}
                          style={{
                            borderRadius: '22px',
                            background: '#151515',
                            padding: '18px 18px 16px',
                          }}
                        >
                          <div style={{ fontSize: '15px', color: '#C8C8C8' }}>{s.n}</div>
                          <div
                            aria-hidden="true"
                            style={{ display: 'flex', margin: '14px 0 12px' }}
                          >
                            {s.on ? (
                              <img
                                src="/design-assets/img/me.webp"
                                alt=""
                                style={{
                                  width: '46px',
                                  height: '46px',
                                  boxSizing: 'border-box',
                                  borderRadius: '50%',
                                  objectFit: 'cover',
                                  border: '2px solid #FF6B3F',
                                  marginRight: '-10px',
                                  position: 'relative',
                                  zIndex: '2',
                                }}
                              />
                            ) : null}
                            <img
                              src={s.a}
                              alt=""
                              style={{
                                width: '46px',
                                height: '46px',
                                borderRadius: '50%',
                                objectFit: 'cover',
                                boxShadow: '0 0 0 2px #151515',
                                marginRight: '-10px',
                                position: 'relative',
                                zIndex: '1',
                              }}
                            />
                            <img
                              src={s.b}
                              alt=""
                              style={{
                                width: '46px',
                                height: '46px',
                                borderRadius: '50%',
                                objectFit: 'cover',
                                boxShadow: '0 0 0 2px #151515',
                              }}
                            />
                          </div>
                          <div style={{ fontSize: '16px', fontWeight: '600', color: s.c }}>
                            {s.t}
                          </div>
                        </div>
                      ))}
                    </div>
                    <p className="st-d" style={{ margin: '14px 0 36px' }}>
                      Hosts always see the names on their tickets and guestlists.
                    </p>
                    {pSw.map((r, i) => (
                      <div key={i} className="st-r">
                        <div style={{ flex: '1', minWidth: '0' }}>
                          <div className="st-k">{r.n}</div>
                          <div className="st-d">{r.d}</div>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={r.on}
                          aria-label={r.n}
                          onClick={r.go}
                          style={{
                            border: '0',
                            padding: '0',
                            cursor: 'pointer',
                            background: 'none',
                            width: '60px',
                            height: '44px',
                            flexShrink: '0',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <span
                            style={{
                              position: 'relative',
                              display: 'block',
                              width: '56px',
                              height: '34px',
                              borderRadius: '17px',
                              background: r.bg,
                              transition: 'background .18s',
                            }}
                          >
                            <span
                              style={{
                                position: 'absolute',
                                left: '4px',
                                top: '4px',
                                width: '26px',
                                height: '26px',
                                borderRadius: '50%',
                                background: '#fff',
                                transform: `translateX(${r.x})`,
                                transition: 'transform .18s ease-out',
                              }}
                            />
                          </span>
                        </button>
                      </div>
                    ))}
                    <h3 className="st-g">Blocked people</h3>
                    <p
                      style={{ margin: '0', fontSize: '17px', lineHeight: '1.5', color: '#C8C8C8' }}
                    >
                      You haven’t blocked anyone.
                    </p>
                  </div>
                ) : null}
                {isNotifs ? (
                  <div>
                    <h2 className="st-h">Notifications</h2>
                    <div
                      aria-hidden="true"
                      style={{
                        display: 'flex',
                        justifyContent: 'flex-end',
                        margin: '24px 0 10px',
                        fontSize: '15px',
                        fontWeight: '600',
                        color: '#C8C8C8',
                      }}
                    >
                      <span style={{ width: '62px', textAlign: 'center' }}>Email</span>
                      <span style={{ width: '62px', textAlign: 'center' }}>SMS</span>
                    </div>
                    {notifs.map((r, i) => (
                      <div key={i} className="st-r" style={{ gap: '0' }}>
                        <div style={{ flex: '1', minWidth: '0', paddingRight: '14px' }}>
                          <div className="st-k">{r.n}</div>
                          <div className="st-d">{r.d}</div>
                        </div>
                        {r.ch.map((c, i) => (
                          <button
                            key={i}
                            type="button"
                            role="checkbox"
                            aria-checked={c.on}
                            aria-disabled={c.lock}
                            aria-label={c.l}
                            onClick={c.go}
                            style={{
                              border: '0',
                              background: 'none',
                              padding: '0',
                              cursor: 'pointer',
                              width: '62px',
                              height: '48px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: '0',
                            }}
                          >
                            <span
                              style={{
                                width: '32px',
                                height: '32px',
                                boxSizing: 'border-box',
                                borderRadius: '50%',
                                border: `2px solid ${c.b}`,
                                background: c.bg,
                                color: c.tc,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              {c.on ? <Icon name="tick" /> : null}
                            </span>
                          </button>
                        ))}
                      </div>
                    ))}
                    <p
                      className="st-d"
                      style={{
                        margin: '20px 0 0',
                        borderTop: '1px solid rgba(255,255,255,.18)',
                        paddingTop: '20px',
                      }}
                    >
                      Ticket emails stay on, so you always have your passes. Phone alerts are set in
                      the app.
                    </p>
                  </div>
                ) : null}
                {isAccount ? (
                  <div>
                    <h2 className="st-h" style={{ marginBottom: '22px' }}>
                      Account and security
                    </h2>
                    {rows.map((r, i) => (
                      <button
                        key={i}
                        type="button"
                        className="st-r"
                        onClick={r.go}
                        style={{
                          width: '100%',
                          borderLeft: '0',
                          borderRight: '0',
                          borderBottom: '0',
                          background: 'none',
                          color: '#fff',
                          fontFamily: 'inherit',
                          textAlign: 'left',
                          cursor: 'pointer',
                        }}
                      >
                        <span style={{ flex: '1', minWidth: '0' }}>
                          <span className="st-k" style={{ display: 'block' }}>
                            {r.n}
                          </span>
                          <span
                            className="st-d"
                            style={{ display: 'block', overflowWrap: 'anywhere' }}
                          >
                            {r.v}
                          </span>
                        </span>
                        <span
                          style={{
                            fontSize: '16px',
                            fontWeight: '600',
                            color: '#FF6B3F',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {r.a}
                        </span>
                      </button>
                    ))}
                    <div
                      style={{
                        borderTop: '1px solid rgba(255,255,255,.18)',
                        paddingTop: '32px',
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        gap: '10px 28px',
                      }}
                    >
                      <button
                        type="button"
                        onClick={askOut}
                        style={{
                          ...ui.pill,
                          height: '56px',
                          borderRadius: '28px',
                          padding: '0 30px',
                          background: '#fff',
                          color: '#000',
                          fontSize: '17px',
                        }}
                      >
                        Log out
                      </button>
                      <button
                        type="button"
                        onClick={askDel}
                        style={{
                          ...ui.bare,
                          minHeight: '48px',
                          fontSize: '16px',
                          fontWeight: '600',
                          color: '#FF6B3F',
                        }}
                      >
                        Delete account
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </main>
          <div style={{ marginTop: '88px' }}>
            <SiteFooter go={go} tell={tell} />
          </div>
          <div className="m tabs">
            <PhoneTabs active="profile" go={go} tell={tell} />
          </div>
          {pan ? (
            <div
              style={{ position: 'fixed', inset: '0', zIndex: '80', containerType: 'inline-size' }}
            >
              <button type="button" aria-label="Close" onClick={shut} style={ui.shade} />
              <form
                className="pn"
                role="dialog"
                aria-modal="true"
                aria-label={pan.t}
                onSubmit={panGo}
                noValidate
                style={{ ...ui.pn, background: '#141414', padding: '28px 26px 26px' }}
              >
                <h2
                  style={{
                    margin: '0',
                    fontSize: '27px',
                    lineHeight: '1.15',
                    fontWeight: '600',
                    letterSpacing: '-.022em',
                  }}
                >
                  {pan.t}
                </h2>
                <p
                  style={{
                    margin: '10px 0 0',
                    fontSize: '17px',
                    lineHeight: '1.5',
                    color: '#D0D0D0',
                    textWrap: 'pretty',
                  }}
                >
                  {pan.p}
                </p>
                {pan.f.map((f, i) => (
                  <div key={i} style={{ marginTop: '20px' }}>
                    <label htmlFor={f.id} style={{ fontSize: '15px', fontWeight: '600' }}>
                      {f.n}
                    </label>
                    <input
                      className="st-i"
                      id={f.id}
                      type={f.type}
                      inputMode={f.im}
                      autoComplete={f.ac}
                      value={f.v ?? ''}
                      onChange={f.set}
                      style={{ background: '#262626' }}
                    />
                  </div>
                ))}
                <p role="alert" style={{ margin: '12px 0 0', fontSize: '15px', color: '#FF6B3F' }}>
                  {msg}
                </p>
                <button
                  type="submit"
                  style={{
                    ...ui.cta,
                    justifyContent: 'center',
                    marginTop: '14px',
                    fontSize: '18px',
                    fontWeight: '600',
                    background: pan.bg,
                  }}
                >
                  {pan.y}
                </button>
                <button
                  type="button"
                  onClick={shut}
                  style={{
                    ...ui.pill,
                    width: '100%',
                    height: '56px',
                    borderRadius: '28px',
                    justifyContent: 'center',
                    marginTop: '8px',
                    background: 'transparent',
                    color: '#fff',
                    fontSize: '17px',
                  }}
                >
                  {pan.no}
                </button>
              </form>
            </div>
          ) : null}
        </div>
      </div>
    );
  }
}
