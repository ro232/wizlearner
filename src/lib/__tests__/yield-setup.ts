import { afterEach } from 'vitest';

// The tests are synchronous, and vitest goes from one to the next on microtasks only, so a file of long sheet-building tests
// can hold its worker's event loop for a minute. The worker's reports to the main process then wait for their answer behind
// that, and vitest stops with „[vitest-worker]: Timeout calling onTaskUpdate” although every test passed. One macrotask
// between tests lets those answers in.
afterEach(() => new Promise<void>((resolve) => setImmediate(resolve)));
