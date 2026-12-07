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

export function GameThumb({ slug }: { slug: GameSlug }) {
  return (
    <svg viewBox="0 0 160 106" className="block h-auto w-full" aria-hidden>
      {slug === 'traseaza' ? <Trace /> : slug === 'silabe' ? <Syllables /> : slug === 'vocale' ? <Vowels /> : <Odd />}
    </svg>
  );
}
