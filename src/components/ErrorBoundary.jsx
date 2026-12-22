import { Component } from 'react';
import { AlertOctagon, RefreshCw, RotateCcw } from 'lucide-react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
    this.handleReset = this.handleReset.bind(this);
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error(`[ErrorBoundary${this.props.label ? `: ${this.props.label}` : ''}]`, error, info);
  }

  handleReset() {
    this.setState({ error: null });
    if (typeof this.props.onReset === 'function') this.props.onReset();
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    const { label } = this.props;
    const message = error?.message || String(error) || 'Unknown error';

    return (
      <div
        role="alert"
        className="glass border-coral-400/25 bg-gradient-to-br from-coral-500/10 via-navy-800/60 to-navy-800/60 p-6"
      >
        <div className="flex items-start gap-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-coral-400/25 bg-coral-400/10 text-coral-300">
            <AlertOctagon className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-semibold text-slate-100">
              {label ? `${label} failed to load` : 'Something went wrong'}
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              The rest of the app is still working. You can retry this section or reload.
            </p>
            <pre className="mt-3 max-h-24 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-white/5 bg-navy-950/60 px-3 py-2 font-mono text-[11px] text-coral-300">
              {message}
            </pre>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={this.handleReset}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-500 px-3.5 py-2 text-xs font-semibold text-navy-950 transition-colors hover:bg-teal-400"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Try again
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-white/20 hover:bg-white/10"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Reload app
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }
}
