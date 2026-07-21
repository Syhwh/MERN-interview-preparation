export interface OneShotGate<F extends (...args: any[]) => any> {
  run(
    this: ThisParameterType<F>,
    ...args: Parameters<F>
  ): ReturnType<F> | undefined;
  enable(): boolean;
  disable(): boolean;
  toggle(): boolean;
  enabled(): boolean;
  attempted(): boolean;
}

export function createOneShotGate<F extends (...args: any[]) => any>(
  fn: F,
  initialEnabled: unknown = false,
): OneShotGate<F> {
  let isEnabled = Boolean(initialEnabled);
  let fnHasBeenAttempted = false;
  let cache: ReturnType<F> | undefined;
  return {
    run: function (...args) {
      if (!isEnabled && !fnHasBeenAttempted) {
        return undefined;
      }
      if (!isEnabled && fnHasBeenAttempted) {
        return cache;
      }
      if (isEnabled && fnHasBeenAttempted) return cache;
      fnHasBeenAttempted = true;

      cache = fn.apply(this, args);
      return cache;
    },
    enable: () => {
      isEnabled = true;
      return isEnabled;
    },
    disable: () => {
      isEnabled = false;
      return isEnabled;
    },
    toggle: () => {
      isEnabled = !isEnabled;
      return isEnabled;
    },
    enabled: () => {
      return isEnabled;
    },
    attempted: () => {
      return fnHasBeenAttempted;
    },
  };
}
