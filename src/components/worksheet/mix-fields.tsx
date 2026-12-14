'use client';

import { useEffect, useState } from 'react';
import { useWorksheetStore } from '@/stores/worksheet-store';
import { MIX_ITEM, sanitizeMixTopics } from '@/lib/worksheet/mix-sets';
import { chosenTopics, mixMaxOf, rowsOf, type MixRow } from '@/lib/worksheet/mix-edit';
import { MixTopicsEditor } from '@/components/din-poza/mix-topics-editor';
import { TestFormatFields, type StoryMode } from '@/components/din-poza/test-format';
import { cleanTestText } from '@/lib/worksheet/test-text';
import { cleanReproTest } from '@/lib/worksheet/repro-test';

/**
 * „Fișă recapitulativă” in the generator (under the picker of „Jocuri”, only when the sheet is chosen): the same checklist
 * as on /din-poza. The ticked topics are the sheet's `mixTopics`; an unticked one stays in the list (this page only) so it
 * can be ticked again.
 */
export function MixFields() {
  const config = useWorksheetStore((s) => s.config);
  const on = config.category === 'games' && config.selectedItems.includes(MIX_ITEM);
  const stored = sanitizeMixTopics(config.mixTopics, config.curriculumLevel, mixMaxOf(config.mixFormat));
  const key = JSON.stringify(stored);
  const [rows, setRows] = useState<MixRow[]>(() => rowsOf(stored, mixMaxOf(config.mixFormat)));

  // a sheet opened from elsewhere (/din-poza, a saved sheet) brings its own topics
  useEffect(() => {
    if (JSON.stringify(chosenTopics(rows, mixMaxOf(config.mixFormat))) !== key) setRows(rowsOf(JSON.parse(key), mixMaxOf(config.mixFormat)));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a change of the stored topics
  }, [key]);

  if (!on) return null;
  const change = (next: MixRow[]) => {
    setRows(next);
    useWorksheetStore.setState((s) => ({ config: { ...s.config, mixTopics: chosenTopics(next, mixMaxOf(s.config.mixFormat)) } }));
  };
  // „Test asemănător”: the format and the story (test-pages.ts); the story written for the photo stays in the config
  const photoText = cleanTestText(config.testText);
  const format = config.mixFormat === 'test' ? 'test' : 'fisa';
  // „Test reprodus” (repro-test.ts): drawn instead of the topics while the sheet is a test
  const repro = format === 'test' ? cleanReproTest(config.reproTest, config.curriculumLevel) : null;
  const story: StoryMode = config.mixStory === false ? 'none' : photoText ? 'photo' : 'pool';
  const patch = (p: Partial<typeof config>, drop: (keyof typeof config)[] = []) =>
    useWorksheetStore.setState((s) => {
      const next = { ...s.config, ...p };
      for (const k of drop) delete next[k];
      return { config: next };
    });
  return (
    <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-3" data-mix-fields>
      <TestFormatFields
        compact
        hideStory={!!repro}
        format={format}
        onFormat={(f) => (f === 'test' ? patch({ mixFormat: 'test' }) : patch({}, ['mixFormat']))}
        story={story}
        onStory={(m) => (m === 'none' ? patch({ mixStory: false }) : m === 'pool' ? patch({}, ['mixStory', 'testText']) : patch({}, ['mixStory']))}
        photoText={photoText}
        onPhotoText={(t) => patch({ testText: t })}
      />
      {repro ? (
        <div className="space-y-2 text-sm text-slate-700" data-repro-fields>
          <p><span className="font-bold text-slate-800">Test nou, ca cel din poză:</span> {repro.items.length} itemi, {repro.optionsCount} variante. Textul se poate schimba cu „Editează pe fișă”; „Variante pentru clasă” amestecă itemii și variantele.</p>
          <button type="button" className="min-h-11 rounded-lg border border-line-strong bg-white px-3 font-semibold text-ink hover:bg-paper" onClick={() => patch({}, ['reproTest'])} data-repro-drop>
            Fă testul din temele noastre
          </button>
        </div>
      ) : (
        <>
          <p className="mb-2 text-sm font-bold text-slate-800">{format === 'test' ? 'Testul: temele' : 'Fișă recapitulativă: temele fișei'}</p>
          <MixTopicsEditor rows={rows} onRows={change} level={config.curriculumLevel} compact max={mixMaxOf(config.mixFormat)} />
        </>
      )}
    </div>
  );
}
