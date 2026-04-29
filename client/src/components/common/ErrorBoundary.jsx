import { Component } from "react";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error("[ErrorBoundary]", error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: "4rem 2rem", textAlign: "center", maxWidth: 520, margin: "0 auto" }}>
          <h2 style={{ fontSize: "1.5rem", marginBottom: "0.75rem" }}>Something went wrong</h2>
          <p style={{ color: "#64748b", marginBottom: "1.5rem" }}>
            An unexpected error occurred. Try refreshing the page.
          </p>
          <button
            className="button button--ghost"
            onClick={() => this.setState({ hasError: false, error: null })}
            type="button"
          >
            Try Again
          </button>
          <button
            className="button"
            onClick={() => window.location.replace("/")}
            style={{ marginLeft: "0.75rem" }}
            type="button"
          >
            Go Home
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
