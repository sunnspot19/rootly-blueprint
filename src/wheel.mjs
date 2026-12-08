// Draws the hero chart wheel as SVG: zodiac ring, gate numbers, activations, bodygraph centre.
import { GATE_WHEEL, CHANNELS } from '../engine/chart.mjs';

const SIGN_GLYPHS = ['♈','♉','♊','♋','♌','♍','♎','♏','♐','♑','♒','♓'].map((g) => g + '\uFE0E');
const GATE_START = 358.25;
const GATE_SIZE = 360 / 64;

const CENTER_GATES = {
  Head: [64,61,63], Ajna: [47,24,4,17,43,11], Throat: [62,23,56,35,12,45,33,8,31,20,16],
  G: [1,13,25,46,2,15,10,7], Heart: [21,40,26,51], Spleen: [48,57,44,50,32,28,18],
  SolarPlexus: [36,22,37,6,49,55,30], Sacral: [5,14,29,59,9,3,42,27,34], Root: [53,60,52,19,39,41,58,38,54],
};
const gateCenter = {};
for (const [c, gs] of Object.entries(CENTER_GATES)) gs.forEach((g) => (gateCenter[g] = c));

// centre layout in a 200 x 400 box around (0,0)
const LAYOUT = {
  Head:        { x: 0,   y: -150, shape: 'triUp',   s: 17 },
  Ajna:        { x: 0,   y: -108, shape: 'triDown', s: 17 },
  Throat:      { x: 0,   y: -62,  shape: 'square',  s: 17 },
  G:           { x: 0,   y: -10,  shape: 'diamond', s: 20 },
  Heart:       { x: 44,  y: 10,   shape: 'triUp',   s: 11 },
  Spleen:      { x: -58, y: 40,   shape: 'triRight',s: 18 },
  SolarPlexus: { x: 58,  y: 40,   shape: 'triLeft', s: 18 },
  Sacral:      { x: 0,   y: 48,   shape: 'square',  s: 17 },
  Root:        { x: 0,   y: 100,  shape: 'square',  s: 17 },
};

const f = (n) => n.toFixed(2);

function shapePath(shape, x, y, s) {
  switch (shape) {
    case 'square': return `M${f(x - s)},${f(y - s)}H${f(x + s)}V${f(y + s)}H${f(x - s)}Z`;
    case 'diamond': return `M${f(x)},${f(y - s * 1.1)}L${f(x + s * 1.1)},${f(y)}L${f(x)},${f(y + s * 1.1)}L${f(x - s * 1.1)},${f(y)}Z`;
    case 'triUp': return `M${f(x)},${f(y - s)}L${f(x + s * 1.1)},${f(y + s * 0.8)}L${f(x - s * 1.1)},${f(y + s * 0.8)}Z`;
    case 'triDown': return `M${f(x)},${f(y + s)}L${f(x + s * 1.1)},${f(y - s * 0.8)}L${f(x - s * 1.1)},${f(y - s * 0.8)}Z`;
    case 'triRight': return `M${f(x + s)},${f(y)}L${f(x - s * 0.8)},${f(y - s * 1.1)}L${f(x - s * 0.8)},${f(y + s * 1.1)}Z`;
    case 'triLeft': return `M${f(x - s)},${f(y)}L${f(x + s * 0.8)},${f(y - s * 1.1)}L${f(x + s * 0.8)},${f(y + s * 1.1)}Z`;
    default: return '';
  }
}

export function renderWheel(chart, { size = 640 } = {}) {
  const cx = 0, cy = 0;
  const R = 300;            // outer ring
  const Rnum = 276;         // gate numbers
  const Rdot = 252;         // activation dots
  const Rsign = 214;        // zodiac glyphs
  const asc = chart.astrology.ascLon ?? 0;
  const hd = chart.humanDesign;

  const phi = (lon) => ((180 + (lon - asc)) * Math.PI) / 180;
  const pt = (lon, r) => [cx + r * Math.cos(phi(lon)), cy + r * Math.sin(phi(lon))];
  const gateLon = (idx) => GATE_START + idx * GATE_SIZE + GATE_SIZE / 2;

  const defined = new Set(hd.definedCenters);
  const personalityGates = new Set(Object.values(hd.personality).map((a) => a.gate));
  const designGates = new Set(Object.values(hd.design).map((a) => a.gate));

  let svg = `<svg viewBox="-330 -330 660 660" width="${size}" height="${size}" role="img" aria-label="Your birth chart: outer ring is your astrology, the numbers are your 64 gates, the centre is your Human Design bodygraph" xmlns="http://www.w3.org/2000/svg">`;
  svg += `<defs>
    <radialGradient id="wg" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#2c3f33" stop-opacity="0.9"/><stop offset="100%" stop-color="#1C2B22" stop-opacity="0"/></radialGradient>
    <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>`;
  svg += `<circle r="${R + 12}" fill="url(#wg)"/>`;
  svg += `<circle r="${R}" fill="none" stroke="#F7F5F0" stroke-opacity=".55" stroke-width="1"/>`;
  svg += `<circle r="${Rdot - 12}" fill="none" stroke="#8FAF82" stroke-opacity=".18" stroke-dasharray="1 5"/>`;

  // sign dividers + glyphs
  for (let i = 0; i < 12; i++) {
    const [x1, y1] = pt(i * 30, Rdot - 12);
    const [x2, y2] = pt(i * 30, R);
    svg += `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="#F7F5F0" stroke-opacity=".12"/>`;
    const [gx, gy] = pt(i * 30 + 15, Rsign);
    svg += `<text x="${f(gx)}" y="${f(gy)}" fill="#F7F5F0" fill-opacity=".5" font-size="17" text-anchor="middle" dominant-baseline="central">${SIGN_GLYPHS[i]}</text>`;
  }

  // ticks and gate numbers
  GATE_WHEEL.forEach((g, idx) => {
    const lon = gateLon(idx);
    const active = personalityGates.has(g) || designGates.has(g);
    const [nx, ny] = pt(lon, Rnum);
    svg += `<text x="${f(nx)}" y="${f(ny)}" fill="#F7F5F0" fill-opacity="${active ? 0.95 : 0.3}" font-size="${active ? 11 : 9}" font-weight="${active ? 600 : 400}" text-anchor="middle" dominant-baseline="central">${g}</text>`;
  });

  // centres: channels first
  const cpos = (c) => [cx + LAYOUT[c].x, cy + LAYOUT[c].y];
  hd.channels.forEach(([a, b]) => {
    const [x1, y1] = cpos(gateCenter[a]);
    const [x2, y2] = cpos(gateCenter[b]);
    svg += `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="#C8A55A" stroke-width="3.5" stroke-linecap="round" opacity=".95"/>`;
  });

  // activation curves from dots to their centre
  const activations = [];
  Object.values(hd.personality).forEach((a) => activations.push({ gate: a.gate, side: 'p' }));
  Object.values(hd.design).forEach((a) => activations.push({ gate: a.gate, side: 'd' }));
  const seen = new Set();
  activations.forEach(({ gate, side }) => {
    const idx = GATE_WHEEL.indexOf(gate);
    const [dx, dy] = pt(gateLon(idx), Rdot);
    const [tx, ty] = cpos(gateCenter[gate]);
    const col = side === 'd' ? '#C8A55A' : '#F7F5F0';
    const key = gate + side;
    if (seen.has(key)) return;
    seen.add(key);
    svg += `<path d="M${f(dx)},${f(dy)} Q${f((dx + tx) / 2 * 0.35)},${f((dy + ty) / 2 * 0.35)} ${f(tx)},${f(ty)}" fill="none" stroke="${col}" stroke-opacity=".28" stroke-width="1"/>`;
  });

  // centre shapes
  Object.keys(LAYOUT).forEach((c) => {
    const { x, y, shape, s } = LAYOUT[c];
    const on = defined.has(c);
    svg += `<path d="${shapePath(shape, cx + x, cy + y, s)}" fill="${on ? '#C8A55A' : '#1C2B22'}" stroke="${on ? '#E6CE8E' : '#F7F5F0'}" stroke-opacity="${on ? 1 : 0.8}" stroke-width="1.3" ${on ? 'filter="url(#glow)"' : ''}/>`;
  });

  // activation dots (on top)
  const dot = (gate, side) => {
    const idx = GATE_WHEEL.indexOf(gate);
    const [x, y] = pt(gateLon(idx), Rdot);
    const col = side === 'd' ? '#C8A55A' : '#F7F5F0';
    return `<circle cx="${f(x)}" cy="${f(y)}" r="4.6" fill="${col}" filter="url(#glow)"/>`;
  };
  Object.values(hd.personality).forEach((a) => (svg += dot(a.gate, 'p')));
  Object.values(hd.design).forEach((a) => (svg += dot(a.gate, 'd')));

  // ascendant line + label
  if (chart.astrology.ascLon != null && !chart.timeUnknown) {
    svg += `<line x1="${-R}" y1="0" x2="${-Rdot + 40}" y2="0" stroke="#C8A55A" stroke-dasharray="4 4" stroke-opacity=".8"/>`;
    svg += `<text x="${-R + 30}" y="-9" fill="#C8A55A" font-size="11" letter-spacing="1.5">AC</text>`;
  }
  svg += `</svg>`;
  return svg;
}
