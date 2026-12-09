import { Component, type ReactNode } from "react";

interface Props {
  /** What failed, in the user's words: "This chart", "The Backtest tab". */
  label: string;
  /** A new value (another market, another chart type) tries again by itself. */
  resetKey?: string;
  children: ReactNode;
}

interface State { error: Error | null; key: string | undefined }

/**
 * Catches an error while drawing one part of the page (F-076). Without it React removes the whole page,
 * which leaves a black screen until a reload. Here only the broken part shows a message and a Retry button.
 */
export class Guard extends Component<Props, State> {
  state: State = { error: null, key: this.props.resetKey };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    return props.resetKey !== state.key ? { key: props.resetKey, error: null } : null;
  }

  componentDidCatch(error: Error): void {
    console.error(`${this.props.label} failed:`, error);
  }

  render(): ReactNode {
    if (!this.state.error) return this.props.children;
    return (
      <div className="banner guard" role="alert" data-guard={this.props.label}>
        {this.props.label} ran into a problem and was stopped so the rest of the page keeps working: {this.state.error.message}{" "}
        <button type="button" className="btn" onClick={() => this.setState({ error: null })}>Retry</button>
      </div>
    );
  }
}
