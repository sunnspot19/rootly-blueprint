// One small line-art symbol per archetype. Original geometric drawings, gold on forest.
const G = 'var(--gold)';
export const MOTIFS = {
  heart: '<path d="M60 88 C30 66 28 42 44 36 C52 33 58 38 60 44 C62 38 68 33 76 36 C92 42 90 66 60 88Z"/><circle cx="60" cy="60" r="3" fill="currentColor"/>',
  lens: '<circle cx="54" cy="54" r="22"/><path d="M70 70 L90 90"/><path d="M44 54 H64 M54 44 V64" opacity=".6"/>',
  roots: '<path d="M60 28 V62 M60 62 C60 76 46 80 38 92 M60 62 C60 76 74 80 82 92 M60 62 V94"/><circle cx="60" cy="26" r="4"/>',
  leaf: '<path d="M34 86 C32 52 54 32 88 32 C90 66 70 88 34 86Z"/><path d="M34 86 C50 68 64 56 78 44"/>',
  moon: '<path d="M78 34 C58 38 50 60 58 80 C62 88 70 92 78 90 C56 98 34 80 36 58 C38 40 58 28 78 34Z"/><circle cx="84" cy="44" r="2.5" fill="currentColor"/><circle cx="90" cy="62" r="1.8" fill="currentColor"/>',
  arrow: '<path d="M32 88 L86 34 M60 34 H86 V60"/>',
  compass: '<circle cx="60" cy="60" r="30"/><path d="M60 36 L68 60 L60 84 L52 60Z"/><circle cx="60" cy="60" r="2.5" fill="currentColor"/>',
  shield: '<path d="M60 30 L88 40 V62 C88 78 74 88 60 94 C46 88 32 78 32 62 V40Z"/><path d="M60 46 V78 M48 60 H72" opacity=".6"/>',
  stones: '<ellipse cx="60" cy="84" rx="26" ry="8"/><ellipse cx="60" cy="66" rx="19" ry="6.5"/><ellipse cx="60" cy="50" rx="12" ry="5"/>',
  spiral: '<path d="M60 60 m0 0 a5 5 0 1 1 5 5 a10 10 0 1 1 -10 -10 a16 16 0 1 1 16 16 a22 22 0 1 1 -22 -22"/>',
  circles: '<circle cx="48" cy="54" r="20"/><circle cx="72" cy="54" r="20"/><circle cx="60" cy="74" r="20"/>',
  triangle: '<path d="M60 30 L90 82 H30Z"/><path d="M40 62 H80" opacity=".7"/><circle cx="60" cy="72" r="3" fill="currentColor"/>',
};

export const motifSvg = (key, size = 120) =>
  `<svg class="motif" viewBox="0 0 120 120" width="${size}" height="${size}" role="img" aria-hidden="true" fill="none" stroke="${G}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:${G}"><circle cx="60" cy="60" r="56" stroke-opacity=".35"/><circle cx="60" cy="60" r="50" stroke-opacity=".18"/>${MOTIFS[key] || ''}</svg>`;
