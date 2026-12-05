/**
 * Run `fn` once the calls have stopped for `ms` milliseconds, with the last value given.
 * `cancel` drops a pending call (e.g. when a component unmounts).
 */
export function debounce<T>(fn: (value: T) => void, ms: number): { call: (value: T) => void; cancel: () => void } {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const cancel = () => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
  };
  return {
    call(value: T) {
      cancel();
      timer = setTimeout(() => {
        timer = null;
        fn(value);
      }, ms);
    },
    cancel,
  };
}
