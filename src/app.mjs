import { DateTime } from 'luxon';
import tzlookup from 'tz-lookup';
import { computeChart, computeChartUnknownTime, signOf } from '../engine/chart.mjs';
import { matchArchetype } from './archetype.mjs';
import { motifSvg } from './motifs.mjs';
import { signEmblem, elementOf } from './signs.mjs';
import archetypes12 from '../site/data/archetypes12.json';
import { heroArt } from './heroart.mjs';
import lens from '../site/data/lens.json';
import archetypeData from '../site/data/archetypes.json';
import combos from '../site/data/combos.json';
import copy from '../site/data/copy.json';

const CONFIG = {
  submitUrl: '/.netlify/functions/submit',
  appUrl: 'https://rootlywellness.com',
  authorName: 'Sunny',
};

const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const article = (w) => (/^[aeiou]/i.test(w) ? 'an' : 'a');
const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });
const countryName = (cc) => { try { return regionNames.of(cc) || cc; } catch { return cc; } };

// ---------- place picker ----------
let cityRows = null;
let cityNorm = null;
let cityLoading = null;
const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

function loadCities() {
  if (cityRows) return Promise.resolve();
  if (!cityLoading) {
    cityLoading = fetch('data/cities.json')
      .then((r) => r.json())
      .then((rows) => { cityRows = rows; cityNorm = rows.map((r) => norm(r[0])); });
  }
  return cityLoading;
}

const fmtPop = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(n));

// "Boston", "Boston, MA", "Boston, Massachusetts", "Boston, United States" all work.
const placeLabel = (r) => [r[0], r[5], countryName(r[1])].filter(Boolean).join(', ');
function searchCities(q) {
  const parts = q.split(',').map((p) => norm(p)).filter(Boolean);
  const name = parts[0] || '';
  const rest = parts.slice(1);
  if (name.length < 2) return [];
  const matchesRest = (r) => rest.every((t) => {
    const region = norm(r[5] || '');
    return norm(countryName(r[1])).startsWith(t) || r[1].toLowerCase() === t || region.startsWith(t) || (r[1] === 'US' && usAbbr(r[5]) === t);
  });
  const out = [];
  for (let i = 0; i < cityRows.length && out.length < 10; i++) {
    if (!cityNorm[i].startsWith(name)) continue;
    const r = cityRows[i];
    if (rest.length && !matchesRest(r)) continue;
    out.push(r);
  }
  // second pass: names that contain the text (e.g. "San Francisco" typed as "francisco")
  if (out.length < 5) {
    for (let i = 0; i < cityRows.length && out.length < 10; i++) {
      if (cityNorm[i].startsWith(name) || !cityNorm[i].includes(name)) continue;
      const r = cityRows[i];
      if (rest.length && !matchesRest(r)) continue;
      out.push(r);
    }
  }
  return out;
}
const US_ABBR = { Alabama:'al',Alaska:'ak',Arizona:'az',Arkansas:'ar',California:'ca',Colorado:'co',Connecticut:'ct',Delaware:'de','District of Columbia':'dc',Florida:'fl',Georgia:'ga',Hawaii:'hi',Idaho:'id',Illinois:'il',Indiana:'in',Iowa:'ia',Kansas:'ks',Kentucky:'ky',Louisiana:'la',Maine:'me',Maryland:'md',Massachusetts:'ma',Michigan:'mi',Minnesota:'mn',Mississippi:'ms',Missouri:'mo',Montana:'mt',Nebraska:'ne',Nevada:'nv','New Hampshire':'nh','New Jersey':'nj','New Mexico':'nm','New York':'ny','North Carolina':'nc','North Dakota':'nd',Ohio:'oh',Oklahoma:'ok',Oregon:'or',Pennsylvania:'pa','Rhode Island':'ri','South Carolina':'sc','South Dakota':'sd',Tennessee:'tn',Texas:'tx',Utah:'ut',Vermont:'vt',Virginia:'va',Washington:'wa','West Virginia':'wv',Wisconsin:'wi',Wyoming:'wy' };
function usAbbr(region) { return US_ABBR[region] || ''; }

function attachPlacePicker(input, list) {
  const state = { selected: null };
  let items = [];
  let active = -1;
  const close = () => { list.hidden = true; active = -1; input.setAttribute('aria-expanded', 'false'); };
  const choose = (r) => {
    state.selected = { name: r[0], cc: r[1], lat: r[2], lng: r[3] };
    input.value = placeLabel(r);
    input.setCustomValidity('');
    close();
  };
  const paint = () => {
    list.innerHTML = items.map((r, i) => `<li role="option" id="${list.id}-${i}" data-i="${i}" aria-selected="${i === active}" class="${i === active ? 'on' : ''}">${esc(placeLabel(r))}<span>pop. ${fmtPop(r[4])}</span></li>`).join('');
    list.hidden = items.length === 0;
    input.setAttribute('aria-expanded', String(items.length > 0));
  };
  input.addEventListener('input', async () => {
    state.selected = null;
    input.setCustomValidity('Pick your birth place from the list');
    await loadCities();
    items = searchCities(input.value);
    active = items.length ? 0 : -1;
    paint();
  });
  input.addEventListener('keydown', (e) => {
    if (list.hidden) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); active = (active + 1) % items.length; paint(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); active = (active - 1 + items.length) % items.length; paint(); }
    else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); choose(items[active]); }
    else if (e.key === 'Escape') close();
  });
  list.addEventListener('mousedown', (e) => {
    const li = e.target.closest('li');
    if (li) { e.preventDefault(); choose(items[+li.dataset.i]); }
  });
  input.addEventListener('blur', () => setTimeout(close, 120));
  input.setCustomValidity('Pick your birth place from the list');
  state.reset = () => { state.selected = null; input.value = ''; input.setCustomValidity('Pick your birth place from the list'); };
  return state;
}

// ---------- chart for a person ----------
function chartFor({ date, time, timeMode, place }) {
  const [y, m, d] = date.split('-').map(Number);
  const zone = tzlookup(place.lat, place.lng);
  if (timeMode === 'unknown') {
    const noon = DateTime.fromObject({ year: y, month: m, day: d, hour: 12 }, { zone });
    const r = computeChartUnknownTime({ y, m, d, utcOffsetHoursAtNoon: noon.offset / 60, lat: place.lat, lng: place.lng });
    r.chart.timeUnknown = true;
    r.chart.astrology.ascLon = 0;
    return { chart: r.chart, timeUnknown: true, typeCertain: r.typeCertain, possibleTypes: r.possibleTypes, moonCertain: r.moonCertain };
  }
  const [hh, mm] = time.split(':').map(Number);
  const dt = DateTime.fromObject({ year: y, month: m, day: d, hour: hh, minute: mm }, { zone });
  const chart = computeChart({ birthUTC: dt.toUTC().toJSDate(), lat: place.lat, lng: place.lng });
  return { chart, timeUnknown: false, typeCertain: true, possibleTypes: [chart.humanDesign.type], moonCertain: true };
}

const archetypeFor = (type) => archetypeData.typeToArchetype[type];

// ---------- email capture ----------
async function sendLead(payload) {
  try {
    await fetch(CONFIG.submitUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  } catch (e) {
    console.warn('lead capture failed', e);
  }
}

// Analytics hook: events carry no birth details or answers. Wire to your analytics tool later.
const track = (evt) => { try { window.dispatchEvent(new CustomEvent('rootly:track', { detail: evt })); } catch {} };

// ---------- render ----------
const row = (label, html) => `<div class="row"><h3>${label}</h3><div>${html}</div></div>`;

const Q3_LABELS = { intuition: 'intuition', trustself: 'self-trust', caregiving: 'caregiving style', learn: 'learning and deciding', natural: 'natural wellness', question: 'questioning beliefs', authentic: 'living authentically' };
const lc = (t) => t.charAt(0).toLowerCase() + t.slice(1);

function buildReport(name, res, chosenType, answers) {
  const { chart } = res;
  const hd = chart.humanDesign;
  const type = chosenType || hd.type;
  const ast = chart.astrology;
  const showMoon = !res.timeUnknown || res.moonCertain;
  const sunS = ast.sun, moonS = showMoon ? ast.moon : null, risingS = res.timeUnknown ? null : ast.rising;
  const mercS = signOf(ast.positions.Mercury);
  const auth = res.timeUnknown ? null : hd.authority;
  const profile = res.timeUnknown ? null : hd.profile;
  const match = matchArchetype({ sun: sunS, moon: moonS, rising: risingS, mercury: mercS, north: ast.northNode, type, authority: auth, profile, answers });
  const arch = match.name;
  const A = archetypes12[arch];
  const five = archetypeData.archetypes[archetypeFor(type)];
  const who = copy.who[answers.q4] || copy.who.skip;

  const notice = res.timeUnknown
    ? `<p class="notice">No birth time, so I left out your Rising sign, authority and profile.${res.moonCertain ? '' : ' Your Moon sign could land on either side of a change that day, so I left it out too.'} Your reading below uses what's confirmed. If you find your time (a birth certificate usually has it), run this again for the fuller picture.</p>` : '';

  const strengths = A.strengths.map(([t, dsc]) => row(esc(t), esc(dsc))).join('');

  const knowing = [
    moonS ? `<p><strong>Moon in ${esc(moonS)}.</strong> ${esc(copy.moonKnow[moonS])}</p>` : '',
    auth ? `<p><strong>${esc(auth)} authority.</strong> ${esc(copy.authority[auth])}</p>` : '',
    !moonS && !auth ? `<p>Without your birth time, I can't see your Moon or authority. Here's a starting point: ${esc(copy.theme[sunS] ? 'your Sun in ' + sunS + ' points to ' + copy.theme[sunS] + '.' : '')}</p>` : '',
    `<p class="tiny">Treat these as impressions to get curious about, not proof.</p>`,
  ].join('');

  const nurture = [
    `<p>${esc(who.nurture)} here's what care might look like for you.</p>`,
    moonS ? `<p><strong>Moon in ${esc(moonS)}.</strong> ${esc(copy.moonNurture[moonS])}</p>` : '',
    `<p><strong>${esc(type)}.</strong> ${esc(copy.typeNurture[type])}</p>`,
    `<p class="tiny">This isn't a score. There's no better or worse way to care.</p>`,
  ].join('');

  let profLine = '';
  if (profile) { const [l1, l2] = profile.split('/'); profLine = `<p><strong>${esc(profile)} profile.</strong> You may learn through ${esc(copy.profileLine[l1])}, and underneath, ${esc(copy.profileLine[l2])}.</p>`; }
  const learn = [
    `<p><strong>Mercury in ${esc(mercS)}.</strong> ${esc(copy.mercury[mercS])}</p>`,
    profLine,
  ].join('');

  const joinList = (t) => { const a = t.split(',').map((x) => x.trim()); return a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : t; };
  const q2 = copy.q2echo[answers.q2] ? `<p>${esc(copy.q2echo[answers.q2])}</p>` : '';
  const blind = `<p>One thing worth a gentle look: ${esc(lc(A.blind))}</p>${q2}<p class="tiny">An invitation to reflect, not a flaw.</p>`;

  // Journal prompts: one from the archetype, one from the authority, one from the Moon (or Sun) sign.
  const prompts = [A.question];
  if (auth && lens.authorityAsk[auth]) prompts.push(lens.authorityAsk[auth]);
  const promptSign = moonS || sunS;
  if (lens.signs[promptSign]) prompts.push(lens.signs[promptSign].ask);
  const practice = `<p>${esc(A.practice)}</p>
    <h3 class="jh">Journal on it</h3>
    <ol class="prompts">${prompts.map((q) => `<li>${esc(q)}</li>`).join('')}</ol>
    <div class="ctas"><button class="btn" id="copy-prompts" type="button">Copy my prompts</button><button class="btn ghost" id="save-prompts" type="button">Save as a note</button></div>
    <p class="tiny" id="prompt-note" hidden></p>
    <p class="tiny">Use these for choices that aren't urgent. If something worries you, talk to a professional now.</p>`;
  window.__prompts = { name, arch, prompts };

  // The design behind the archetype: why these placements and answers point here. This never repeats the
  // text shown above; it names what matched and what that kind of placement tends to do.
  const items = [];
  const astroHits = match.hits.astro.length ? match.hits.astro : [{ label: 'Sun', sign: sunS }];
  const PLANET_LINE = { Sun: 'who you are and how you express it', Moon: 'what helps you feel supported', Rising: 'how you walk into new situations', Mercury: 'how you think, ask and trade ideas', 'North Node': 'the direction you may be growing toward' };
  const bySign = new Map();
  for (const h of astroHits.slice(0, 4)) { if (!bySign.has(h.sign)) bySign.set(h.sign, []); bySign.get(h.sign).push(h.label); }
  const nm = (l) => (l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1] : l[0]);
  for (const [sg, labels] of bySign) {
    const lines = labels.map((lb) => `<li class="sub"><em>${esc(lb)}</em> is ${esc(PLANET_LINE[lb] || '')}. <span class="q">${esc(lens.planetAsk[lb === 'Rising' ? 'Ascendant' : lb] || '')}</span></li>`).join('');
    items.push(`<li><strong>${esc(nm(labels))} in ${esc(sg)}.</strong><ul>${lines}</ul></li>`);
  }
  if (match.hits.astro.length) items.push(`<li class="why">${esc(A.whyAstro)}</li>`);
  const hdNames = (match.hits.hd.length ? match.hits.hd : []).map((h) => (h.label === 'Profile' ? h.value + ' profile' : h.label === 'Authority' ? h.value + ' authority' : h.value));
  if (hdNames.length) items.push(`<li><strong>${esc(nm(hdNames))}.</strong> <span class="why">${esc(A.whyHd)}</span></li>`);
  const Q1 = { research: 'research everything you can', instinct: 'notice your first instinct, then dig further', trust: 'ask someone you trust', beneath: 'look at what is happening beneath the surface', natural: 'explore natural and holistic options' };
  const ansBits = [];
  if (match.hits.ans.includes('q1') && Q1[answers.q1]) ansBits.push(`When a health question comes up, you ${Q1[answers.q1]}.`);
  if (match.hits.ans.includes('q3') && (answers.q3 || []).length) ansBits.push(`You want to explore ${nm((answers.q3 || []).slice(0, 3).map((k) => Q3_LABELS[k]).filter(Boolean).map(lc))}.`);
  if (ansBits.length) items.push(`<li><strong>In your own words.</strong> ${esc(ansBits.join(' '))}</li>`);
  const design = `<details class="design"><summary>The design behind your archetype</summary>
    <ul>${items.join('')}</ul>
    <p class="tiny">Your archetype comes from what repeats across your chart, your Human Design and your answers. No single placement decides it.</p>
    </details>`;

  // Your sky: one picture per placement, drawn for the sign it falls in.
  const sky = [['Sun', 'who you are', sunS], moonS ? ['Moon', 'what you need', moonS] : null, risingS ? ['Rising', 'how you arrive', risingS] : null].filter(Boolean)
    .map(([lb, role, sg]) => {
      const L = lens.signs[sg]; const main = L ? L.lens.split(';')[0].trim().toLowerCase() : '';
      return `<figure class="skyc" data-el="${elementOf(sg)}">${signEmblem(sg, 104)}<figcaption><b>${esc(lb)} in ${esc(sg)}</b><span class="role">${esc(role)}</span><span class="means">${esc(joinList(main))}</span></figcaption></figure>`;
    }).join('');

  const html = `
  <section class="result" aria-live="polite">
    <div class="center">
      ${motifSvg(A.motif, 120)}
      <p class="eyebrow">Your Healing Archetype</p>
      <h2 class="big">${esc(name)}, you're the ${esc(arch)}.</h2>
      <p class="lede">${esc(A.tagline)}</p>
      <p class="desc">${esc(A.description)}</p>
      ${notice}
    </div>
    <div class="sky" aria-label="Your sky at a glance">${sky}</div>
    <div class="panel a-gold"><p class="eyebrow">Your natural strengths</p><h2>Three things you may bring</h2>${strengths}</div>
    <div class="panel a-violet"><p class="eyebrow">How you experience your inner knowing</p><h2>What your inner knowing might feel like</h2>${knowing}</div>
    <div class="panel a-rose"><p class="eyebrow">How you naturally nurture</p><h2>How you care</h2>${nurture}</div>
    <div class="panel a-sky"><p class="eyebrow">How you best learn and explore wellness</p><h2>How you take it in</h2>${learn}</div>
    <div class="panel a-ember"><p class="eyebrow">Your potential blind spot</p><h2>Something to reflect on</h2>${blind}</div>
    <div class="panel a-leaf"><p class="eyebrow">Your personalized Rooted practice</p><h2>One small thing to try</h2>${practice}</div>
    <div class="panel">${design}</div>
    <div class="panel affirm"><p class="eyebrow">Your personalized affirmation</p><p class="big2">${esc(A.affirmation)}</p></div>
    <div class="panel cta">
      <h2>You've only scratched the surface of what makes you, you.</h2>
      <p>Your healing archetype is one small part of your personal design.</p>
      <p>Imagine understanding not only how you naturally nurture and learn, but also what makes you second-guess yourself, how your beliefs have been shaped, what helps you find your voice and how you can build a deeper relationship with yourself.</p>
      <p>That's what Rootly is about. Rootly brings together personalized self-discovery, natural wellness education, research and access to real practitioners so you don't have to figure everything out alone.</p>
      <p class="match"><strong>Where Rootly fits you:</strong> ${esc(five.rootlyFeature)}. ${esc(five.rootlyFeatureDescription)}</p>
      <div class="ctas"><a class="btn" href="${CONFIG.appUrl}" rel="noopener" data-evt="rootly_free_click">Explore Rootly for Free</a>
      <button class="btn ghost" id="waitlist" type="button">Explore Your Full Rooted Blueprint: join the waitlist</button></div>
      <p class="tiny" id="waitlist-note" hidden>You're on the list.</p>
    </div>
    ${answers.q4 === 'mother' ? `<div class="panel" id="family">
      <p class="eyebrow">Family map</p>
      <h2>Now add your kid</h2>
      <p>See how your kid's wiring fits with yours, and what they need from you. Their details stay in your browser. We don't save them.</p>
      <div id="kids"></div>
      <form id="kid-form" class="form kid" novalidate></form>
    </div>` : ''}
    <p class="fine">Astrology and Human Design are symbolic frameworks for reflection, not scientifically validated assessments. This isn't medical advice. For anything health related, check in with a qualified professional.</p>
  </section>`;
  return { html, arch, momArch5: archetypeFor(type) };
}

function renderChoice(name, res) {
  const archs = [...new Set(res.possibleTypes.map(archetypeFor))];
  const cards = archs.map((arch) => {
    const a = archetypeData.archetypes[arch];
    const type = Object.keys(archetypeData.typeToArchetype).find((t) => archetypeData.typeToArchetype[t] === arch);
    return `<article class="kidcard">
      <h3 class="kidtitle">${esc(a.intuitionType)}</h3>
      <p>${esc(a.intuitionDescription)}</p>
      <button class="btn pick" type="button" data-type="${esc(type)}">This sounds like me</button>
    </article>`;
  }).join('');
  return `<section class="result"><div class="center">
    <p class="eyebrow">One more step</p>
    <h2 class="big">${esc(name)}, which sounds most like you?</h2>
    <p class="lede">Without your birth time, your type could land on ${archs.length === 2 ? 'one of two' : 'one of a few'}. Read these and pick the one that sounds most like you. A birth certificate usually has the exact time if you want to run it again.</p>
  </div><div class="choices">${cards}</div></section>`;
}

function renderKid(kidName, kidRes, momArch) {
  const archs = [...new Set(kidRes.possibleTypes.map(archetypeFor))];
  const multi = archs.length > 1;
  const body = archs.map((arch) => {
    const a = archetypeData.archetypes[arch];
    const gap = combos[`${momArch} + ${arch}`];
    return `<div class="${multi ? 'opt' : ''}">
      <h3 class="kidtitle">${multi ? `If ${esc(kidName)} is ${article(arch)} ${esc(arch)}` : `${esc(kidName)} is ${article(arch)} ${esc(arch)}`}</h3>
      <p class="muted">${esc(a.intuitionType)}. ${esc(a.intuitionDescription)}</p>
      ${row('What they need', esc(a.whatKidNeeds))}
      ${gap ? row('You and them', esc(gap)) : ''}
    </div>`;
  }).join('');
  const note = multi ? `<p class="notice">Without ${esc(kidName)}'s birth time I can't pin down the type. Read each one and see which fits. Their birth certificate usually has the time.</p>` : '';
  return `<article class="kidcard"><p class="eyebrow">${esc(kidName)}</p>${note}${body}</article>`;
}

function kidFormHtml() {
  return `
    <div class="grid">
      <label>Their first name<input name="kname" required autocomplete="off"></label>
      <label>Date of birth<input type="date" name="kdate" required min="1900-01-01"></label>
      <label>Time of birth<input type="time" name="ktime"></label>
      <label class="check"><input type="checkbox" name="kunknown"> I don't know their time</label>
      <label class="wide">Place of birth
        <div class="combo"><input name="kplace" role="combobox" aria-expanded="false" aria-controls="kplace-list" autocomplete="off" placeholder="Start typing a city"><ul id="kplace-list" role="listbox" hidden></ul></div>
      </label>
    </div>
    <button class="btn" type="submit">Add them</button>`;
}

// ---------- main form ----------
function init() {
  const form = $('#blueprint-form');
  const out = $('#out');
  const placeState = attachPlacePicker($('#place'), $('#place-list'));
  form.elements.date.max = new Date().toISOString().slice(0, 10);
  let step = 1;
  const steps = [...form.querySelectorAll('.step')];

  const showStep = (n) => {
    step = n;
    steps.forEach((el) => { el.hidden = +el.dataset.step !== n; });
    $('#bar').style.width = `${(n / 3) * 100}%`;
    $('#progress-text').textContent = `Step ${n} of 3`;
    $('.progress').setAttribute('aria-valuenow', n);
    $('#flow').scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const validStep = (n) => {
    const el = steps[n - 1];
    for (const f of el.querySelectorAll('input')) {
      if (f.name === 'hp' || f.disabled) continue;
      if (!f.checkValidity()) { f.reportValidity(); return false; }
    }
    return true;
  };

  form.addEventListener('change', (e) => {
    if (e.target.name === 'timeMode') {
      const unknown = form.elements.timeMode.value === 'unknown';
      form.elements.time.disabled = unknown;
      form.elements.time.required = !unknown;
    }
  });
  form.addEventListener('click', (e) => {
    if (e.target.closest('.next')) { if (validStep(step)) showStep(step + 1); }
    if (e.target.closest('.back')) showStep(step - 1);
  });

  $('#start').addEventListener('click', () => {
    $('#intro').hidden = true; $('#about').hidden = true; $('#flow').hidden = false;
    track('started');
    showStep(1);
  });

  try {
    $('#hero-wheel').innerHTML = heroArt(560);
  } catch (e) { console.warn(e); }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (form.elements.hp.value) return; // honeypot
    if (![1, 2, 3].every((n) => { if (!validStep(n)) { showStep(n); return false; } return true; })) return;
    const name = form.elements.name.value.trim();
    const email = form.elements.email.value.trim();
    const marketing = form.elements.marketing.checked;
    const q3 = [...form.querySelectorAll('[name=q3]:checked')].map((i) => i.value);
    const answers = { q1: form.elements.q1.value, q2: form.elements.q2.value, q3, q4: form.elements.q4.value };
    const interests = q3.map((k) => Q3_LABELS[k]).join(', ');
    const btn = $('#go');
    btn.disabled = true; btn.textContent = 'Reading your chart…';
    try {
      const res = chartFor({ date: form.elements.date.value, time: form.elements.time.value, timeMode: form.elements.timeMode.value, place: placeState.selected });
      $('#flow').hidden = true;
      const lead = { firstName: name, email, privacyAck: true, marketing, interests, role: answers.q4, quizType: 'Birth Chart' };
      const show = (type) => {
        const r = buildReport(name, res, type, answers);
        out.innerHTML = r.html;
        out.scrollIntoView({ behavior: 'smooth', block: 'start' });
        // Prompts go with this first save only, so the results email goes out once (not again on waitlist clicks).
        sendLead({ ...lead, momArchetype: r.momArch5, healingArchetype: r.arch, journalPrompts: window.__prompts.prompts.map((q, i) => `${i + 1}. ${q}`).join('\n\n') });
        track('report_generated');
        const note = $('#prompt-note');
        const promptText = () => { const p = window.__prompts; return `${p.name}'s journal prompts, ${p.arch}\n\n` + p.prompts.map((q, i) => `${i + 1}. ${q}`).join('\n\n') + '\n\nFrom Rootly. Symbolic prompts for reflection, not medical advice.'; };
        $('#copy-prompts')?.addEventListener('click', async () => { try { await navigator.clipboard.writeText(promptText()); note.textContent = 'Copied.'; } catch { note.textContent = 'Copy failed. Select the text and copy it.'; } note.hidden = false; track('prompts_copy'); });
        $('#save-prompts')?.addEventListener('click', () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([promptText()], { type: 'text/plain' })); a.download = 'my-rooted-journal-prompts.txt'; a.click(); note.textContent = 'Saved to your downloads.'; note.hidden = false; track('prompts_save'); });
        $('#waitlist')?.addEventListener('click', (ev) => { sendLead({ ...lead, waitlist: true, momArchetype: r.momArch5, healingArchetype: r.arch }); ev.target.disabled = true; $('#waitlist-note').hidden = false; });
        if (answers.q4 === 'mother') setupKids(r.momArch5, email, marketing);
      };
      if (res.timeUnknown && !res.typeCertain) {
        sendLead(lead);
        out.innerHTML = renderChoice(name, res);
        out.scrollIntoView({ behavior: 'smooth', block: 'start' });
        out.addEventListener('click', (ev) => { const b = ev.target.closest('.pick'); if (b) show(b.dataset.type); }, { once: true });
      } else {
        show(res.chart.humanDesign.type);
      }
    } catch (err) {
      console.error(err);
      $('#flow').hidden = false;
      btn.disabled = false; btn.textContent = 'Show my healing archetype';
      alert('Something went wrong reading that chart. Double check your date, time and place and try again.');
    }
  });
}

function setupKids(momArch, email, marketing) {
  const kf = $('#kid-form');
  kf.innerHTML = kidFormHtml();
  const kplace = attachPlacePicker($('[name=kplace]', kf), $('#kplace-list'));
  kf.addEventListener('change', (e) => {
    if (e.target.name === 'kunknown') kf.elements.ktime.disabled = e.target.checked;
  });
  kf.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!kf.reportValidity()) return;
    const unknown = kf.elements.kunknown.checked || !kf.elements.ktime.value;
    try {
      const res = chartFor({ date: kf.elements.kdate.value, time: kf.elements.ktime.value, timeMode: unknown ? 'unknown' : 'exact', place: kplace.selected });
      const kidName = kf.elements.kname.value.trim();
      const arch = archetypeFor(res.chart.humanDesign.type);
      $('#kids').insertAdjacentHTML('beforeend', renderKid(kidName, res, momArch));
      if (res.typeCertain) sendLead({ email, momArchetype: momArch, kidArchetype: arch, gapLine: combos[`${momArch} + ${arch}`] || '', quizType: 'Birth Chart', privacyAck: true, marketing });
      kf.reset();
      kplace.reset();
      kf.elements.ktime.disabled = false;
      kf.querySelector('button').textContent = 'Add another kid';
    } catch (err) {
      console.error(err);
      alert('Something went wrong reading that chart. Double check the details and try again.');
    }
  });
}

document.addEventListener('DOMContentLoaded', init);
