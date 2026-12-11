// Saves a lead to the Airtable "Quiz Submissions" table.
// Needs these Netlify environment variables:
//   AIRTABLE_TOKEN  - a personal access token with data.records:write on the Rootly Quiz base
const BASE_ID = 'appliyQpRhofgi69f';
const TABLE_ID = 'tbla3en04yXIWPAW1';
const ARCHETYPES = ['Initiator', 'Doer', 'Multi-Passionate', 'Guide', 'Mirror'];
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export default async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'Method not allowed' });
  const token = process.env.AIRTABLE_TOKEN;
  if (!token) return json(500, { error: 'Not configured' });

  let body;
  try { body = await req.json(); } catch { return json(400, { error: 'Bad JSON' }); }

  const email = String(body.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return json(400, { error: 'Bad email' });
  if (body.privacyAck !== true) return json(400, { error: 'Privacy notice not acknowledged' });

  const mom = ARCHETYPES.includes(body.momArchetype) ? body.momArchetype : null;
  const kid = ARCHETYPES.includes(body.kidArchetype) ? body.kidArchetype : null;

  const fields = {
    Email: email,
    Submitted: new Date().toISOString(),
    'Quiz Type': 'Birth Chart',
  };
  if (mom) fields['Mom Archetype'] = mom;
  if (kid) fields['Kid Archetype'] = kid;
  // Marketing consent is separate and optional. Never default it to true.
  fields['Marketing Consent'] = body.marketing === true;
  const clean = (v, n) => String(v || '').replace(/[\r\n]+/g, ' ').slice(0, n);
  if (body.healingArchetype) fields['Healing Archetype'] = clean(body.healingArchetype, 60);
  if (body.interests) fields['Interests'] = clean(body.interests, 200);
  if (body.role) fields['Role'] = clean(body.role, 30);
  if (body.waitlist === true) fields['Premium Waitlist'] = true;
  if (body.gapLine) fields['Gap Line'] = String(body.gapLine).slice(0, 1500);
  // The three journal prompts. An Airtable automation emails these when the row is created.
  if (body.journalPrompts) fields['Journal Prompts'] = String(body.journalPrompts).slice(0, 3000);

  const post = (f, typecast) => fetch(`https://api.airtable.com/v0/${BASE_ID}/${TABLE_ID}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: f, typecast }),
  });

  // First try with the "Birth Chart" quiz type. If that option does not exist in Airtable yet,
  // save the lead without it so nobody is lost.
  let res = await post(fields, true);
  if (!res.ok) {
    console.error('Airtable error (retrying without Quiz Type)', res.status, await res.text());
    const { 'Quiz Type': _qt, ...rest } = fields;
    res = await post(rest, false);
  }
  if (!res.ok) {
    console.error('Airtable error', res.status, await res.text());
    return json(502, { error: 'Could not save' });
  }
  return json(200, { ok: true });
};
