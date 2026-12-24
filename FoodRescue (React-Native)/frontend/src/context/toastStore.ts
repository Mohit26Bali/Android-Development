// One short message at a time ("Donation published"), shown at the top and gone after a moment.
export type ToastKind = "success" | "error" | "info";

export interface ToastState {
  id: number;
  message: string;
  kind: ToastKind;
}

type Listener = () => void;

export class ToastStore {
  private state: ToastState | null = null;
  private listeners = new Set<Listener>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private counter = 0;

  getState = (): ToastState | null => this.state;

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  show = (message: string, kind: ToastKind = "success", durationMs = 2800): void => {
    if (this.timer) clearTimeout(this.timer);
    const id = ++this.counter;
    this.state = { id, message, kind };
    this.listeners.forEach((notify) => notify());
    this.timer = setTimeout(() => this.hide(id), durationMs);
  };

  hide = (id?: number): void => {
    if (id !== undefined && this.state?.id !== id) return;
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.state = null;
    this.listeners.forEach((notify) => notify());
  };
}

export const toastStore = new ToastStore();
