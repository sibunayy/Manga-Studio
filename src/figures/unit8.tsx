import type { ReactNode } from 'react';
import type { Stage } from './lessons';
import { C, Label, Line, Marker, SphereGeom } from './kit';
import { norm, path, rad, type P2, type V3, type View } from './geom';

/* ------------------------------------------------------------------ unit 8: colour */

const GREY_FILTER = (
  <filter id="u8-grey">
    <feColorMatrix type="saturate" values="0" />
  </filter>
);

const hue = (i: number, l = 56, s = 72) => `hsl(${i * 30} ${s}% ${l}%)`;

/* ---- colour wheel */

const WC: P2 = [160, 92];
const WR = 66;
const WRI = 30;

function polar(a: number, r: number): P2 {
  return [WC[0] + r * Math.cos(rad(a)), WC[1] + r * Math.sin(rad(a))];
}

function Wedge({ i, ring }: { i: number; ring?: boolean }) {
  const a0 = -105 + i * 30;
  const a1 = a0 + 30;
  const d = `M${path([polar(a0, WRI)]).slice(1)}L${path([polar(a0, WR)]).slice(1)}A${WR} ${WR} 0 0 1 ${polar(a1, WR).join(' ')}L${polar(a1, WRI).join(' ')}A${WRI} ${WRI} 0 0 0 ${polar(a0, WRI).join(' ')}Z`;
  return <path d={d} fill={hue(i)} stroke={ring ? C.ink : C.paper} strokeWidth={ring ? 3 : 1.5} strokeLinejoin="round" />;
}

const mid = (i: number, r: number): P2 => polar(-90 + i * 30, r);
const BASE = 8;
const COMP = 2;
const NEIGH = [7, 9];

function Wheel({ ring }: { ring: number[] }) {
  return <g>{Array.from({ length: 12 }, (_, i) => <Wedge key={i} i={i} />)}{ring.map((i) => <Wedge key={`r${i}`} i={i} ring />)}</g>;
}

/** u8-l1: colour harmony. */
function colourHarmony(s: Stage): ReactNode {
  const swatch = (x: number, c: string, w: number, name: string) => (
    <g key={name}><rect x={x} y={150} width={w} height={26} rx={5} fill={c} /><Label x={x + w / 2} y={192} text={name} size={10} /></g>
  );
  if (s === 1) return <g><Wheel ring={[BASE]} /><Label x={160} y={190} text="pick one base hue" /></g>;
  if (s === 2) {
    const a = mid(BASE, WR - 18);
    const b = mid(COMP, WR - 18);
    return <g><Wheel ring={[BASE, COMP]} /><Line d={path([a, b])} color={C.ink} w={2.6} dash="6 5" /><Label x={160} y={190} text="the hue opposite is its complement" /></g>;
  }
  if (s === 3) return <g><Wheel ring={[BASE, ...NEIGH]} /><Label x={160} y={190} text="the two next to it are analogous" /></g>;
  if (s === 4) {
    return (
      <g>
        <rect x={40} y={26} width={240} height={110} rx={10} fill={hue(BASE, 72, 62)} />
        <circle cx={206} cy={70} r={26} fill={hue(BASE + 1, 50, 66)} />
        <rect x={58} y={96} width={90} height={22} rx={4} fill={hue(BASE - 1, 40, 62)} />
        <circle cx={92} cy={58} r={10} fill={hue(COMP, 60, 84)} />
        {swatch(60, hue(BASE, 72, 62), 60, 'dominant')}
        {swatch(130, hue(BASE + 1, 50, 66), 60, 'support')}
        {swatch(200, hue(COMP, 60, 84), 60, 'accent')}
      </g>
    );
  }
  const base = mid(BASE, WR - 14);
  const comp = mid(COMP, WR - 14);
  const neigh = mid(NEIGH[1], WR - 14);
  return (
    <g>
      <Wheel ring={[BASE, COMP, ...NEIGH]} />
      <rect x={236} y={120} width={62} height={44} rx={6} fill={hue(BASE, 72, 62)} />
      <rect x={252} y={134} width={30} height={30} rx={4} fill={hue(COMP, 60, 84)} />
      <Marker n={1} x={40} y={40} tx={base[0]} ty={base[1]} />
      <Marker n={2} x={254} y={30} tx={comp[0]} ty={comp[1]} />
      <Marker n={3} x={40} y={160} tx={neigh[0]} ty={neigh[1]} />
      <Marker n={4} x={266} y={186} tx={266} ty={150} />
    </g>
  );
}

/* ---- value under colour */

const RED = '#FA6E6E';
const GREEN = '#4FA34F';

function Swatch({ x, y, c, w = 64, h = 56, grey }: { x: number; y: number; c: string; w?: number; h?: number; grey?: boolean }) {
  return <rect x={x} y={y} width={w} height={h} rx={8} fill={c} filter={grey ? 'url(#u8-grey)' : undefined} />;
}

const LV: View = { yaw: 0, pitch: rad(22), D: null, s: 44, cx: 90, cy: 76 };
const LIGHT: V3 = norm([-0.55, 0.62, 0.56]);

function ShadedBall({ cx, grey }: { cx: number; grey?: boolean }) {
  const v: View = { ...LV, cx };
  const sg = new SphereGeom([0, 0, 0], 1, v);
  const c = sg.center;
  return (
    <g filter={grey ? 'url(#u8-grey)' : undefined}>
      <circle cx={c[0]} cy={c[1]} r={sg.radius} fill="#5B9BEA" />
      <path d={sg.shadowSide(LIGHT, 0.05)} fill="#2E56A8" />
      <path d={sg.band(LIGHT, -0.32, 0)} fill="#1F3A7A" />
      <circle cx={c[0]} cy={c[1]} r={sg.radius} fill="none" stroke={C.ink} strokeWidth={2.4} />
    </g>
  );
}

/** u8-l2: value under colour. */
function valueUnderColour(s: Stage): ReactNode {
  const cap = (t: string) => <Label x={160} y={192} text={t} />;
  if (s === 1) return <g>{GREY_FILTER}<Swatch x={60} y={50} c={RED} w={92} h={72} /><Swatch x={168} y={50} c={GREEN} w={92} h={72} />{cap('two hues')}</g>;
  if (s === 2) {
    return (
      <g>
        {GREY_FILTER}
        <Swatch x={60} y={26} c={RED} w={92} h={56} /><Swatch x={168} y={26} c={GREEN} w={92} h={56} />
        <Swatch x={60} y={96} c={RED} w={92} h={56} grey /><Swatch x={168} y={96} c={GREEN} w={92} h={56} grey />
        {cap('in greyscale they look the same, so change one')}
      </g>
    );
  }
  const lights = ['#F6B7B7', '#E25A5A', '#8E1F1F'];
  if (s === 3) {
    return (
      <g>
        {GREY_FILTER}
        {lights.map((c, i) => <Swatch key={i} x={34 + i * 94} y={26} c={c} w={84} h={56} />)}
        {lights.map((c, i) => <Swatch key={`g${i}`} x={34 + i * 94} y={96} c={c} w={84} h={56} grey />)}
        {cap('one hue, three clear values')}
      </g>
    );
  }
  if (s === 4) return <g>{GREY_FILTER}<ShadedBall cx={100} /><ShadedBall cx={220} grey /><Label x={100} y={158} text="colour" /><Label x={220} y={158} text="greyscale" />{cap('light and shadow still read')}</g>;
  return (
    <g>
      {GREY_FILTER}
      <Swatch x={30} y={30} c={RED} w={64} h={46} /><Swatch x={104} y={30} c={GREEN} w={64} h={46} />
      <Swatch x={30} y={88} c={RED} w={64} h={46} grey /><Swatch x={104} y={88} c={GREEN} w={64} h={46} grey />
      <ShadedBall cx={248} />
      <Marker n={1} x={67} y={160} tx={67} ty={110} />
      <Marker n={2} x={136} y={160} tx={136} ty={110} />
      <Marker n={3} x={196} y={34} tx={226} ty={56} />
      <Marker n={4} x={284} y={150} tx={264} ty={114} />
    </g>
  );
}

/* ---- cel shading */

const CV: View = { yaw: 0, pitch: rad(22), D: null, s: 58, cx: 160, cy: 92 };
const BASE_C = '#E8834A';
const SHADOW_C = '#B5502F';

function CelBall({ shadow, highlight, terminator }: { shadow?: boolean; highlight?: boolean; terminator?: boolean }) {
  const sg = new SphereGeom([0, 0, 0], 1, CV);
  const c = sg.center;
  const R = sg.radius;
  const hl = sg.at(norm([-0.5, 0.62, 0.6]));
  const term = sg.contour(LIGHT, 0.05);
  return (
    <g>
      <circle cx={c[0]} cy={c[1]} r={R} fill={BASE_C} />
      {shadow && <path d={sg.shadowSide(LIGHT, 0.05)} fill={SHADOW_C} />}
      {highlight && <ellipse cx={hl[0]} cy={hl[1]} rx={9} ry={6} transform={`rotate(-35 ${hl[0]} ${hl[1]})`} fill="#FFF3DD" />}
      {terminator && <Line d={term.solid} color={C.ink} w={2.4} dash="6 5" />}
      <circle cx={c[0]} cy={c[1]} r={R} fill="none" stroke={C.ink} strokeWidth={3} />
    </g>
  );
}

/** u8-l3: cel shading. */
function celShading(s: Stage): ReactNode {
  const cap = (t: string) => <Label x={160} y={190} text={t} />;
  if (s === 1) return <g><CelBall />{cap('one flat base colour')}</g>;
  if (s === 2) return <g><CelBall terminator /><Label x={44} y={30} text="light" anchor="start" color={C.hint} size={12} /><Line d={path([[44, 38], [82, 66]])} color={C.hint} w={3} arrow />{cap('where the surface turns from the light')}</g>;
  if (s === 3) return <g><CelBall shadow />{cap('a hard-edged shadow shape, one step darker')}</g>;
  if (s === 4) return <g><CelBall shadow highlight />{cap('one small highlight on the lit side')}</g>;
  const sg = new SphereGeom([0, 0, 0], 1, CV);
  const lit = sg.at(norm([-0.1, 0.1, 0.99]));
  const edge = sg.at(norm([0.2, -0.3, 0.93]));
  const hl = sg.at(norm([-0.5, 0.62, 0.6]));
  const sh = sg.at(norm([0.75, -0.35, 0.5]));
  return (
    <g>
      <CelBall shadow highlight />
      <Marker n={1} x={46} y={110} tx={lit[0]} ty={lit[1]} />
      <Marker n={2} x={262} y={150} tx={edge[0] + 8} ty={edge[1] + 8} />
      <Marker n={3} x={60} y={34} tx={hl[0]} ty={hl[1]} />
      <Marker n={4} x={276} y={64} tx={sh[0]} ty={sh[1]} />
    </g>
  );
}

/* ---- character palette */

const PAL = { skin: '#F2C7A5', hair: '#3B2A5C', top: '#3A6FB0', bottom: '#2B4A78', accent: '#F2B134', outline: C.ink };

function Chip({ x, y, c, name }: { x: number; y: number; c: string; name: string }) {
  return (
    <g>
      <rect x={x} y={y} width={40} height={26} rx={6} fill={c} stroke="#8A8E9A" strokeWidth={1} />
      <Label x={x + 20} y={y + 40} text={name} size={9.5} />
    </g>
  );
}

function Character({ x, y, parts }: { x: number; y: number; parts: ('head' | 'clothes' | 'accent')[] }) {
  const has = (p: string) => (parts as string[]).includes(p);
  return (
    <g transform={`translate(${x} ${y})`}>
      {has('clothes') && (
        <g stroke={PAL.outline} strokeWidth={2.4} strokeLinejoin="round">
          <rect x={-8} y={52} width={7} height={40} rx={3} fill={PAL.bottom} />
          <rect x={1} y={52} width={7} height={40} rx={3} fill={PAL.bottom} />
          <path d="M-14 24H14L16 56H-16Z" fill={PAL.top} />
          <rect x={-22} y={26} width={7} height={28} rx={3} fill={PAL.top} />
          <rect x={15} y={26} width={7} height={28} rx={3} fill={PAL.top} />
        </g>
      )}
      {has('accent') && <rect x={-15} y={46} width={30} height={6} fill={PAL.accent} stroke={PAL.outline} strokeWidth={1.8} />}
      {has('head') && (
        <g stroke={PAL.outline} strokeWidth={2.4} strokeLinejoin="round">
          <circle cx={0} cy={10} r={14} fill={PAL.skin} />
          <path d="M-15 8C-15-8 15-8 15 8C8 2 -6 2 -15 8Z" fill={PAL.hair} />
        </g>
      )}
    </g>
  );
}

/** u8-l4: a limited character palette. */
function characterPalette(s: Stage): ReactNode {
  const base = { x: 160, y: 80 };
  const chips = (n: number) => [
    { c: PAL.skin, name: 'skin' }, { c: PAL.hair, name: 'hair' }, { c: PAL.top, name: 'top' }, { c: PAL.bottom, name: 'bottom' }, { c: PAL.accent, name: 'accent' },
  ].slice(0, n).map((p, i, a) => <Chip key={p.name} x={160 - (a.length * 48) / 2 + 4 + i * 48} y={18} c={p.c} name={p.name} />);
  if (s === 1) return <g><g>{chips(2)}</g><Character {...base} parts={['head']} /></g>;
  if (s === 2) return <g><g>{chips(4)}</g><Character {...base} parts={['head', 'clothes']} /></g>;
  if (s === 3) return <g><g>{chips(5)}</g><Character {...base} parts={['head', 'clothes', 'accent']} /></g>;
  if (s === 4) {
    return (
      <g>
        {GREY_FILTER}
        <Character x={110} y={56} parts={['head', 'clothes', 'accent']} />
        <g filter="url(#u8-grey)"><Character x={210} y={56} parts={['head', 'clothes', 'accent']} /></g>
        <Label x={110} y={176} text="colour" /><Label x={210} y={176} text="greyscale" />
      </g>
    );
  }
  return (
    <g>
      {GREY_FILTER}
      <g>{chips(5)}</g>
      <Character x={150} y={88} parts={['head', 'clothes', 'accent']} />
      <g filter="url(#u8-grey)"><Character x={250} y={88} parts={['head', 'clothes', 'accent']} /></g>
      <Marker n={1} x={30} y={86} tx={150} ty={98} />
      <Marker n={2} x={30} y={146} tx={140} ty={128} />
      <Marker n={3} x={196} y={146} tx={160} ty={134} />
      <Marker n={4} x={290} y={160} tx={252} ty={126} />
    </g>
  );
}

export const UNIT8_SCENES: Record<string, (s: Stage) => ReactNode> = {
  'u8-l1': colourHarmony,
  'u8-l2': valueUnderColour,
  'u8-l3': celShading,
  'u8-l4': characterPalette,
};
