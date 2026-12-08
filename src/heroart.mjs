// Hero artwork: a ring of the twelve archetype symbols around a rooted sprout. Original line art, no chart data.
import { MOTIFS } from './motifs.mjs';

export function heroArt(size = 560) {
  const keys = Object.keys(MOTIFS);
  const R = 232, S = 84; // ring radius, symbol size
  const ring = keys.map((k, i) => {
    const a = (i / keys.length) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * R - S / 2, y = Math.sin(a) * R - S / 2;
    return `<svg x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${S}" height="${S}" viewBox="0 0 120 120" style="color:var(--gold)"><circle cx="60" cy="60" r="56" stroke-opacity=".3"/>${MOTIFS[k]}</svg>`;
  }).join('');
  const dots = Array.from({ length: 36 }, (_, i) => {
    const a = (i / 36) * Math.PI * 2;
    return `<circle cx="${(Math.cos(a) * 292).toFixed(1)}" cy="${(Math.sin(a) * 292).toFixed(1)}" r="${i % 3 === 0 ? 2.4 : 1.2}" fill="var(--gold)" stroke="none" opacity=".5"/>`;
  }).join('');
  return `<svg viewBox="-310 -310 620 620" width="${size}" height="${size}" role="img" aria-label="A sprout with roots, ringed by twelve healing archetype symbols" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="var(--gold)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <circle r="262" stroke-opacity=".22"/><circle r="170" stroke-opacity=".16"/>${dots}${ring}
  <g stroke-width="2.6">
    <path d="M0 40 V-60"/>
    <path d="M0 -20 C-34 -22 -52 -48 -52 -78 C-24 -76 -4 -56 0 -20Z"/>
    <path d="M0 -50 C30 -52 48 -76 48 -104 C22 -102 2 -84 0 -50Z"/>
    <path d="M0 40 C0 72 -30 84 -52 112 M0 40 C0 72 30 84 52 112 M0 40 V120 M0 76 C-16 90 -30 92 -40 100 M0 76 C16 90 30 92 40 100" stroke-opacity=".8"/>
    <path d="M-60 40 H60" stroke-opacity=".35" stroke-dasharray="2 8"/>
  </g></svg>`;
}
