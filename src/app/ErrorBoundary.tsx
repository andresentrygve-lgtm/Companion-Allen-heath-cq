import { Component, type ReactNode } from 'react';

/**
 * Hvis en skjerm krasjer, vises en vennlig melding med vei videre – aldri en tom side.
 * Nullstilles når hun navigerer (key = sti).
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error('Skjermen krasjet:', error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="mx-auto flex min-h-[70dvh] max-w-md flex-col items-center justify-center gap-4 px-6 pt-safe text-center">
        <div className="text-[3rem]">🍞</div>
        <h1 className="text-[1.625rem] font-bold">Her gikk noe galt</h1>
        <p className="text-[1rem] text-ink-2">Skjermen kunne ikke vises. Dataene dine er trygge. Prøv igjen, eller gå tilbake.</p>
        <div className="flex w-full flex-col gap-3">
          <button onClick={() => location.reload()} className="min-h-tap rounded-full bg-accent px-6 text-[1.0625rem] font-semibold text-accent-ink">
            Prøv igjen
          </button>
          <button onClick={() => history.back()} className="glass min-h-tap rounded-full px-6 text-[1.0625rem] font-semibold">
            Tilbake
          </button>
          <a href="/" className="min-h-tap px-6 py-3 text-[0.9375rem] font-semibold text-accent">
            Til I dag
          </a>
        </div>
        <details className="w-full text-left text-[0.75rem] text-ink-3">
          <summary className="cursor-pointer">Teknisk info</summary>
          <pre className="mt-2 overflow-auto rounded-xl bg-ink/5 p-3 whitespace-pre-wrap">{String(this.state.error?.stack ?? this.state.error)}</pre>
        </details>
      </div>
    );
  }
}
