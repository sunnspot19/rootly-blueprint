import fs from 'fs';
import { computeChart } from '../engine/chart.mjs';
import { buildProfile, renderProfile } from '../src/profile.mjs';
const lib = JSON.parse(fs.readFileSync('knowledge/library.json', 'utf8'));
const chart = computeChart({ birthUTC: new Date('1985-12-12T13:30:00Z'), lat: 31.5497, lng: 74.3436 });
const secs = buildProfile(chart, lib);
for (const s of secs) console.log(s.title, '→', s.items.map((i) => i.title).join(' | '));
const css = fs.readFileSync('site/styles.css', 'utf8');
fs.writeFileSync('/tmp/profile-preview.html', `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>${css}
.profile{max-width:680px;margin:0 auto;padding:24px 18px}.psec{margin:36px 0}.pcard{border:1px solid #e6dcc8;border-radius:14px;padding:16px 18px;margin:12px 0;background:#fffdf8;color:#2a2a24}.pcard h4{color:#1f2a22}.ptag{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#8a6d3b}.pcard h4{margin:4px 0 8px;font-size:19px}.ptheme{font-style:italic}.pask{margin-top:10px;font-weight:600}.pnote{font-size:14px;opacity:.8}.disc{font-size:13px;opacity:.7}</style><body>${renderProfile(secs, 'Sunny')}`);
