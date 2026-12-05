/** What the home page's demo shows before anything is typed (the box never looks empty). */
export const SAMPLE_NAME = 'Maria';
/** The group's example names: shown in the list's placeholder and on the sample sheets, never put in the field. */
export const SAMPLE_GROUP = ['Maria', 'Andrei', 'Ioana'];

/** The demo's download button: the same look before the engine has loaded and after. */
export const DEMO_DOWNLOAD_BTN =
  'inline-flex flex-1 basis-56 min-h-12 items-center justify-center gap-2 rounded-xl bg-brand px-5 text-base font-semibold text-white transition-colors hover:bg-brand-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60';

export type DemoMode = 'copil' | 'grupa';
