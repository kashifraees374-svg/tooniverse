import { Component } from "react";
export default class GameErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) {
      return (
        <div role="alert" className="panel text-center">
          <h2>The game could not start</h2>
          <p>
            Please retry. If the problem persists, return to its details page
            and reload the browser.
          </p>
          <button className="button primary mt-4" onClick={this.props.onRetry}>
            Restart game
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
