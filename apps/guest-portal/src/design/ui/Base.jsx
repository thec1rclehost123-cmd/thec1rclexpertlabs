import React from 'react';

// Every page and component extends this. this.state is up to date straight after setState.
export default class Base extends React.Component {
  state = {};

  setState(change, done) {
    const next = typeof change === 'function' ? change(this.state) : change;
    this.state = { ...this.state, ...next };
    super.setState(next, done);
  }
}

// Turns 'color:red;font-size:2em' into a React style object.
const seen = {};
export const css = (text) => {
  if (!text || typeof text === 'object') return text || {};
  if (!seen[text]) {
    seen[text] = {};
    for (const part of text.split(/;(?![^(]*\))/)) {
      const at = part.indexOf(':');
      if (at < 0) continue;
      const key = part.slice(0, at).trim();
      seen[text][key.startsWith('--') ? key : key.replace(/-([a-z])/g, (_, c) => c.toUpperCase())] =
        part.slice(at + 1).trim();
    }
  }
  return seen[text];
};
