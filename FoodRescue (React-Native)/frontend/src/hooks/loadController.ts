// The logic behind loading data for a screen. No React code here, so it can be tested.
// The screen-side wrapper is useLoad.ts.
//
// States a screen can be in:
//   loading     first load (or the filter changed): nothing to show yet -> show a spinner view
//   refreshing  the user pulled down to refresh: keep showing the current data
//   error       the last attempt failed. With no data -> show an error view with "Try again".
//               With data (a refresh failed) -> keep the data and show a small message.
//
// Rules that keep it correct:
//   - Only the NEWEST request may change the state (an old, slow answer is thrown away).
//   - Coming back to a screen reloads quietly: no spinner, old data stays until new data arrives.
//   - Nothing changes after the screen is gone.
import { errorMessage } from "../services/ApiError";

export interface LoadState<T> {
  data: T | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
}

type Listener = () => void;
type Loader<T> = () => Promise<T>;

export class LoadController<T> {
  private state: LoadState<T> = { data: null, loading: true, refreshing: false, error: null };
  private listeners = new Set<Listener>();
  private loader: Loader<T> | null = null;
  private latest = 0; // number of the newest request; older answers are ignored
  private disposed = false;
  private loadedOnce = false;

  getState = (): LoadState<T> => this.state;

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** A new loader (for example a different category): forget old data and load from scratch. */
  start = (loader: Loader<T>): void => {
    this.disposed = false;
    this.loader = loader;
    this.loadedOnce = false;
    this.setState({ data: null, loading: true, refreshing: false, error: null });
    void this.run("start");
  };

  /** "Try again" after an error, with the same loader. */
  retry = (): void => {
    if (this.loader) this.start(this.loader);
  };

  /** Pull to refresh: keep the data on screen while loading. Ignored if one is already running. */
  refresh = (): void => {
    if (!this.loader || this.state.refreshing || this.state.loading) return;
    this.setState({ refreshing: true });
    void this.run("refresh");
  };

  /** The screen came back into view (for example after reserving something elsewhere). */
  onFocus = (): void => {
    if (!this.loader || this.state.loading || this.state.refreshing) return;
    if (!this.loadedOnce && this.state.data === null) {
      // Never got any data (the first attempt failed): try again like the first time
      this.retry();
      return;
    }
    void this.run("quiet");
  };

  dispose = (): void => {
    this.disposed = true;
    this.latest++; // any answer still on its way is now "old"
  };

  private async run(mode: "start" | "refresh" | "quiet"): Promise<void> {
    const loader = this.loader;
    if (!loader) return;
    const mine = ++this.latest;
    try {
      const data = await loader();
      if (this.isOld(mine)) return;
      this.loadedOnce = true;
      this.setState({ data, loading: false, refreshing: false, error: null });
    } catch (error) {
      if (this.isOld(mine)) return;
      // A quiet reload that fails is not worth bothering the user about: the old data is still fine.
      if (mode === "quiet") return;
      this.setState({ loading: false, refreshing: false, error: errorMessage(error) });
    }
  }

  private isOld(request: number): boolean {
    return this.disposed || request !== this.latest;
  }

  // A NEW state object each time, so React notices the change.
  private setState(change: Partial<LoadState<T>>): void {
    this.state = { ...this.state, ...change };
    this.listeners.forEach((listener) => listener());
  }
}
