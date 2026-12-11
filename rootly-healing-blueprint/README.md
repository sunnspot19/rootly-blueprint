# Rootly Healing Blueprint (birth chart lead magnet)

A page where a mom enters her birth details and gets her Human Design type, mapped to one of your 5 Rootly archetypes, plus her Sun, Moon and Rising. She can then add her kid and see their archetype and the "you and them" line from your Combos table.

Everything is calculated in her browser. Only her email and archetype are saved.

## What's in here

- `site/` is the finished website. This is the folder Netlify publishes.
- `netlify/functions/submit.mjs` saves leads to your Airtable Quiz Submissions table.
- `src/` and `engine/` are the source code. `engine/chart.mjs` is the chart math.
- `site/data/archetypes.json` and `site/data/combos.json` are copied from your Rootly Quiz base.
- `site/data/copy.json` has the new lines for profile, authority, Sun, Moon and Rising.
- `voice-guide.md` is the notes on how you write.

## Put it live (about 10 minutes)

1. Unzip, then drag the whole folder into Netlify (Add new site, Deploy manually). If Netlify asks, the publish folder is `site` and the functions folder is `netlify/functions`.
2. In Airtable, open Quiz Submissions and add a "Birth Chart" option to the Quiz Type field.
3. Create an Airtable personal access token (airtable.com/create/tokens) with `data.records:write` on the Rootly Quiz base only.
4. In Netlify: Site configuration, Environment variables, add `AIRTABLE_TOKEN` with that token. Redeploy.
5. Test it with your own details and check the new row shows up in Quiz Submissions.

If step 2 isn't done, leads still save, just without the Quiz Type filled in.

## Things to know

- The app link on the results page goes to https://rootlywellness.com. Change it in `src/app.mjs` (`CONFIG.appUrl`), then rebuild.
- To rebuild after edits: `npm install`, then `node scripts/build.mjs`.
- Each kid you add can create another row for the same email in Quiz Submissions (mom archetype, kid archetype, gap line).
- If someone doesn't know their birth time, about a third of the time their type can't be pinned down. The page shows the possible archetypes and lets her pick the one that sounds like her.
- Gene Keys are left out for now.

## Airtable fields used (Quiz Submissions)
Email, Submitted, Quiz Type, Mom Archetype, Kid Archetype, Gap Line, Healing Archetype, Interests, Role, Marketing Consent, Premium Waitlist.
The last five were added for the Healing Archetype version.

## Where the content lives
site/data/archetypes12.json (the 12 archetypes), copy.json (chart interpretations), archetypes.json and combos.json (copied from Airtable: Rootly feature match and mom+kid gap lines). Matching rules: src/archetype.mjs.

## Chiron, Ceres, Incarnation Cross, Variables
- `site/data/minor.bin`: daily Chiron and Ceres longitudes for 1900-2050, generated offline with the Swiss Ephemeris (seas_18.se1). Load it with `setMinorTable()`; outside the range the engine returns null. Swiss Ephemeris is AGPL or paid-licensed: get the license sorted before selling anything built on it.
- Hygiea is not calculated yet. It needs the Swiss file se00010s.se1.
- `crossGeometry()` returns the angle and the four gates. The cross name needs your approved table. `variables()` returns color/tone/base/arrow for determination, environment, perspective and motivation. Not yet checked against a reference chart.
