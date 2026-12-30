import { Component, type ReactNode } from 'react';
import { reportFault } from '../../lib/watch';

/** Keeps the menu standing when a page breaks, and offers a way on. */
export class Fallen extends Component<{ children: ReactNode; /** Changes with every page opened, which clears the message. */ visit: number }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  componentDidUpdate(before: { visit: number }) { if (this.state.broken && before.visit !== this.props.visit) this.setState({ broken: false }); }
  componentDidCatch(error: unknown) { reportFault(error); }
  render() {
    if (!this.state.broken) return this.props.children;
    return <section className="sheet" role="alert"><h1>This page took a fall</h1><p>Your saved results are safe. Load the page again, or pick another page from the menu.</p><div className="button-row"><button type="button" className="primary-button" onClick={() => window.location.reload()}>Load it again</button></div></section>;
  }
}
