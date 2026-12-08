// Chart engine: astrology placements, Human Design (gates, channels, type, authority, profile), Gene Keys.
// Runs in node and in the browser (bundled). Uses astronomy-engine for planet positions.
import * as Astronomy from 'astronomy-engine';

const DEG = Math.PI / 180;
const norm = (x) => ((x % 360) + 360) % 360;

// Gate wheel, starting at 0 deg Aries. Gate 25 starts at 28d15m Pisces (358.25).
export const GATE_WHEEL = [25,17,21,51,42,3,27,24,2,23,8,20,16,35,45,12,15,52,39,53,62,56,31,33,7,4,29,59,40,64,47,6,46,18,48,57,32,50,28,44,1,43,14,34,9,5,26,11,10,58,38,54,61,60,41,19,13,49,30,55,37,63,22,36];
const GATE_START = 358.25;
const GATE_SIZE = 360 / 64;
const LINE_SIZE = GATE_SIZE / 6;

export function gateAt(lon) {
  const x = norm(lon - GATE_START);
  const idx = Math.floor(x / GATE_SIZE);
  const line = Math.floor((x - idx * GATE_SIZE) / LINE_SIZE) + 1;
  return { gate: GATE_WHEEL[idx], line, idx };
}

export const SIGNS = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
export const signOf = (lon) => SIGNS[Math.floor(norm(lon) / 30)];

const CENTERS = {
  Head: [64,61,63],
  Ajna: [47,24,4,17,43,11],
  Throat: [62,23,56,35,12,45,33,8,31,20,16],
  G: [1,13,25,46,2,15,10,7],
  Heart: [21,40,26,51],
  Spleen: [48,57,44,50,32,28,18],
  SolarPlexus: [36,22,37,6,49,55,30],
  Sacral: [5,14,29,59,9,3,42,27,34],
  Root: [53,60,52,19,39,41,58,38,54],
};
const GATE_CENTER = {};
for (const [c, gs] of Object.entries(CENTERS)) gs.forEach((g) => (GATE_CENTER[g] = c));

export const CHANNELS = [
  [1,8],[2,14],[3,60],[4,63],[5,15],[6,59],[7,31],[9,52],[10,20],[10,34],[10,57],[11,56],
  [12,22],[13,33],[16,48],[17,62],[18,58],[19,49],[20,34],[20,57],[21,45],[23,43],[24,61],
  [25,51],[26,44],[27,50],[28,38],[29,46],[30,41],[32,54],[35,36],[37,40],[39,55],[42,53],
  [47,64],[34,57],
];

const MOTORS = ['Sacral', 'Heart', 'SolarPlexus', 'Root'];

// ---- positions ----
function eclipticLon(body, time) {
  const vec = body === 'Moon' ? Astronomy.GeoMoon(time) : Astronomy.GeoVector(body, time, true);
  const rot = Astronomy.Rotation_EQJ_ECT(time);
  const ect = Astronomy.RotateVector(rot, vec);
  return norm(Astronomy.SphereFromVector(ect).lon);
}

// True lunar node (Meeus mean node + main periodic terms)
function trueNode(date) {
  const jd = date.getTime() / 86400000 + 2440587.5;
  const T = (jd - 2451545.0) / 36525;
  const D = norm(297.8501921 + 445267.1114034 * T);
  const M = norm(357.5291092 + 35999.0502909 * T);
  const Mp = norm(134.9633964 + 477198.8675055 * T);
  const F = norm(93.2720950 + 483202.0175233 * T);
  const omega = 125.0445479 - 1934.1362891 * T;
  const s = (x) => Math.sin(x * DEG);
  return norm(omega - 1.4979 * s(2 * (D - F)) - 0.15 * s(M) - 0.1226 * s(2 * D) + 0.1176 * s(2 * F) - 0.0801 * s(2 * (Mp - F)));
}

export function positions(date) {
  const time = Astronomy.MakeTime(date);
  const p = {};
  p.Sun = eclipticLon('Sun', time);
  p.Earth = norm(p.Sun + 180);
  p.Moon = eclipticLon('Moon', time);
  p.NorthNode = trueNode(date);
  p.SouthNode = norm(p.NorthNode + 180);
  for (const b of ['Mercury','Venus','Mars','Jupiter','Saturn','Uranus','Neptune','Pluto']) p[b] = eclipticLon(b, time);
  return p;
}

// Design moment: the instant the Sun was exactly 88 degrees of arc earlier in the zodiac
export function designDate(birth) {
  const target = norm(positions(birth).Sun - 88);
  const sunLon = (d) => eclipticLon('Sun', Astronomy.MakeTime(d));
  let lo = birth.getTime() - 100 * 86400000;
  let hi = birth.getTime() - 80 * 86400000;
  const diff = (t) => { const d = norm(sunLon(new Date(t)) - target); return d > 180 ? d - 360 : d; };
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (diff(mid) > 0) hi = mid; else lo = mid;
  }
  return new Date((lo + hi) / 2);
}

export function ascendant(date, lat, lng) {
  const time = Astronomy.MakeTime(date);
  const gast = Astronomy.SiderealTime(time); // hours
  const ramc = norm(gast * 15 + lng) * DEG;
  const eps = Astronomy.e_tilt(time).tobl * DEG;
  const phi = lat * DEG;
  const asc = Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(eps) + Math.tan(phi) * Math.sin(eps)));
  return norm(asc / DEG);
}

// ---- Human Design ----
function activations(pos) {
  const out = {};
  for (const [name, lon] of Object.entries(pos)) out[name] = gateAt(lon);
  return out;
}

function analyse(personality, design) {
  const gates = new Set();
  Object.values(personality).forEach((a) => gates.add(a.gate));
  Object.values(design).forEach((a) => gates.add(a.gate));
  const channels = CHANNELS.filter(([a, b]) => gates.has(a) && gates.has(b));
  const defined = new Set();
  channels.forEach(([a, b]) => { defined.add(GATE_CENTER[a]); defined.add(GATE_CENTER[b]); });

  // graph of defined centers
  const adj = {};
  channels.forEach(([a, b]) => {
    const ca = GATE_CENTER[a], cb = GATE_CENTER[b];
    (adj[ca] = adj[ca] || new Set()).add(cb);
    (adj[cb] = adj[cb] || new Set()).add(ca);
  });
  const reach = (start) => {
    const seen = new Set([start]);
    const stack = [start];
    while (stack.length) {
      const c = stack.pop();
      (adj[c] || []).forEach((n) => { if (!seen.has(n)) { seen.add(n); stack.push(n); } });
    }
    return seen;
  };
  const throatMotor = defined.has('Throat') && [...reach('Throat')].some((c) => MOTORS.includes(c));

  let type;
  if (channels.length === 0) type = 'Reflector';
  else if (defined.has('Sacral')) type = throatMotor ? 'Manifesting Generator' : 'Generator';
  else if (throatMotor) type = 'Manifestor';
  else type = 'Projector';

  let authority;
  if (type === 'Reflector') authority = 'Lunar';
  else if (defined.has('SolarPlexus')) authority = 'Emotional';
  else if (defined.has('Sacral')) authority = 'Sacral';
  else if (defined.has('Spleen')) authority = 'Splenic';
  else if (defined.has('Heart')) authority = type === 'Manifestor' ? 'Ego manifested' : 'Ego projected';
  else if (defined.has('G') && defined.has('Throat') && reach('G').has('Throat')) authority = 'Self-projected';
  else authority = 'Mental / environmental';

  // definition: number of separate connected groups of defined centers
  const groups = [];
  const left = new Set(defined);
  while (left.size) {
    const g = reach([...left][0]);
    groups.push([...g].filter((c) => defined.has(c)));
    g.forEach((c) => left.delete(c));
  }
  const definition = ['None', 'Single', 'Split', 'Triple split', 'Quadruple split'][groups.length] || 'None';
  const allCenters = Object.keys(CENTERS);
  const activeCenters = new Set([...gates].map((g) => GATE_CENTER[g]));
  const openCenters = allCenters.filter((c) => !defined.has(c));
  const completelyOpenCenters = openCenters.filter((c) => !activeCenters.has(c));
  const hangingGates = [...gates].filter((g) => !channels.some(([a, b]) => a === g || b === g)).sort((a, b) => a - b);

  return { gates: [...gates].sort((a, b) => a - b), channels, definedCenters: [...defined], openCenters, completelyOpenCenters, hangingGates, definition, type, authority };
}

export function humanDesign(birth) {
  const dDate = designDate(birth);
  const personality = activations(positions(birth));
  const design = activations(positions(dDate));
  const base = analyse(personality, design);
  const profile = `${personality.Sun.line}/${design.Sun.line}`;
  return { ...base, profile, personality, design, designDate: dDate };
}

// ---- Gene Keys: golden path from Human Design sun/earth gates ----
export function geneKeys(hd) {
  return {
    lifesWork: hd.personality.Sun.gate,
    evolution: hd.personality.Earth.gate,
    radiance: hd.design.Sun.gate,
    purpose: hd.design.Earth.gate,
  };
}

// ---- Chiron and Ceres: daily table generated offline with the Swiss Ephemeris (1900-2050) ----
// Hygiea is not included yet: its Swiss Ephemeris file (se00010s.se1) has not been supplied.
let MINOR = null;
const MINOR_START = Date.UTC(1900, 0, 1);
export function setMinorTable(buf) { MINOR = new Uint16Array(buf.buffer ? buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) : buf); }
export function minorPositions(date) {
  if (!MINOR) return null;
  const x = (date.getTime() - MINOR_START) / 86400000;
  const i = Math.floor(x), f = x - i;
  if (i < 0 || (i + 1) * 2 + 1 >= MINOR.length) return null;
  const out = {};
  ['Chiron', 'Ceres'].forEach((name, k) => {
    const a = MINOR[i * 2 + k] / 65536 * 360, b0 = MINOR[(i + 1) * 2 + k] / 65536 * 360;
    let d = b0 - a; if (d > 180) d -= 360; if (d < -180) d += 360;
    out[name] = { lon: norm(a + d * f), retrograde: d < 0 };
  });
  return out;
}

// ---- Incarnation Cross geometry and Variables (calculated; names and definitions come from approved tables) ----
const RIGHT = ['1/3', '1/4', '2/4', '2/5', '3/5', '3/6', '4/6'], LEFT = ['5/1', '5/2', '6/2', '6/3'];
export function crossGeometry(hd) {
  const angle = RIGHT.includes(hd.profile) ? 'Right Angle' : LEFT.includes(hd.profile) ? 'Left Angle' : hd.profile === '4/1' ? 'Juxtaposition' : null;
  return { angle, gates: [hd.personality.Sun.gate, hd.personality.Earth.gate, hd.design.Sun.gate, hd.design.Earth.gate], profile: hd.profile };
}
// color/tone/base from position inside a line: 6 colors per line, 6 tones per color, 5 bases per tone
export function subLine(lon) {
  const x = norm(lon - GATE_START);
  const inLine = (x % GATE_SIZE) % LINE_SIZE;
  const color = Math.floor(inLine / (LINE_SIZE / 6)) + 1;
  const inColor = inLine % (LINE_SIZE / 6);
  const tone = Math.floor(inColor / (LINE_SIZE / 36)) + 1;
  const base = Math.floor((inColor % (LINE_SIZE / 36)) / (LINE_SIZE / 180)) + 1;
  return { color, tone, base, arrow: tone <= 3 ? 'left' : 'right' };
}
export function variables(pos, dpos) {
  const v = (lon) => subLine(lon);
  return {
    determination: { ...v(dpos.Sun), source: 'Design Sun' },
    environment: { ...v(dpos.NorthNode), source: 'Design North Node' },
    perspective: { ...v(pos.NorthNode), source: 'Personality North Node' },
    motivation: { ...v(pos.Sun), source: 'Personality Sun' },
  };
}

// ---- houses, angles, aspects (Whole Sign by default) ----
const RULERS = { Aries: 'Mars', Taurus: 'Venus', Gemini: 'Mercury', Cancer: 'Moon', Leo: 'Sun', Virgo: 'Mercury', Libra: 'Venus', Scorpio: 'Mars', Sagittarius: 'Jupiter', Capricorn: 'Saturn', Aquarius: 'Saturn', Pisces: 'Jupiter' };

export function midheaven(date, lng) {
  const time = Astronomy.MakeTime(date);
  const ramc = norm(Astronomy.SiderealTime(time) * 15 + lng) * DEG;
  const eps = Astronomy.e_tilt(time).tobl * DEG;
  return norm(Math.atan2(Math.sin(ramc), Math.cos(ramc) * Math.cos(eps)) / DEG);
}

const BODIES = ['Sun','Moon','Mercury','Venus','Mars','Jupiter','Saturn','Uranus','Neptune','Pluto','NorthNode'];
const ASPECTS = [['conjunction', 0, 8], ['sextile', 60, 5], ['square', 90, 7], ['trine', 120, 7], ['opposition', 180, 8]];

export function aspects(pos) {
  const out = [];
  for (let i = 0; i < BODIES.length; i++) for (let j = i + 1; j < BODIES.length; j++) {
    const a = BODIES[i], b = BODIES[j];
    let d = Math.abs(norm(pos[a] - pos[b])); if (d > 180) d = 360 - d;
    for (const [type, angle, orb] of ASPECTS) {
      const o = Math.abs(d - angle);
      if (o <= orb) { out.push({ a, b, type, orb: Math.round(o * 10) / 10 }); break; }
    }
  }
  return out;
}

export function retrograde(date) {
  const t = Astronomy.MakeTime(date);
  const later = Astronomy.MakeTime(new Date(date.getTime() + 86400000));
  const r = {};
  for (const b of ['Mercury','Venus','Mars','Jupiter','Saturn','Uranus','Neptune','Pluto']) {
    let d = eclipticLon(b, later) - eclipticLon(b, t); d = ((d + 540) % 360) - 180;
    r[b] = d < 0;
  }
  return r;
}

// Whole Sign houses: house 1 is the whole sign of the Ascendant.
export function wholeSignHouses(ascLon, pos) {
  const ascIdx = Math.floor(norm(ascLon) / 30);
  const houseOfLon = (lon) => ((Math.floor(norm(lon) / 30) - ascIdx + 12) % 12) + 1;
  const placements = {};
  for (const b of BODIES.concat(['SouthNode'])) placements[b] = houseOfLon(pos[b]);
  const cusps = Array.from({ length: 12 }, (_, i) => SIGNS[(ascIdx + i) % 12]);
  const rulerOf = {};
  cusps.forEach((sign, i) => {
    const ruler = RULERS[sign];
    rulerOf[i + 1] = { sign, ruler, rulerSign: signOf(pos[ruler]), rulerHouse: houseOfLon(pos[ruler]) };
  });
  const chartRuler = RULERS[SIGNS[ascIdx]];
  return { system: 'Whole Sign', cusps, placements, rulerOf, houseOfLon, chartRuler: { planet: chartRuler, sign: signOf(pos[chartRuler]), house: houseOfLon(pos[chartRuler]) } };
}

// ---- full chart ----
export function computeChart({ birthUTC, lat, lng }) {
  const pos = positions(birthUTC);
  const asc = ascendant(birthUTC, lat, lng);
  const hd = humanDesign(birthUTC);
  return {
    astrology: { sun: signOf(pos.Sun), moon: signOf(pos.Moon), rising: signOf(asc), northNode: signOf(pos.NorthNode), southNode: signOf(pos.SouthNode), sunLon: pos.Sun, moonLon: pos.Moon, ascLon: asc, positions: pos },
    humanDesign: hd,
    geneKeys: geneKeys(hd),
    angles: { asc: asc, mc: midheaven(birthUTC, lng), ascSign: signOf(asc), mcSign: signOf(midheaven(birthUTC, lng)), dsc: norm(asc + 180), ic: norm(midheaven(birthUTC, lng) + 180) },
    houses: wholeSignHouses(asc, pos),
    aspects: aspects(pos),
    retrograde: retrograde(birthUTC),
    cross: crossGeometry(hd),
    variables: variables(pos, positions(hd.designDate)),
    minor: (() => {
      const m = minorPositions(birthUTC); if (!m) return null;
      const out = {};
      for (const [k, v] of Object.entries(m)) out[k] = { lon: v.lon, sign: signOf(v.lon), retrograde: v.retrograde, house: pos && asc != null ? ((Math.floor(norm(v.lon) / 30) - Math.floor(norm(asc) / 30) + 12) % 12) + 1 : null };
      return out;
    })(),
  };
}

// When birth time is unknown: check start and end of the day. Report if the type is not certain.
export function computeChartUnknownTime({ y, m, d, utcOffsetHoursAtNoon, lat, lng }) {
  const at = (h) => new Date(Date.UTC(y, m - 1, d, h - utcOffsetHoursAtNoon, 0, 0));
  const samples = [0, 6, 12, 18, 23.9].map((h) => computeChart({ birthUTC: at(h), lat, lng }));
  const types = new Set(samples.map((s) => s.humanDesign.type));
  const moons = new Set(samples.map((s) => s.astrology.moon));
  const chart = samples[2];
  return { chart, typeCertain: types.size === 1, possibleTypes: [...types], moonCertain: moons.size === 1, sunSign: chart.astrology.sun };
}
