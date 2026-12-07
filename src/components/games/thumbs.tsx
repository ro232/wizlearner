import type { GameSlug } from '@/lib/games/catalog';

/**
 * Small pictures for the cards of the hub (/joaca): plain SVG, no script, in the site's blue and soft
 * tints. One per game, drawn here by hand.
 */

const BLUE = '#2448E8';
const SOFT = '#DCE4FC';
const GREEN = '#10B981';
const INK = '#14213D';
const font = { fontFamily: 'var(--font-inter), Inter, system-ui, sans-serif', fontWeight: 700 } as const;

function Trace() {
  return (
    <>
      <line x1="10" x2="150" y1="22" y2="22" stroke="#C3CBDA" strokeWidth="1.5" />
      <line x1="10" x2="150" y1="56" y2="56" stroke="#D5DBE6" strokeWidth="1.5" strokeDasharray="4 4" />
      <line x1="10" x2="150" y1="90" y2="90" stroke="#AEB8CC" strokeWidth="2" />
      <path d="M52 90 L80 22 L108 90 M62 66 L98 66" fill="none" stroke={SOFT} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M52 90 L80 22" fill="none" stroke={GREEN} strokeWidth="6" strokeLinecap="round" />
      <path d="M80 22 L96 61" fill="none" stroke={BLUE} strokeWidth="6" strokeLinecap="round" />
      <circle cx="80" cy="22" r="6" fill={BLUE} />
      <text x="128" y="44" textAnchor="middle" fontSize="15" fill={INK} style={font}>86%</text>
    </>
  );
}

function Syllables() {
  return (
    <>
      <rect x="14" y="14" width="44" height="34" rx="9" fill="#ECFDF5" stroke={GREEN} strokeWidth="2" />
      <text x="36" y="37" textAnchor="middle" fontSize="17" fill={INK} style={font}>ca</text>
      <rect x="64" y="14" width="44" height="34" rx="9" fill="#fff" stroke="#C3CBDA" strokeWidth="2" strokeDasharray="4 3" />
      <rect x="96" y="60" width="48" height="34" rx="9" fill="#fff" stroke={BLUE} strokeWidth="2" />
      <text x="120" y="83" textAnchor="middle" fontSize="17" fill={INK} style={font}>să</text>
      <path d="M26 70 L46 56 L66 70 L66 92 L26 92 Z" fill={SOFT} stroke={BLUE} strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="41" y="77" width="10" height="15" fill={BLUE} />
    </>
  );
}

function Vowels() {
  return (
    <>
      {[
        { x: 36, y: 30, ch: 'a', v: true },
        { x: 82, y: 56, ch: 'm', v: false },
        { x: 124, y: 24, ch: 'o', v: true },
        { x: 56, y: 84, ch: 'e', v: true },
      ].map((l) => (
        <g key={l.ch}>
          <circle cx={l.x} cy={l.y} r="17" fill={l.v && l.ch === 'a' ? '#ECFDF5' : '#fff'} stroke={l.v && l.ch === 'a' ? GREEN : '#C3CBDA'} strokeWidth="2" />
          <text x={l.x} y={l.y + 7} textAnchor="middle" fontSize="20" fill={INK} style={font}>{l.ch}</text>
        </g>
      ))}
      <path d="M124 46 L124 60 M118 54 L124 60 L130 54" fill="none" stroke="#8CA3F2" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}

function Odd() {
  return (
    <>
      {[
        [14, 10],
        [84, 10],
        [14, 56],
      ].map(([x, y], i) => (
        <g key={i}>
          <rect x={x} y={y} width="62" height="40" rx="10" fill="#fff" stroke="#D5DAE3" strokeWidth="2" />
          <text x={x + 31} y={y + 27} textAnchor="middle" fontSize="18" fill={BLUE} style={font}>B</text>
        </g>
      ))}
      <rect x="84" y="56" width="62" height="40" rx="10" fill="#ECFDF5" stroke={GREEN} strokeWidth="2.5" />
      <text x="115" y="83" textAnchor="middle" fontSize="18" fill={INK} style={font}>P</text>
    </>
  );
}

const LINE = '#C3CBDA';

function Split() {
  return (
    <>
      {['b', 'a', 'l', 'o', 'n'].map((l, i) => (
        <text key={i} x={30 + i * 25} y="62" textAnchor="middle" fontSize="30" fill={INK} style={font}>{l}</text>
      ))}
      <rect x="65" y="30" width="5" height="42" rx="2.5" fill={BLUE} />
      {[42.5, 92.5, 117.5].map((x) => (
        <rect key={x} x={x - 1.2} y="44" width="2.5" height="16" rx="1.2" fill="#D5DBE6" />
      ))}
      <text x="80" y="94" textAnchor="middle" fontSize="15" fill={GREEN} style={font}>ba-lon</text>
    </>
  );
}

function Spell() {
  return (
    <>
      {['m', 'ă', 'r'].map((l, i) => (
        <g key={i}>
          <rect x={38 + i * 30} y="10" width="26" height="32" rx="6" fill={i === 0 ? '#F1F4FA' : i === 1 ? '#ECFDF5' : '#fff'} stroke={i === 1 ? GREEN : i === 2 ? BLUE : LINE} strokeWidth="2" />
          {i < 2 && <text x={51 + i * 30} y="33" textAnchor="middle" fontSize="18" fill={INK} style={font}>{l}</text>}
        </g>
      ))}
      {['a', 'r', 'ș', 'n', 'ă'].map((l, i) => (
        <g key={l}>
          <rect x={18 + i * 26} y="58" width="22" height="26" rx="6" fill="#fff" stroke={l === 'r' ? BLUE : '#D5DAE3'} strokeWidth="2" />
          <text x={29 + i * 26} y="77" textAnchor="middle" fontSize="15" fill={INK} style={font}>{l}</text>
        </g>
      ))}
      <circle cx="136" cy="72" r="13" fill="#E0463E" />
      <path d="M136 59 q3 -6 8 -6" fill="none" stroke="#5A3E2B" strokeWidth="2" strokeLinecap="round" />
    </>
  );
}

function Rhyme() {
  return (
    <>
      <rect x="10" y="14" width="64" height="40" rx="9" fill="#ECFDF5" stroke={GREEN} strokeWidth="2" />
      <text x="42" y="40" textAnchor="middle" fontSize="15" fill={INK} style={font}>pis<tspan fill={GREEN}>ică</tspan></text>
      <rect x="86" y="14" width="64" height="40" rx="9" fill="#ECFDF5" stroke={GREEN} strokeWidth="2" />
      <text x="118" y="40" textAnchor="middle" fontSize="15" fill={INK} style={font}>furn<tspan fill={GREEN}>ică</tspan></text>
      <rect x="10" y="62" width="64" height="34" rx="9" fill="#fff" stroke={BLUE} strokeWidth="2" />
      <text x="42" y="84" textAnchor="middle" fontSize="15" fill={INK} style={font}>tort</text>
      <rect x="86" y="62" width="64" height="34" rx="9" fill="#fff" stroke="#D5DAE3" strokeWidth="2" />
      <text x="118" y="84" textAnchor="middle" fontSize="15" fill={INK} style={font}>cort</text>
    </>
  );
}

function Memory() {
  return (
    <>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const x = 20 + (i % 3) * 42;
        const y = 8 + Math.floor(i / 3) * 48;
        if (i === 1)
          return (
            <g key={i}>
              <rect x={x} y={y} width="36" height="42" rx="7" fill="#fff" stroke={GREEN} strokeWidth="2" />
              <text x={x + 18} y={y + 29} textAnchor="middle" fontSize="20" fill={INK} style={font}>M</text>
            </g>
          );
        if (i === 5)
          return (
            <g key={i}>
              <rect x={x} y={y} width="36" height="42" rx="7" fill="#fff" stroke={GREEN} strokeWidth="2" />
              <circle cx={x + 18} cy={y + 23} r="10" fill="#E0463E" />
              <path d={`M${x + 18} ${y + 13} q2 -5 7 -5`} fill="none" stroke="#5A3E2B" strokeWidth="2" strokeLinecap="round" />
            </g>
          );
        return (
          <g key={i}>
            <rect x={x} y={y} width="36" height="42" rx="7" fill={BLUE} />
            <circle cx={x + 18} cy={y + 21} r="4" fill="#fff" opacity="0.3" />
          </g>
        );
      })}
    </>
  );
}

function Sentence() {
  return (
    <>
      {[
        [10, 46, 'Pisica', true],
        [60, 30, 'bea', true],
        [94, 44, '', false],
      ].map(([x, w, t, on], i) => (
        <g key={i}>
          <rect x={x as number} y="14" width={w as number} height="28" rx="6" fill={on ? '#ECFDF5' : '#F1F4FA'} />
          <rect x={x as number} y="38" width={w as number} height="4" rx="2" fill={on ? GREEN : LINE} />
          {t && <text x={(x as number) + (w as number) / 2} y="34" textAnchor="middle" fontSize="13" fill={INK} style={font}>{t as string}</text>}
        </g>
      ))}
      <text x="144" y="40" fontSize="22" fill={INK} style={font}>.</text>
      <rect x="52" y="62" width="56" height="30" rx="8" fill="#fff" stroke={BLUE} strokeWidth="2" />
      <text x="80" y="82" textAnchor="middle" fontSize="15" fill={INK} style={font}>lapte</text>
    </>
  );
}

function Clock() {
  return (
    <>
      <circle cx="80" cy="53" r="44" fill="#fff" stroke={INK} strokeWidth="3" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i * 30 * Math.PI) / 180;
        return <line key={i} x1={80 + 40 * Math.sin(a)} y1={53 - 40 * Math.cos(a)} x2={80 + 34 * Math.sin(a)} y2={53 - 34 * Math.cos(a)} stroke={INK} strokeWidth="2" strokeLinecap="round" />;
      })}
      <line x1="80" y1="53" x2="80" y2="25" stroke={BLUE} strokeWidth="3" strokeLinecap="round" />
      <line x1="80" y1="53" x2="98" y2="53" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <circle cx="80" cy="53" r="3.5" fill={INK} />
    </>
  );
}

function Sudoku() {
  const colors = ['#E0463E', '#F4C430', '#7CB342', '#7E57C2'];
  const grid = [0, 1, 2, 3, 2, 3, -1, 1, 1, -1, 3, 2, 3, 2, 1, -1];
  return (
    <>
      <rect x="38" y="5" width="84" height="96" rx="6" fill="#fff" stroke={INK} strokeWidth="2.5" />
      {grid.map((v, i) => {
        const cx = 48.5 + (i % 4) * 21;
        const cy = 17 + Math.floor(i / 4) * 24;
        return v < 0 ? <rect key={i} x={cx - 8} y={cy - 8} width="16" height="16" rx="4" fill="none" stroke={i === 6 ? BLUE : '#D5DAE3'} strokeWidth="2" /> : <circle key={i} cx={cx} cy={cy} r="7" fill={colors[v]} />;
      })}
      <line x1="80" y1="5" x2="80" y2="101" stroke={INK} strokeWidth="2" />
      <line x1="38" y1="53" x2="122" y2="53" stroke={INK} strokeWidth="2" />
    </>
  );
}

const THUMBS: Record<GameSlug, () => React.JSX.Element> = {
  traseaza: Trace,
  silabe: Syllables,
  vocale: Vowels,
  intrusul: Odd,
  desparte: Split,
  scrie: Spell,
  rime: Rhyme,
  memorie: Memory,
  propozitia: Sentence,
  ceasul: Clock,
  sudoku: Sudoku,
};

export function GameThumb({ slug }: { slug: GameSlug }) {
  const Thumb = THUMBS[slug];
  return (
    <svg viewBox="0 0 160 106" className="block h-auto w-full" aria-hidden>
      <Thumb />
    </svg>
  );
}
