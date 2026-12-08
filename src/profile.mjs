// Rooted Profile (Remedy Essentials): five sections built from engine data + the Knowledge Library.
// Every number comes from the engine. Every definition, lens and question comes from the library.
// No new interpretive text is written here except fixed section intros and safety lines.
import { signOf } from '../engine/chart.mjs';

const find = (list, id) => (list || []).find((x) => String(x.id).toLowerCase() === String(id).toLowerCase());

export function buildProfile(chart, lib, { timeKnown = true } = {}) {
  const A = chart.astrology, H = chart.humanDesign, houses = timeKnown ? chart.houses : null;
  const gates = new Set(H.gates);
  const chanKey = (c) => `${c[0]}-${c[1]}`;
  const defined = H.channels.map(chanKey);
  const inChannel = (g) => H.channels.some(([a, b]) => a === g || b === g);
  const sign = (id) => find(lib.astrology_signs, id);
  const planet = (id) => find(lib.astrology_planets_points, id);
  const house = (n) => find(lib.astrology_houses, String(n));

  const placementCard = (body, label) => {
    const lon = A.positions[body === 'Ascendant' ? 'Sun' : body];
    const s = body === 'Ascendant' ? A.rising : signOf(lon);
    const p = planet(body), sg = sign(s);
    const h = houses && body !== 'Ascendant' ? houses.placements[body] : null;
    const hh = h ? house(h) : null;
    return { source: 'Astrology', title: `${label || body} in ${s}`, meta: h ? `House ${h}` : '', theme: p?.definition, lens: p?.rootly_lens, sign: sg ? `${s}: ${sg.rootly_lens}` : '', houseLens: hh ? `House ${h}: ${hh.rootly_lens}` : '', ask: sg?.reflection || p?.reflection };
  };
  const ascCard = () => {
    const p = planet('Ascendant'), sg = sign(A.rising);
    return { source: 'Astrology', title: `Ascendant in ${A.rising}`, meta: '', theme: p?.definition, lens: p?.rootly_lens, sign: `${A.rising}: ${sg?.rootly_lens}`, ask: p?.reflection };
  };
  const rulerCard = () => {
    if (!houses) return null;
    const r = houses.chartRuler, p = planet('Chart ruler');
    return { source: 'Astrology', title: `Chart ruler: ${r.planet} in ${r.sign}`, meta: `House ${r.house}`, theme: p?.definition, lens: p?.rootly_lens, sign: `${r.sign}: ${sign(r.sign)?.rootly_lens}`, houseLens: `House ${r.house}: ${house(r.house)?.rootly_lens}`, ask: house(r.house)?.reflection };
  };
  const houseRulerCard = (n) => {
    if (!houses) return null;
    const r = houses.rulerOf[n];
    return { source: 'Astrology', title: `Ruler of house ${n} (${r.ruler}) in house ${r.rulerHouse}`, meta: `${r.rulerSign}`, theme: house(n)?.definition, lens: `House ${n}: ${house(n)?.rootly_lens}`, houseLens: `House ${r.rulerHouse}: ${house(r.rulerHouse)?.rootly_lens}`, ask: house(r.rulerHouse)?.reflection };
  };
  const gateCard = (g) => { const x = find(lib.hd_gates, g); return { source: 'Human Design', title: `Gate ${g}`, meta: '', theme: x?.definition, ask: x?.reflection }; };
  const chanCard = (k) => { const x = find(lib.hd_channels, k); return { source: 'Human Design', title: `Channel ${k}`, meta: '', theme: x?.definition, ask: find(lib.hd_gates, k.split('-')[0])?.reflection }; };
  // gate or its channel, never both
  const hdItems = (ids) => {
    const out = [];
    for (const id of ids) {
      if (/^\d+-\d+$/.test(id)) { if (defined.includes(id)) out.push(chanCard(id)); }
      else { const g = +id; if (gates.has(g) && !inChannel(g)) out.push(gateCard(g)); }
    }
    return out;
  };
  const typeCard = () => { const x = find(lib.hd_types, H.type); return { source: 'Human Design', title: `${H.type}`, meta: 'Type', theme: x?.definition, lens: x?.rootly_lens, ask: x?.reflection }; };
  const authCard = () => { const x = find(lib.hd_authorities, H.authority.replace(' / ', '/')); return { source: 'Human Design', title: `${H.authority} authority`, meta: 'Authority', theme: x?.definition, lens: x?.rootly_lens, ask: x?.reflection }; };
  const profileCard = () => {
    const [p, d] = H.profile.split('/');
    const lp = find(lib.hd_lines, p), ld = find(lib.hd_lines, d);
    return { source: 'Human Design', title: `Profile ${H.profile}`, meta: 'Profile', theme: `Line ${p}: ${lp?.definition}. Line ${d}: ${ld?.definition}.`, lens: `${lp?.rootly_lens}. ${ld?.rootly_lens}.`, ask: lp?.reflection };
  };
  const centerCard = (name, key) => {
    const x = find(lib.hd_centers, key || name); const isDef = H.definedCenters.includes(name);
    return { source: 'Human Design', title: `${key || name} center`, meta: isDef ? 'Defined' : H.completelyOpenCenters.includes(name) ? 'Completely open' : 'Open', theme: x?.definition, lens: x?.rootly_lens, ask: x?.reflection };
  };
  const take = (arr, n) => arr.filter(Boolean).slice(0, n);

  const sections = [];

  sections.push({ key: 'nature', title: 'Your Unique Nature', intro: 'How you show up, and how you tend to engage.',
    items: take([placementCard('Sun'), timeKnown ? ascCard() : null, typeCard(), profileCard()], 4) });

  const ik = hdItems(['20-57', '57', '61']);
  sections.push({ key: 'compass', title: 'Your Inner Compass', intro: 'How you notice what you know, and how you sort it from fear and preference.',
    items: take([authCard(), placementCard('Moon'), ...ik, placementCard('Neptune')], 4),
    note: 'If the choice is urgent or something worries you, talk to a qualified professional now. Waiting only applies to non-urgent decisions.' });

  const cg = hdItems(['27-50', '37-40', '27', '50', '19', '37', '40']);
  sections.push({ key: 'nurture', title: 'The Way You Nurture', intro: 'How you give care, and what care you need back.',
    items: take([...cg.slice(0, 2), houseRulerCard(4), houseRulerCard(6), houseRulerCard(5)], 4) });

  const wg = hdItems(['5-15', '18-58', '5', '15', '46', '18', '58']);
  sections.push({ key: 'wellness', title: 'Your Wellness Nature', intro: 'What kind of everyday habits you tend to stick with. This is about style, not what is right for your body.',
    // skip the chart ruler when it is a planet already used above (no double counting)
    items: take([houses && !['Sun', 'Moon', 'Mercury', 'Neptune'].includes(houses.chartRuler.planet) ? rulerCard() : null, placementCard('Mars'), ...wg.slice(0, 3)], 4),
    note: 'Nothing here says what is medically right for you or your family.' });

  const lg = hdItems(['4-63', '17-62', '48', '63', '4', '62']);
  sections.push({ key: 'knowledge', title: 'Your Path to Knowledge', intro: 'How you learn, question and decide you know enough.',
    items: take([placementCard('Mercury'), placementCard('Jupiter'), profileCard(), centerCard(H.definedCenters.includes('Ajna') ? 'Ajna' : 'Head', H.definedCenters.includes('Ajna') ? 'Ajna' : 'Head'), ...lg.slice(0, 1)].filter((x, i, a) => i < 4), 4) });

  // drop profile in section 5 if already shown in section 1 (no double counting)
  sections[4].items = sections[4].items.filter((x) => x.meta !== 'Profile');
  sections[4].items = take([...sections[4].items, ...lg], 4);
  return sections;
}

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function renderProfile(sections, name) {
  return `<div class="profile"><p class="eyebrow">Your Rooted Profile</p><h2>${esc(name)}, here's your profile.</h2>
<p class="lede">Each part below comes from your chart. Treat it as something to test against your own life, not a verdict.</p>` +
    sections.map((s) => `<section class="psec"><h3>${esc(s.title)}</h3><p class="intro">${esc(s.intro)}</p>
${s.items.map((i) => `<article class="pcard"><div class="ptag">${esc(i.source)}${i.meta ? ' · ' + esc(i.meta) : ''}</div><h4>${esc(i.title)}</h4>
${i.theme ? `<p class="ptheme">${esc(i.theme)}</p>` : ''}${i.lens ? `<p>${esc(i.lens)}</p>` : ''}${i.sign ? `<p>${esc(i.sign)}</p>` : ''}${i.houseLens ? `<p>${esc(i.houseLens)}</p>` : ''}
${i.ask ? `<p class="pask">Reflect: ${esc(i.ask)}</p>` : ''}</article>`).join('')}
${s.note ? `<p class="pnote">${esc(s.note)}</p>` : ''}</section>`).join('') +
    `<p class="disc">Astrology and Human Design are symbolic frameworks for reflection. This isn't medical advice.</p></div>`;
}
