// The tests build sheets synchronously, as the server does: every picture is registered before they run
// (hints/icons-all.ts). The tests of the browser's path (icons-lazy.test.ts) empty them on purpose.
import '@/lib/hints/icons-all';
