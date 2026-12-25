import { Component } from "react";

/** Shown instead of a blank page when the page breaks. */
export default class ErrorScreen extends Component {
  state = { broken: false };

  static getDerivedStateFromError() {
    return { broken: true };
  }

  render() {
    if (!this.state.broken) return this.props.children;
    return (
      <main className="app" role="alert">
        <h1>This page didn't open</h1>
        <p className="muted">Something went wrong. The progress saved in this browser is still there.</p>
        <button className="btn primary" onClick={() => location.reload()}>
          Open it again
        </button>
      </main>
    );
  }
}
