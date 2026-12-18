// The twelve menu cards of Warung Kartu Senja.
// Every card is a warung menu item with a cost (energi), an attack value
// (damage to the rival's patience), and one readable special effect.
// Categories drive combos: two cards of the same category in a row
// add +2 damage to the second one.

export const CATEGORIES = {
  minuman: { label: 'Minuman', color: '#2e9cca', dark: '#16607f', icon: '🥤' },
  makanan: { label: 'Makanan', color: '#e08a2e', dark: '#9a5510', icon: '🍜' },
  pedas:   { label: 'Pedas',   color: '#d64541', dark: '#8f2320', icon: '🌶' },
  manis:   { label: 'Manis',   color: '#c65b9e', dark: '#843a68', icon: '🍰' },
};

export const CARDS = [
  { id: 'kopi',     name: 'Kopi Tubruk',        icon: '☕', cat: 'minuman', cost: 1, atk: 3,
    energyNext: 1, text: '+1 ⚡ ronde depan' },
  { id: 'esteh',    name: 'Es Teh Manis',       icon: '🍹', cat: 'minuman', cost: 1, atk: 2,
    heal: 3, text: 'Sembuh +3 kesabaran' },
  { id: 'wedang',   name: 'Wedang Jahe',        icon: '🍵', cat: 'minuman', cost: 2, atk: 4,
    heal: 2, text: 'Sembuh +2 kesabaran' },
  { id: 'mie',      name: 'Mie Goreng',         icon: '🍜', cat: 'makanan', cost: 2, atk: 5,
    text: 'Porsi jumbo, pedas sedang' },
  { id: 'nasikucing', name: 'Nasi Kucing',      icon: '🍙', cat: 'makanan', cost: 1, atk: 3,
    shield: 2, text: 'Perisai +2' },
  { id: 'gorengan', name: 'Gorengan Campur',    icon: '🥟', cat: 'makanan', cost: 1, atk: 2,
    shield: 3, draw: 1, text: 'Perisai +3, tarik 1 kartu' },
  { id: 'sambal',   name: 'Sambal Bawang',      icon: '🌶️', cat: 'pedas',  cost: 2, atk: 4,
    burn: 2, text: 'Bakar lawan 2/ronde' },
  { id: 'seblak',   name: 'Seblak Ceker',       icon: '🍲', cat: 'pedas',   cost: 3, atk: 7,
    burn: 1, text: 'Bakar lawan 1/ronde' },
  { id: 'martabak', name: 'Martabak Manis',     icon: '🥞', cat: 'manis',   cost: 3, atk: 6,
    heal: 3, text: 'Sembuh +3 kesabaran' },
  { id: 'pisang',   name: 'Pisang Coklat',      icon: '🍌', cat: 'manis',   cost: 2, atk: 4,
    text: 'Manisnya nampol' },
  { id: 'escampur', name: 'Es Campur',          icon: '🍧', cat: 'manis',   cost: 2, atk: 3,
    heal: 5, text: 'Sembuh +5 kesabaran' },
  { id: 'mietelur', name: 'Mie Telur Kornet',   icon: '🍳', cat: 'makanan', cost: 3, atk: 8,
    self: 2, text: 'Kamu ikut kepanasan −2' },
];

export function cardById(id) {
  return CARDS.find((c) => c.id === id);
}

// A duel deck: two copies of every menu card, shuffled with the
// caller's seeded rng so staged screenshots stay reproducible.
export function buildDeck(rng) {
  const deck = [];
  for (const card of CARDS) deck.push(card.id, card.id);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// Small deterministic rng (mulberry32) for ?seed= staging and tests.
export function seededRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
