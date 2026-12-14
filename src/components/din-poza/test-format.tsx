'use client';

import { useEffect, useState } from 'react';
import { storyProblem, type TestText } from '@/lib/worksheet/test-text';

export type StoryMode = 'photo' | 'pool' | 'none';

/**
 * „Test asemănător”: the choice between the test in the photo's format and the ordinary sheet of exercises, and for the
 * test where its story comes from — the one written for the photo (editable here; its numbers must stay), one of our
 * library, or none. Used on /din-poza and in the generator (mix-fields.tsx). Controlled.
 */
export function TestFormatFields({
  format, onFormat, story, onStory, photoText, onPhotoText, compact = false, hideStory = false,
}: {
  format: 'test' | 'fisa';
  onFormat: (f: 'test' | 'fisa') => void;
  story: StoryMode;
  onStory: (s: StoryMode) => void;
  /** The story written for the photo, when there is one. */
  photoText?: TestText | null;
  onPhotoText?: (t: TestText) => void;
  compact?: boolean;
  /** A reproduced test has its own text (or none): no choice of story. */
  hideStory?: boolean;
}) {
  const [draft, setDraft] = useState(photoText?.text ?? '');
  const [problem, setProblem] = useState<string | null>(null);
  useEffect(() => {
    if (photoText && photoText.text !== draft && !problem) setDraft(photoText.text);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a story from elsewhere
  }, [photoText?.text]);
  const radio = 'flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border px-3 text-[15px] font-semibold';
  const on = (yes: boolean) => (yes ? 'border-brand bg-brand/5 text-ink' : 'border-line-strong bg-white text-slate-700');
  return (
    <div className="min-w-0 space-y-3" data-test-format={format}>
      <fieldset className={`flex flex-col gap-2 ${compact ? '' : 'sm:flex-row'}`}>
        <legend className="mb-1.5 text-[15px] font-bold text-ink">Ce faci din poză?</legend>
        <label className={`${radio} ${on(format === 'test')}`}>
          <input type="radio" name="test-format" className="h-5 w-5 accent-blue-600" checked={format === 'test'} onChange={() => onFormat('test')} data-format-option="test" />
          Test grilă (ca în poză)
        </label>
        <label className={`${radio} ${on(format === 'fisa')}`}>
          <input type="radio" name="test-format" className="h-5 w-5 accent-blue-600" checked={format === 'fisa'} onChange={() => onFormat('fisa')} data-format-option="fisa" />
          Fișă de exerciții
        </label>
      </fieldset>
      {format === 'test' && !hideStory && (
        <div className="space-y-2">
          <label className="flex flex-wrap items-center gap-2 text-[15px] font-semibold text-ink">
            Povestea de la început
            <select className="min-h-11 rounded-lg border border-line-strong bg-white px-2 text-base text-ink" value={story} onChange={(e) => onStory(e.target.value as StoryMode)} data-test-story>
              {photoText && <option value="photo">scrisă nouă, ca în poză</option>}
              <option value="pool">din biblioteca noastră</option>
              <option value="none">fără poveste</option>
            </select>
          </label>
          {story === 'photo' && photoText && onPhotoText && (
            <div>
              <label className="block text-sm font-semibold text-slate-700" htmlFor="test-story-text">
                {photoText.title}: poți schimba cuvintele (păstrează numerele {photoText.a} și {photoText.b})
              </label>
              <textarea
                id="test-story-text"
                className="mt-1 min-h-28 w-full rounded-lg border border-line-strong bg-white p-2 text-base text-ink"
                value={draft}
                maxLength={700}
                data-test-story-text
                onChange={(e) => {
                  const text = e.target.value;
                  setDraft(text);
                  const why = storyProblem(photoText, text.replace(/\s+/g, ' ').trim());
                  setProblem(why);
                  if (!why) onPhotoText({ ...photoText, text: text.replace(/\s+/g, ' ').trim() });
                }}
              />
              {problem && <p className="mt-1 text-sm font-semibold text-amber-800" role="alert" data-test-story-problem>{problem} Pe fișă rămâne ultima variantă bună.</p>}
              <p className="mt-1 text-sm text-slate-600">Întrebarea: {photoText.question}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
