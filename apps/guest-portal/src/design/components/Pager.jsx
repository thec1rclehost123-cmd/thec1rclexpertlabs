import React from 'react';
import Base from '../ui/Base.jsx';
import '../styles/Pager.css';

// Carousel pager
export default class Pager extends Base {
  renderVals() {
    const N = this.props.names || ['1', '2', '3'];
    const at = this.props.at || 0;
    return {
      bars: N.map((n, i) => ({
        l: 'Show ' + n,
        on: i === at,
        w: i === at ? '40px' : '7px',
        bg: i === at ? '#fff' : '#6A6A6A',
        go: () => this.props.pick && this.props.pick(i),
      })),
    };
  }

  render() {
    const { bars } = { ...this.props, ...this.renderVals() };
    return (
      <div>
        <div
          role="group"
          aria-label="Choose a featured night"
          style={{
            display: 'flex',
            width: 'max-content',
            height: '48px',
            boxSizing: 'border-box',
            padding: '0 17px',
            borderRadius: '24px',
            background: 'rgba(3,3,2,.82)',
            boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.17)',
          }}
        >
          {bars.map((b, i) => (
            <button
              key={i}
              type="button"
              className="pg"
              aria-label={b.l}
              aria-pressed={b.on}
              onClick={b.go}
              style={{
                border: '0',
                background: 'none',
                cursor: 'pointer',
                height: '48px',
                padding: '0 4.500px',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <i aria-hidden="true" style={{ width: b.w, background: b.bg }} />
            </button>
          ))}
        </div>
      </div>
    );
  }
}
