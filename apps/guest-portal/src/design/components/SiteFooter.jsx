import React from 'react';
import Base from '../ui/Base.jsx';
import { ui } from '../ui/styles.js';
import { Logo } from '../ui/Icon.jsx';
import '../styles/SiteFooter.css';

// Site footer
export default class SiteFooter extends Base {
  renderVals() {
    return {
      links: [
        ['Explore', 'explore'],
        ['Get the app', 'app'],
        ['Help', 'help'],
        ['About', 'about'],
        ['Privacy', 'privacy'],
        ['Terms', 'terms'],
        ['Refunds', 'refunds'],
      ].map(([n, to]) => ({
        n,
        go: () => (this.props.go ? this.props.go(to) : this.props.tell && this.props.tell(n)),
      })),
    };
  }

  render() {
    const { links } = { ...this.props, ...this.renderVals() };
    return (
      <div>
        <footer
          style={{
            container: 'ft / inline-size',
            background: '#000',
            color: '#fff',
            fontFamily: '-apple-system,BlinkMacSystemFont,system-ui,sans-serif',
            borderTop: '1px solid rgba(255,255,255,.12)',
          }}
        >
          <div
            className="fr"
            style={{
              maxWidth: '1200px',
              margin: '0 auto',
              boxSizing: 'border-box',
              padding: '44px 16px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '32px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <span
                aria-hidden="true"
                style={{
                  display: 'block',
                  zoom: '1.36',
                  flexShrink: '0',
                  width: '44px',
                  height: '44px',
                }}
              >
                <Logo />
              </span>
              <div>
                <div
                  style={{
                    fontFamily: 'Inter,-apple-system,sans-serif',
                    fontSize: '22px',
                    fontWeight: '800',
                    letterSpacing: '-.06em',
                  }}
                >
                  THE C1RCLE
                </div>
                <div style={{ fontSize: '15px', color: '#B8B8B8', marginTop: '3px' }}>
                  Find tonight. Bring your people.
                </div>
              </div>
            </div>
            <nav
              aria-label="Footer"
              className="fl"
              style={{ display: 'flex', flexWrap: 'wrap', gap: '0 28px' }}
            >
              {links.map((l, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={l.go}
                  style={{
                    ...ui.bare,
                    minHeight: '44px',
                    minWidth: '44px',
                    fontSize: '16px',
                    fontWeight: '500',
                    color: '#E0E0E0',
                  }}
                >
                  {l.n}
                </button>
              ))}
            </nav>
          </div>
          <div
            className="fb"
            style={{
              maxWidth: '1200px',
              margin: '0 auto',
              boxSizing: 'border-box',
              padding: '12px 16px 36px',
              fontSize: '14px',
              color: '#A8A8A8',
            }}
          >
            © 2026 THE C1RCLE, Pune
          </div>
        </footer>
      </div>
    );
  }
}
