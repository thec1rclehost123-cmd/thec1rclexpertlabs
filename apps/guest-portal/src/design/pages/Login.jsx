import React from 'react';
import Base from '../ui/Base.jsx';
import { ui } from '../ui/styles.js';
import { Icon } from '../ui/Icon.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import '../styles/Login.css';

// Log in and sign up
export default class Login extends Base {
  state = {
    m: this.props.mode || 'email',
    email: ['password', 'signup', 'code', 'sent', 'verify', 'verify-code'].includes(this.props.mode)
      ? 'aayush@example.com'
      : '',
    name: '',
    dob: '',
    pw: '',
    pw2: '',
    code: '',
    tel: this.props.mode === 'su-code' ? '98765 43210' : '',
    likes: [],
    see: false,
    msg: '',
  };
  to = (m) => this.setState({ m, msg: '', pw: '', pw2: '', code: '', see: false });
  finish = (me) => {
    if (this.props.done) this.props.done(me);
    else this.to('email');
  };
  submit = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const S = this.state;
    const mail = S.email.trim();
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail);
    const say = (msg) => this.setState({ msg });
    if (S.m === 'email')
      return ok
        ? this.to(/aayush/i.test(mail) ? 'password' : 'signup')
        : say('Enter an email like name@example.com.');
    if (S.m === 'password')
      return S.pw.length >= 8
        ? this.finish({ name: 'Aayush', email: mail })
        : say('That password doesn’t match this account.');
    if (S.m === 'signup')
      return !S.name.trim()
        ? say('Enter the name on your ID.')
        : !S.dob || new Date(S.dob) >= new Date()
          ? say('Enter your date of birth.')
          : S.pw.length < 8
            ? say('Your password needs at least 8 characters.')
            : this.to('code');
    if (S.m === 'code')
      return S.code.length === 6
        ? this.finish({
            name: S.name.trim() || 'Aayush',
            email: mail,
            dob: S.dob,
            fresh: !!S.name.trim(),
          })
        : say('Enter all 6 digits.');
    // First-time setup, for guests who came in with Google or a phone
    if (S.m === 'su-name')
      return S.name.trim().length > 1 ? this.to('su-dob') : say('Enter your name.');
    if (S.m === 'su-dob') {
      const was = new Date();
      was.setFullYear(was.getFullYear() - 18);
      if (!S.dob || new Date(S.dob) >= new Date()) return say('Enter your date of birth.');
      return new Date(S.dob) > was
        ? say('You need to be 18 or older to join.')
        : this.to('su-phone');
    }
    if (S.m === 'su-phone')
      return S.tel.replace(/\D/g, '').length === 10
        ? this.to('su-code')
        : say('Enter a 10-digit phone number.');
    if (S.m === 'su-code')
      return S.code.length === 6 ? this.to('su-likes') : say('Enter all 6 digits.');
    if (S.m === 'su-likes')
      return S.likes.length
        ? this.finish({ name: S.name.trim() || 'Aayush', dob: S.dob, fresh: true })
        : say('Pick at least one.');
    if (S.m === 'verify') return this.to('verify-code');
    if (S.m === 'verify-code')
      return S.code.length === 6
        ? this.finish({ name: 'Aayush', email: mail })
        : say('Enter all 6 digits.');
    if (S.m === 'forgot') return ok ? this.to('sent') : say('Enter the email you signed up with.');
    if (S.m === 'sent') return this.to('email');
    if (S.m === 'reset')
      return S.pw.length < 8
        ? say('Your password needs at least 8 characters.')
        : S.pw !== S.pw2
          ? say('The two passwords don’t match.')
          : this.to('done');
    this.finish({ name: 'Aayush', email: mail || 'aayush@example.com' });
  };
  renderVals() {
    const S = this.state;
    const m = S.m;
    const go = this.props.go || (() => {});
    const tell = (t) => this.props.tell && this.props.tell(t);
    const pt = S.see ? 'text' : 'password';
    const F = (id, n, type, ac, o) =>
      Object.assign(
        {
          id: 'lg-' + id,
          n,
          type,
          v: S[id],
          ac,
          ph: '',
          im: 'text',
          eye: false,
          bad: !!S.msg,
          box:
            'lg-fd' +
            (S.msg ? ' bad' : '') +
            (S[id] ? '' : ' mt') +
            ((
              id === 'pw'
                ? m !== 'signup'
                : id === 'email'
                  ? m !== 'email'
                  : id === 'name' || id === 'code'
            )
              ? ' lg-f1'
              : ''),
          set: (e) =>
            this.setState({
              [id]: id === 'code' ? e.target.value.replace(/\D/g, '').slice(0, 6) : e.target.value,
              msg: '',
            }),
        },
        o || {},
      );
    const email = F('email', 'Email', 'email', 'email', { ph: 'name@example.com', im: 'email' });
    const M = {
      email: ['Join the C1RCLE', '', [email], 'Continue', []],
      password: [
        'Welcome back',
        '',
        [F('pw', 'Password', pt, 'current-password', { eye: true })],
        'Log in',
        [['Forgot your password?', () => this.to('forgot')]],
      ],
      signup: [
        'You’re new here',
        'Set up once, then book in seconds.',
        [
          F('name', 'Full name, as on your ID', 'text', 'name'),
          F('dob', 'Date of birth, for age limits only', 'date', 'bday'),
          F('pw', 'Password, 8+ characters', pt, 'new-password', { eye: true }),
        ],
        'Create account',
        [],
      ],
      code: [
        'Check your email',
        'We sent a 6-digit code to ' + S.email + '.',
        [F('code', 'Code', 'text', 'one-time-code', { im: 'numeric' })],
        'Confirm',
        [
          ['Send a new code', () => tell('New code sent')],
          ['Use another email', () => this.to('email')],
        ],
      ],
      forgot: [
        'Reset password',
        'We’ll email you a link to choose a new one.',
        [email],
        'Send link',
        [['Back to log in', () => this.to('email')]],
      ],
      sent: [
        'Check your email',
        'If ' +
          S.email +
          ' has an account, a reset link is on its way. Look in spam if you can’t see it.',
        [],
        'Back to log in',
        [['Send it again', () => tell('Link sent again')]],
      ],
      reset: [
        'New password',
        'This logs you out everywhere else.',
        [
          F('pw', 'New password, 8+ characters', pt, 'new-password', { eye: true }),
          F('pw2', 'Type it again', pt, 'new-password'),
        ],
        'Save password',
        [],
      ],
      'su-name': [
        'What should we call you?',
        '',
        [F('name', 'Full name, as on your ID', 'text', 'name')],
        'Continue',
        [],
      ],
      'su-dob': [
        'When’s your birthday?',
        'Only you see this. You need to be 18 or older.',
        [F('dob', 'Date of birth', 'date', 'bday')],
        'Continue',
        [['Back', () => this.to('su-name')]],
      ],
      'su-phone': [
        'What’s your number?',
        'We’ll text you a 6-digit code. It’s for updates about your nights.',
        [
          F('tel', 'Phone number, +91', 'tel', 'tel-national', {
            ph: '98765 43210',
            im: 'tel',
            set: (x) => {
              const d = x.target.value.replace(/\D/g, '').slice(-10);
              this.setState({ tel: d.length > 5 ? d.slice(0, 5) + ' ' + d.slice(5) : d, msg: '' });
            },
          }),
        ],
        'Send code',
        [['Back', () => this.to('su-dob')]],
      ],
      'su-code': [
        'Check your texts',
        'We sent a 6-digit code to +91 ' + S.tel + '.',
        [F('code', 'Code', 'text', 'one-time-code', { im: 'numeric' })],
        'Confirm',
        [
          ['Send a new code', () => tell('New code sent')],
          ['Change number', () => this.to('su-phone')],
        ],
      ],
      'su-likes': [
        'What are you into?',
        'Pick at least one.',
        [],
        'Finish',
        [['Back', () => this.to('su-phone')]],
      ],
      verify: [
        'Verify your email',
        'Your tickets and receipts go to ' + S.email + '. We’ll send it a 6-digit code.',
        [],
        'Send code',
        [['Skip for now', () => this.finish({ name: 'Aayush', email: S.email })]],
      ],
      'verify-code': [
        'Check your email',
        'We sent a 6-digit code to ' + S.email + '.',
        [F('code', 'Code', 'text', 'one-time-code', { im: 'numeric' })],
        'Verify email',
        [
          ['Send a new code', () => tell('New code sent')],
          ['Skip for now', () => this.finish({ name: 'Aayush', email: S.email })],
        ],
      ],
      done: ['Password changed', 'You’re logged in on this device.', [], 'Continue', []],
    }[m];
    return {
      go: this.props.go,
      tell: this.props.tell,
      submit: this.submit,
      t: M[0],
      p: M[1],
      fields: M[2],
      step: { 'su-name': 1, 'su-dob': 2, 'su-phone': 3, 'su-code': 3, 'su-likes': 4 }[m] || 0,
      likes:
        m === 'su-likes'
          ? [
              'House',
              'Techno',
              'Hip hop',
              'Bollywood',
              'Punjabi',
              'Afro house',
              'Disco',
              'Live music',
              'Comedy',
            ].map((n) => {
              const on = S.likes.includes(n);
              return {
                n,
                on,
                go: () =>
                  this.setState({
                    msg: '',
                    likes: on ? S.likes.filter((x) => x !== n) : S.likes.concat(n),
                  }),
              };
            })
          : null,
      cta: M[3],
      links: M[4].map((l) => ({ n: l[0], go: l[1] })),
      isEmail: m === 'email',
      who: m === 'password' || m === 'signup',
      mail: S.email,
      toEmail: () => this.to('email'),
      msg: S.msg,
      peek: () => this.setState({ see: !S.see }),
      peekT: S.see ? 'Hide' : 'Show',
      legal: m === 'email' || m === 'signup',
      terms: () => go('terms'),
      privacy: () => go('privacy'),
      google: () => this.finish({ name: 'Aayush', email: 'aayush@example.com' }),
    };
  }

  render() {
    const {
      cta,
      fields,
      step,
      likes,
      go,
      google,
      isEmail,
      legal,
      links,
      mail,
      msg,
      p,
      peek,
      peekT,
      privacy,
      submit,
      t,
      tell,
      terms,
      toEmail,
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
          <div
            className="lg-top"
            style={{
              position: 'absolute',
              left: '0',
              right: '0',
              top: '0',
              zIndex: '30',
              pointerEvents: 'none',
            }}
          >
            <SiteHeader active="" go={go} tell={tell} />
          </div>
          <main className="lg">
            <div className="lg-a">
              <div className="lg-w" aria-hidden="true" style={{ ...ui.live, fontWeight: '900' }}>
                GET IN
                <br />
                THE
                <br />
                C1RCLE
              </div>
              <div className="lg-f" style={{ fontFamily: 'Inter,-apple-system,sans-serif' }}>
                <i />
                <span>DISCOVER LIFE OFFLINE</span>
                <i />
              </div>
            </div>
            <div className="lg-b">
              <form className="lg-x" onSubmit={submit} noValidate>
                {step ? (
                  <div
                    role="img"
                    aria-label={'Step ' + step + ' of 4'}
                    style={{
                      display: 'flex',
                      justifyContent: 'center',
                      gap: '6px',
                      marginBottom: '22px',
                    }}
                  >
                    {[1, 2, 3, 4].map((k) => (
                      <span
                        key={k}
                        style={{
                          width: '36px',
                          height: '5px',
                          borderRadius: '3px',
                          background: k <= step ? '#FF6B3F' : 'rgba(255,255,255,.24)',
                        }}
                      />
                    ))}
                  </div>
                ) : null}
                <h1 className="lg-h" style={ui.live}>
                  {t}
                </h1>
                {p ? (
                  <p
                    className="lg-s"
                    style={{
                      margin: '16px 0 0',
                      textAlign: 'center',
                      fontSize: '18px',
                      lineHeight: '1.45',
                      color: '#EDE6E3',
                      textWrap: 'balance',
                    }}
                  >
                    {p}
                  </p>
                ) : null}
                {isEmail ? (
                  <div>
                    <button
                      type="button"
                      onClick={google}
                      className="lg-gg"
                      style={{
                        ...ui.pill,
                        width: '100%',
                        height: '64px',
                        borderRadius: '32px',
                        justifyContent: 'center',
                        gap: '12px',
                        background: '#fff',
                        color: '#111',
                        fontSize: '18px',
                        marginTop: '32px',
                      }}
                    >
                      <svg
                        aria-hidden="true"
                        width="20"
                        height="20"
                        viewBox="0 0 48 48"
                        style={{ display: 'block' }}
                      >
                        <path
                          fill="#4285F4"
                          d="M45.100 24.500c0-1.600-.1-3.100-.4-4.500H24v8.500h11.800c-.5 2.800-2.100 5.100-4.400 6.700v5.500h7.100c4.200-3.800 6.600-9.500 6.600-16.200z"
                        />
                        <path
                          fill="#34A853"
                          d="M24 46c5.900 0 10.900-2 14.500-5.300l-7.100-5.500c-2 1.300-4.500 2.100-7.400 2.100-5.700 0-10.500-3.900-12.300-9.100H4.300v5.700C7.900 41.100 15.400 46 24 46z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M11.700 28.200c-.4-1.300-.7-2.700-.7-4.200s.3-2.900.7-4.200v-5.700H4.300A22 22 0 0 0 2 24c0 3.600.9 6.900 2.300 9.900z"
                        />
                        <path
                          fill="#EA4335"
                          d="M24 10.700c3.200 0 6.100 1.100 8.400 3.300l6.300-6.300C34.900 4.200 29.900 2 24 2 15.400 2 7.900 6.900 4.300 14.100l7.400 5.700c1.800-5.200 6.600-9.100 12.300-9.100z"
                        />
                      </svg>
                      Continue with Google
                    </button>
                    <p
                      className="lg-or"
                      style={{
                        margin: '18px 0 6px',
                        textAlign: 'center',
                        fontSize: '15px',
                        color: '#D8CCC7',
                      }}
                    >
                      or use your email
                    </p>
                  </div>
                ) : null}
                {who ? (
                  <div
                    className="lg-me"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '4px',
                      marginTop: '14px',
                      fontSize: '18px',
                      color: '#EDE6E3',
                    }}
                  >
                    <span
                      style={{
                        minWidth: '0',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {mail}
                    </span>
                    <button
                      type="button"
                      className="lg-k"
                      onClick={toEmail}
                      style={{ color: '#FF6B3F' }}
                    >
                      Change
                    </button>
                  </div>
                ) : null}
                {fields.map((f, i) => (
                  <div key={i} style={{ animation: 'lgin .25s ease-out' }}>
                    <div className={f.box}>
                      <input
                        className="lg-i"
                        id={f.id}
                        type={f.type}
                        value={f.v ?? ''}
                        onChange={f.set}
                        placeholder={f.ph}
                        autoComplete={f.ac}
                        inputMode={f.im}
                        aria-invalid={f.bad}
                        aria-describedby="lgm"
                      />
                      <label className="lg-l" htmlFor={f.id}>
                        {f.n}
                      </label>
                      {f.eye ? (
                        <button
                          type="button"
                          onClick={peek}
                          className="lg-ey"
                          style={{
                            ...ui.bare,
                            position: 'absolute',
                            right: '12px',
                            top: '12px',
                            height: '48px',
                            padding: '0 16px',
                            fontSize: '16px',
                            fontWeight: '600',
                          }}
                        >
                          {peekT}
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))}
                {likes ? (
                  <div
                    role="group"
                    aria-label="What are you into?"
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'center',
                      gap: '10px',
                      margin: '26px 0 22px',
                      animation: 'lgin .25s ease-out',
                    }}
                  >
                    {likes.map((l) => (
                      <button
                        key={l.n}
                        type="button"
                        aria-pressed={l.on}
                        onClick={l.go}
                        style={{
                          ...ui.pill,
                          background: l.on ? '#fff' : 'rgba(255,255,255,.12)',
                          color: l.on ? '#000' : '#fff',
                        }}
                      >
                        {l.on ? <Icon name="tick" /> : null}
                        {l.n}
                      </button>
                    ))}
                  </div>
                ) : null}
                <p
                  id="lgm"
                  className="lg-m"
                  role="alert"
                  style={{
                    margin: '10px 0 0',
                    textAlign: 'center',
                    fontSize: '16px',
                    lineHeight: '1.4',
                    color: '#FF6B3F',
                  }}
                >
                  {msg}
                </p>
                <button
                  type="submit"
                  className="lg-go"
                  style={{
                    ...ui.cta,
                    justifyContent: 'center',
                    fontSize: '19px',
                    fontWeight: '600',
                    marginTop: '14px',
                  }}
                >
                  {cta}
                </button>
                <div
                  className="lg-ls"
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'center',
                    gap: '0 16px',
                    marginTop: '12px',
                  }}
                >
                  {links.map((l, i) => (
                    <button key={i} type="button" className="lg-k" onClick={l.go}>
                      {l.n}
                    </button>
                  ))}
                </div>
                {legal ? (
                  <p
                    className="lg-tm"
                    style={{
                      margin: '12px 0 0',
                      textAlign: 'center',
                      fontSize: '15px',
                      lineHeight: '1.5',
                      color: '#D8CCC7',
                    }}
                  >
                    By continuing you agree to our <br className="lg-br" />
                    <button
                      type="button"
                      onClick={terms}
                      className="lg-t"
                      style={{ fontSize: '15px', minHeight: '28px' }}
                    >
                      Terms
                    </button>{' '}
                    and{' '}
                    <button
                      type="button"
                      onClick={privacy}
                      className="lg-t"
                      style={{ fontSize: '15px', minHeight: '28px' }}
                    >
                      Privacy policy
                    </button>
                    .
                  </p>
                ) : null}
              </form>
            </div>
          </main>
        </div>
      </div>
    );
  }
}
