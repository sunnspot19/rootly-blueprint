// One original line drawing per zodiac sign, coloured by element. Each picture shows what the sign is about
// (Sagittarius: an arrow toward the horizon, Cancer: a crescent over water, and so on).
export const ELEMENT = { fire: '#E8905F', earth: '#A3BC7C', air: '#8FBFE0', water: '#6FBFB8' };
const el = { Aries: 'fire', Leo: 'fire', Sagittarius: 'fire', Taurus: 'earth', Virgo: 'earth', Capricorn: 'earth', Gemini: 'air', Libra: 'air', Aquarius: 'air', Cancer: 'water', Scorpio: 'water', Pisces: 'water' };
export const elementOf = (s) => el[s] || 'earth';

const rays = (n, r1, r2) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return `M${(60 + Math.cos(a) * r1).toFixed(1)} ${(60 + Math.sin(a) * r1).toFixed(1)} L${(60 + Math.cos(a) * r2).toFixed(1)} ${(60 + Math.sin(a) * r2).toFixed(1)}`; }).join(' ');
const leaves = [50, 66, 82].map((y) => `M60 ${y} C50 ${y - 4} 46 ${y - 12} 48 ${y - 18} C56 ${y - 16} 60 ${y - 8} 60 ${y}M60 ${y} C70 ${y - 4} 74 ${y - 12} 72 ${y - 18} C64 ${y - 16} 60 ${y - 8} 60 ${y}`).join('');
const fish = '<path d="M30 60 C42 44 64 44 76 60 C64 76 42 76 30 60Z"/><path d="M76 60 L90 49 M76 60 L90 71"/><circle cx="44" cy="57" r="1.8" fill="currentColor"/>';

const ART = {
  Aries: '<path d="M60 94 V58 M60 58 C60 36 40 28 30 38 C22 48 34 60 44 54 M60 58 C60 36 80 28 90 38 C98 48 86 60 76 54"/><circle cx="60" cy="98" r="2" fill="currentColor"/>',
  Taurus: '<path d="M26 88 H94"/><circle cx="60" cy="46" r="20"/><path d="M60 66 V88 M60 88 C54 98 46 100 38 102 M60 88 C66 98 74 100 82 102"/>',
  Gemini: '<path d="M44 30 V90 M76 30 V90 M44 38 C54 48 66 48 76 38 M44 82 C54 72 66 72 76 82"/>',
  Cancer: '<path d="M78 32 C52 34 36 52 40 72 C44 90 64 94 80 86 C62 84 54 70 58 56 C61 46 68 38 78 32Z"/><circle cx="86" cy="62" r="2.5" fill="currentColor"/><path d="M26 100 C36 94 46 106 56 100 C66 94 76 106 86 100 C90 98 94 98 96 100" opacity=".7"/>',
  Leo: `<circle cx="60" cy="60" r="15"/><path d="${rays(12, 25, 38)}"/>`,
  Virgo: `<path d="M60 98 V36"/><path d="${leaves}"/>`,
  Libra: '<path d="M60 30 V92 M38 92 H82 M28 46 H92"/><circle cx="60" cy="30" r="3.5"/><path d="M28 46 L20 68 M28 46 L36 68 M20 68 C22 78 34 78 36 68Z M92 46 L84 68 M92 46 L100 68 M84 68 C86 78 98 78 100 68Z"/>',
  Scorpio: '<circle cx="60" cy="52" r="8" fill="currentColor" fill-opacity=".5"/><circle cx="60" cy="52" r="20" opacity=".8"/><circle cx="60" cy="52" r="32" opacity=".5"/><path d="M60 64 V98 M52 90 L60 98 L68 90"/>',
  Sagittarius: '<path d="M30 90 L86 34 M60 34 H86 V60"/><path d="M26 102 C46 90 74 90 94 102" opacity=".7"/><circle cx="34" cy="40" r="2" fill="currentColor"/><circle cx="46" cy="30" r="1.5" fill="currentColor"/>',
  Capricorn: '<path d="M22 94 L50 44 L66 72 L78 54 L100 94Z"/><path d="M50 44 V30 L62 35 L50 40"/><path d="M56 94 C66 84 48 76 58 64" opacity=".7"/>',
  Aquarius: '<path d="M24 56 C34 46 44 66 54 56 C64 46 74 66 84 56 C88 53 92 53 96 56 M24 78 C34 68 44 88 54 78 C64 68 74 88 84 78 C88 75 92 75 96 78"/><circle cx="40" cy="32" r="2.2" fill="currentColor"/><circle cx="66" cy="26" r="2.2" fill="currentColor"/><circle cx="88" cy="34" r="2.2" fill="currentColor"/>',
  Pisces: `<g transform="translate(0 -15)">${fish}</g><g transform="rotate(180 60 60) translate(0 -15)">${fish}</g>`,
};

export function signEmblem(sign, size = 96) {
  const c = ELEMENT[elementOf(sign)];
  return `<svg class="emblem" viewBox="0 0 120 120" width="${size}" height="${size}" role="img" aria-label="${sign} emblem" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="color:${c}"><circle cx="60" cy="60" r="56" stroke-opacity=".55"/><circle cx="60" cy="60" r="52" fill="${c}" fill-opacity=".1" stroke="none"/>${ART[sign] || ''}</svg>`;
}
export const SIGN_ORDER = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
