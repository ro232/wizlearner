'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Lock, Plus, X } from 'lucide-react';
import { useWorksheetStore } from '@/stores/worksheet-store';
import { useRoleStore } from '@/stores/role-store';
import type { WordList } from '@/lib/curriculum/data/cuvinte';
import { groupOf } from '@/lib/worksheet/letter-groups';
import {
  LESSON_COUNT_MAX, LESSON_COUNT_MIN, LESSON_MAX_WORDS, LESSON_SENTENCE_MAX, LESSON_SENTENCE_SMALL, cleanLessonWord, hasLessonLetter, lessonLetter, type LessonSection,
} from '@/lib/worksheet/lesson';
import { lessonCase, lessonSyllables, lessonWords } from '@/lib/worksheet/lesson-text';
import { isCursive, isWordAllowed, lessonSentenceFit } from '@/lib/worksheet/layout';
import { Stepper } from './item-rows';
import { WordOptions } from './word-lists';
import { pagini } from './plural';
import { LetterTestPanel } from './letter-test-panel';
import { TaughtChoice } from './taught-choice';
import { isTaughtText, taughtOf } from '@/lib/worksheet/taught';
import { READ_SENTENCES, READ_WORDS } from '@/lib/worksheet/cls1b-words';

/** The reading words of the first letters (cls1b-words.ts), joined: suggested with „doar literele învățate”. */
const READ_JOINED = READ_WORDS.map((w) => w.replace(/-/g, ''));

type LessonData = { letters: readonly WordList[]; groups: readonly WordList[]; sentences: Readonly<Record<string, readonly string[]>> };
// the word lists and the suggested sentences are loaded once, when a lesson is first opened
let loaded: Promise<LessonData> | null = null;
const loadLessonData = () =>
  (loaded ??= Promise.all([import('@/lib/curriculum/data/cuvinte'), import('@/lib/curriculum/data/propozitii')]).then(([w, p]) => ({
    letters: w.LETTER_LISTS,
    groups: w.GROUP_LISTS,
    sentences: p.LESSON_SENTENCES,
  })));

/** The key of the lists for an item: the group („che”) or the capital letter („M”). */
const listKey = (item: string) => groupOf(item) ?? lessonLetter(item) ?? '';

/**
 * „Lecția literei”, under the picker: the rows of each of the four parts (0 leaves a part out), the
 * sentence with suggestions to start from, and the words with the letter (from the ready-made lists).
 * The line „Ies N pagini” is the page count of the preview.
 */
export function LessonPanel({ pages, onShowPaywall }: { pages?: number; onShowPaywall: () => void }) {
  const config = useWorksheetStore((s) => s.config);
  const tier = useWorksheetStore((s) => s.tier);
  const setCount = useWorksheetStore((s) => s.setLessonCount);
  const setSentence = useWorksheetStore((s) => s.setLessonSentence);
  const setWords = useWorksheetStore((s) => s.setLessonWords);
  const toggleWord = useWorksheetStore((s) => s.toggleLessonWord);
  const parent = useRoleStore((s) => s.role) === 'parinte';
  const [data, setData] = useState<LessonData | null>(null);
  const [own, setOwn] = useState('');
  const [ownError, setOwnError] = useState('');
  const lesson = config.category === 'letters' ? config.lesson : undefined;
  const item = config.selectedItems[0];
  const key = item ? listKey(item) : '';
  const list = data && key ? (groupOf(item) ? data.groups : data.letters).find((l) => l.id === key) : undefined;
  // „Test scurt” has no words to choose (it takes its own from the lists)
  const wordsUnset = !!lesson && !lesson.test && !!item && lesson.words === undefined;
  // „Doar literele învățate” (taught.ts): the suggestions are the words of the list and the reading words with the letter,
  // only those made of the letters taught
  const taught = taughtOf(config);
  const taughtKey = taught ? `${taught.order}:${taught.upTo}` : '';
  const fits = (t: string) => !taught || isTaughtText(t, taught.units);
  const suggestPool = list
    ? Array.from(new Set([...list.words, ...(taught && item ? READ_JOINED.filter((w) => hasLessonLetter(w, item)) : [])])).filter(fits)
    : [];
  const lastKey = useRef(taughtKey);

  useEffect(() => {
    if (!lesson || lesson.test || data) return;
    let live = true;
    void loadLessonData().then((d) => live && setData(d));
    return () => {
      live = false;
    };
  }, [lesson, data]);
  // a letter just chosen: its words, shortest first (the teacher can take some out or add others)
  useEffect(() => {
    if (wordsUnset && list) setWords(lessonWords(suggestPool));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the pool follows the list and the setting, read when the words are unset
  }, [wordsUnset, list, setWords]);
  // the setting changed: the teacher's own words stay first, our suggestions are drawn again from the letters taught
  useEffect(() => {
    if (lastKey.current === taughtKey) return;
    lastKey.current = taughtKey;
    if (!lesson || lesson.test || !list || !item) return;
    const suggested = new Set([...list.words, ...READ_JOINED]);
    const own = (lesson.words ?? []).filter((w) => !suggested.has(w));
    setWords([...own, ...lessonWords(suggestPool.filter((w) => !own.includes(w)))].slice(0, LESSON_MAX_WORDS));
    // a sentence with letters not taught yet: the first suggestion made of the letters taught
    const current = lesson.sentence?.trim();
    if (current && !fits(current) && data && key) {
      const next = [...(data.sentences[key] ?? []), ...(taught ? READ_SENTENCES.filter((s) => hasLessonLetter(s, item)) : [])].find(fits);
      if (next) setSentence(next);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a change of the setting
  }, [taughtKey]);

  if (!lesson) return null;
  if (lesson.test) return <><LetterTestPanel pages={pages} /><TaughtChoice /></>;
  const group = item ? groupOf(item) : null;
  const cursive = isCursive(config);
  const syllables = item ? lessonSyllables(item) : [];
  const shownSyllables = lessonCase(syllables.join(' '), config.letterMode === 'uppercase' && !cursive ? 'uppercase' : 'lowercase');
  const words = lesson.words ?? [];
  const others = suggestPool.filter((w) => !words.includes(w));
  const fit = lessonSentenceFit(config);
  const sentence = lesson.sentence ?? '';
  const suggestions = data && key
    ? Array.from(new Set([...(data.sentences[key] ?? []), ...(taught && item ? READ_SENTENCES.filter((s) => hasLessonLetter(s, item)) : [])])).filter(fits).slice(0, 8)
    : [];

  const parts: [LessonSection, string, string][] = [
    ['letter', group ? 'Grupul de litere' : 'Litera', parent ? 'litera scrisă singură, cu ordinea liniilor' : 'modelul și rânduri de urmărit'],
    ['syll', 'Silabe', syllables.length ? shownSyllables : group || !item ? 'litera cu vocalele' : 'litera aceasta nu are silabe de exersat'],
    ['words', 'Cuvinte', parent ? 'un cuvânt pe fiecare rând' : 'câte un cuvânt pe rând, din lista de mai jos'],
    ['sentence', 'Propoziția', parent ? 'propoziția de mai jos, pe fiecare rând' : 'propoziția scrisă mai jos'],
  ];
  const pickWord = (w: string) => {
    if (!words.includes(w) && !isWordAllowed(w, tier)) return onShowPaywall();
    toggleWord(w);
  };
  // the teacher's own words: one, or several at once separated by commas („mamă, mare, melc”)
  const addOwn = () => {
    const typed = own.split(/[,;]/).map((x) => x.trim()).filter(Boolean);
    if (!typed.length) return;
    const clean = typed.map(cleanLessonWord);
    if (clean.some((w) => !w)) return setOwnError('Doar litere, spații și cratimă, cel mult 24 de semne pe cuvânt.');
    const fresh = clean.filter((w, i) => !words.includes(w) && clean.indexOf(w) === i);
    if (fresh.some((w) => !isWordAllowed(w, tier))) return onShowPaywall();
    // typed words go first (the sheet traces the first ones); to make room, our suggestions leave from the end
    const suggested = new Set(list?.words ?? []);
    let kept = words;
    while (kept.length + fresh.length > LESSON_MAX_WORDS) {
      let i = kept.length - 1;
      while (i >= 0 && !suggested.has(kept[i])) i--;
      if (i < 0) return setOwnError(`Lecția are cel mult ${LESSON_MAX_WORDS} cuvinte: scoate întâi câteva.`);
      kept = kept.filter((_, j) => j !== i);
    }
    if (fresh.length) setWords([...fresh, ...kept]);
    setOwnError('');
    setOwn('');
  };
  const missing = item ? words.filter((w) => !hasLessonLetter(w, item)) : [];
  const untaught = words.filter((w) => !fits(w));

  return (
    <div data-lesson-panel className="space-y-4 rounded-xl border border-blue-200 bg-blue-50/40 p-3">
      <div>
        <div className="mb-1 flex items-baseline justify-between gap-2">
          <span className="block text-xs font-semibold uppercase tracking-wider text-slate-700">Rânduri pe părți</span>
          {!!pages && (
            <span data-page-count aria-live="polite" className="text-xs font-semibold text-slate-600">
              {pages === 1 ? 'Iese o pagină' : `Ies ${pagini(pages)}`}
            </span>
          )}
        </div>
        <p className="mb-2 text-[11px] text-slate-600">
          {item
            ? parent ? 'Câte rânduri are fiecare parte. 0 o scoate de pe fișă.' : 'Câte rânduri are fiecare parte a lecției; 0 o scoate de pe fișă. Paginile se adaugă singure.'
            : 'Alege mai sus o literă sau un grup de litere.'}
        </p>
        <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2" aria-label="Rânduri pe părți">
          {parts.map(([id, label, sub]) => (
            <li key={id} data-lesson-part={id} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white py-1 pl-2.5 pr-1">
              <span className="min-w-0 leading-tight">
                <span className="block text-sm font-bold text-slate-800">{label}</span>
                <span className="block line-clamp-2 text-[11px] text-slate-500">{sub}</span>
              </span>
              <Stepper value={lesson.counts[id]} name={label} min={LESSON_COUNT_MIN} max={LESSON_COUNT_MAX} onChange={(n) => setCount(id, n)} />
            </li>
          ))}
        </ul>
      </div>

      {/* the sentence */}
      <div>
        <label htmlFor="lesson-sentence" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-700">Propoziția</label>
        <input
          id="lesson-sentence"
          type="text"
          value={sentence}
          maxLength={LESSON_SENTENCE_MAX}
          onChange={(e) => setSentence(e.target.value)}
          placeholder={parent ? 'ex. Mama are mere.' : 'o propoziție scurtă, cu litera lecției'}
          autoComplete="off"
          aria-describedby="lesson-sentence-help"
          className="w-full min-h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <p id="lesson-sentence-help" className="mt-1 text-[11px] text-slate-500" aria-live="polite">
          {sentence.trim() && !fits(sentence)
            ? <span data-sentence-untaught className="font-semibold text-amber-700">Propoziția are și litere neînvățate: pe fișă intră una cu literele învățate (alege din sugestii) sau niciuna.</span>
            : fit !== null && fit < LESSON_SENTENCE_SMALL
            ? <span data-sentence-long className="font-semibold text-amber-700">Propoziția e lungă: pe rând, literele ies mici. Scurteaz-o pentru litere mari.</span>
            : `Una singură, de cel mult ${LESSON_SENTENCE_MAX} de semne; se scrie pe un rând, cu tot cu , ? ! și punct.`}
        </p>
        {suggestions.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1.5" aria-label="Propoziții de pornire">
            {suggestions.map((s) => {
              const locked = !isWordAllowed(s, tier);
              return (
                <button key={s} type="button" data-sentence-suggestion aria-pressed={s === sentence.trim()}
                  onClick={() => (locked ? onShowPaywall() : setSentence(s))}
                  aria-label={locked ? `${s} (varianta completă)` : `Folosește: ${s}`}
                  className={`inline-flex min-h-11 items-center gap-1 rounded-full border px-3 text-sm font-semibold ${s === sentence.trim() ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300 bg-white text-slate-800 hover:border-blue-400'}`}>
                  {locked && <Lock className="h-3.5 w-3.5 text-amber-600" aria-hidden />}
                  {s}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* the words: the teacher's (what goes on the sheet), then our suggestions */}
      <div data-lesson-words>
        <label htmlFor="lesson-own-word" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-700">Cuvintele tale</label>
        {item && (
          <>
            <p className="mb-1.5 text-[11px] text-slate-600">
              {parent
                ? 'Scrie cuvintele pe care le vrei pe fișă sau alege din sugestii.'
                : `Scrie cuvintele tale (mai multe, cu virgulă între ele): intră primele pe fișă, în locul sugestiilor de la coadă. Cel mult ${LESSON_MAX_WORDS}; pe fișă intră primele ${lesson.counts.words}, „Altă variantă” le ia pe următoarele.`}
            </p>
            <div className="flex gap-2">
              <input id="lesson-own-word" data-lesson-own type="text" value={own} maxLength={80}
                onChange={(e) => { setOwn(e.target.value); setOwnError(''); }}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addOwn(); } }}
                placeholder={parent ? 'ex. mamă' : 'ex. mamă, melc, mare'} autoComplete="off" aria-describedby="lesson-own-help"
                aria-invalid={ownError ? true : undefined}
                className="min-h-11 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <button type="button" onClick={addOwn} disabled={!own.trim()}
                className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-lg bg-blue-600 px-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-40">
                <Plus className="h-4 w-4" aria-hidden />
                Adaugă
              </button>
            </div>
            <p id="lesson-own-help" className="mt-1 text-[11px]" aria-live="polite">
              {ownError ? <span data-own-error className="font-semibold text-amber-700">{ownError}</span>
                : untaught.length > 0 ? <span data-untaught className="text-amber-700">{`${untaught.slice(0, 3).join(', ')}${untaught.length > 3 ? ' …' : ''} ${untaught.length === 1 ? 'are' : 'au'} și litere neînvățate: nu intră pe fișă.`}</span>
                : missing.length > 0 ? <span className="text-slate-500">{`${missing.slice(0, 3).join(', ')}${missing.length > 3 ? ' …' : ''} ${missing.length === 1 ? 'nu are' : 'nu au'} ${groupOf(item) ? 'grupul' : 'litera'} lecției; ${missing.length === 1 ? 'se scrie' : 'se scriu'} oricum.`}</span>
                : null}
            </p>
            {words.length > 0 ? (
              <div className="mt-1.5 flex flex-wrap gap-1.5" aria-label="Cuvintele de pe fișă">
                {words.map((w) => (
                  <button key={w} type="button" onClick={() => pickWord(w)} aria-pressed aria-label={`Scoate ${w} din lecție`} data-lesson-word={w}
                    className="inline-flex min-h-11 items-center gap-1 rounded-full border border-blue-600 bg-blue-600 px-3 text-sm font-semibold text-white">
                    {w}
                    <X className="h-3.5 w-3.5" aria-hidden />
                  </button>
                ))}
                {words.length > 1 && (
                  <button type="button" data-lesson-clear onClick={() => setWords([])}
                    className="inline-flex min-h-11 items-center rounded-full px-3 text-xs font-semibold text-slate-600 underline hover:text-slate-900">
                    Scoate-le pe toate
                  </button>
                )}
              </div>
            ) : (
              <p className="mt-1.5 text-[11px] text-slate-500">Niciun cuvânt încă: partea „Cuvinte” nu apare pe fișă.</p>
            )}

            <span className="mb-1 mt-3 block text-xs font-semibold uppercase tracking-wider text-slate-700">Sugestii</span>
            {!data ? (
              <p className="text-xs text-slate-500" aria-live="polite">Se încarcă sugestiile…</p>
            ) : others.length ? (
              <div className="flex flex-wrap gap-1.5" aria-label="Sugestii de cuvinte">
                {others.map((w) => {
                  const locked = !isWordAllowed(w, tier);
                  return (
                    <button key={w} type="button" onClick={() => pickWord(w)} aria-pressed={false} disabled={words.length >= LESSON_MAX_WORDS}
                      aria-label={locked ? `Adaugă ${w} (varianta completă)` : `Adaugă ${w}`} data-lesson-word={w} data-lesson-suggestion
                      className="inline-flex min-h-11 items-center gap-1 rounded-full border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 hover:border-blue-400 disabled:opacity-40">
                      {locked ? <Lock className="h-3.5 w-3.5 text-amber-600" aria-hidden /> : <Plus className="h-3.5 w-3.5" aria-hidden />}
                      {w}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-[11px] text-slate-500">Toate sugestiile sunt deja pe fișă.</p>
            )}
          </>
        )}
        <WordOptions lesson />
      </div>
      {/* „Doar literele învățate”: the syllables, the suggested words and sentences only of the letters taught */}
      <TaughtChoice />
    </div>
  );
}
