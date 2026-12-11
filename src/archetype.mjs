// Rule-based archetype matching. No AI is involved: every point comes from a placement
// that was calculated for this person or an answer they gave. Each source is capped so no
// single input (a Sun sign, a type, one quiz answer) can decide the result alone.
export const NAMES = [
  'Intuitive Nurturer', 'Researcher', 'Root-Cause Explorer', 'Earth Healer', 'Spiritual Healer', 'Independent Thinker',
  'Wise Guide', 'Protector', 'Grounded Practitioner', 'Embodied Explorer', 'Community Connector', 'Authentic Alchemist',
];

const RULES = {
  'Intuitive Nurturer': { signs: ['Cancer', 'Pisces', 'Taurus'], auth: ['Splenic', 'Emotional'], q1: ['instinct'], q2: ['selfcare'], q3: ['intuition', 'caregiving'] },
  'Researcher': { signs: ['Virgo', 'Gemini'], lines: ['1'], q1: ['research'], q2: ['conflicting', 'trustworthy'], q3: ['learn'] },
  'Root-Cause Explorer': { signs: ['Scorpio', 'Virgo'], north: ['Scorpio'], q1: ['beneath'], q3: ['question'] },
  'Earth Healer': { signs: ['Taurus', 'Capricorn', 'Virgo'], q1: ['natural'], q3: ['natural'] },
  'Spiritual Healer': { signs: ['Pisces', 'Sagittarius', 'Cancer'], types: ['Reflector'], auth: ['Lunar'], q1: ['beneath'], q3: ['intuition'] },
  'Independent Thinker': { signs: ['Aquarius', 'Aries', 'Sagittarius'], auth: ['Mental / environmental', 'Self-projected', 'Ego manifested', 'Ego projected'], q2: ['intimidated'], q3: ['question'] },
  'Wise Guide': { signs: ['Sagittarius', 'Capricorn', 'Leo'], types: ['Projector'], lines: ['5', '6'], q1: ['trust'], q3: ['trustself'] },
  'Protector': { signs: ['Aries', 'Leo', 'Capricorn', 'Scorpio'], types: ['Manifestor'], north: ['Aries'], q2: ['intimidated', 'perfect'], role: ['mother', 'caregiver', 'expecting'] },
  'Grounded Practitioner': { signs: ['Capricorn', 'Taurus', 'Virgo'], types: ['Generator'], q1: ['research'], q2: ['perfect'], q3: ['learn'] },
  'Embodied Explorer': { signs: ['Aries', 'Sagittarius', 'Gemini'], types: ['Generator', 'Manifesting Generator'], auth: ['Sacral'], q1: ['instinct'], q3: ['intuition', 'authentic'] },
  'Community Connector': { signs: ['Libra', 'Gemini', 'Leo', 'Aquarius'], lines: ['4'], q1: ['trust'], q2: ['selfcare'], q3: ['caregiving'] },
  'Authentic Alchemist': { signs: ['Scorpio', 'Aquarius', 'Pisces'], lines: ['3', '6'], q2: ['secondguess'], q3: ['authentic', 'question', 'trustself'] },
};

const CAP = { astro: 4, hd: 3, ans: 5 };

// ctx: { sun, moon, rising, mercury, north (signs or null), type, authority, profile (or null), answers:{q1,q2,q3[],q4} }
export function matchArchetype(ctx) {
  const lines = ctx.profile ? ctx.profile.split('/') : [];
  const results = NAMES.map((name, order) => {
    const r = RULES[name];
    const hits = { astro: [], hd: [], ans: [] };
    let astro = 0, hd = 0, ans = 0;
    for (const [label, sign] of [['Sun', ctx.sun], ['Moon', ctx.moon], ['Rising', ctx.rising], ['Mercury', ctx.mercury]]) {
      if (sign && r.signs?.includes(sign)) { astro += 1; hits.astro.push({ label, sign }); }
    }
    if (ctx.north && r.north?.includes(ctx.north)) { astro += 1; hits.astro.push({ label: 'North Node', sign: ctx.north }); }
    if (r.types?.includes(ctx.type)) { hd += 1; hits.hd.push({ label: 'Type', value: ctx.type }); }
    if (ctx.authority && r.auth?.includes(ctx.authority)) { hd += 1; hits.hd.push({ label: 'Authority', value: ctx.authority }); }
    if (lines.length && lines.some((l) => r.lines?.includes(l))) { hd += 1; hits.hd.push({ label: 'Profile', value: ctx.profile }); }
    const a = ctx.answers || {};
    if (r.q1?.includes(a.q1)) { ans += 2; hits.ans.push('q1'); }
    if (r.q2?.includes(a.q2)) { ans += 1.5; hits.ans.push('q2'); }
    // Question 3 is pick-any. Each pick is worth 1 point for up to two picks, then the same 2 points are
    // shared across all picks, so ticking every box can't favour an archetype just because it lists more topics.
    const picks = a.q3 || [];
    const per = picks.length <= 2 ? 1 : 2 / picks.length;
    for (const k of picks) if (r.q3?.includes(k)) { ans += per; hits.ans.push('q3'); }
    if (r.role?.includes(a.q4)) { ans += 1; hits.ans.push('q4'); }
    const total = Math.min(astro, CAP.astro) + Math.min(hd, CAP.hd) + Math.min(ans, CAP.ans);
    return { name, order, total, astro, hd, ans, hits };
  });
  // Prefer an archetype supported by both the chart and the answers.
  const both = results.filter((r) => r.ans > 0 && r.astro + r.hd > 0);
  const pool = both.length ? both : results;
  pool.sort((x, y) => y.total - x.total || y.ans - x.ans || x.order - y.order);
  return pool[0];
}
