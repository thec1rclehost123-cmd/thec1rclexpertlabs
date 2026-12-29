import type { DesignTarget } from './routes';
import type { Component } from 'react';

export interface MainProps extends DesignTarget {
  readonly onPage?: (page: string, detail: unknown) => void;
}

/** The approved design, in JavaScript. Its look and behaviour live in this folder. */
export default class Main extends Component<MainProps> {
  go: (page: string, detail?: unknown) => void;
}
