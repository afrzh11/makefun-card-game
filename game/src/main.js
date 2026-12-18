// Warung Kartu Senja — a card duel at an Indonesian dusk coffee stall.
// You and Bang Jaka trade menu cards across the warung table. Every card
// costs energi and deals damage to the rival's kesabaran (patience);
// two cards of the same category in a row chain a KOMBO for +2 damage.
// Drain his patience before round 8 ends, or win on patience left.

import { CARDS, CATEGORIES, cardById, buildDeck, seededRng } from './cards.js';
import { sfx, toggleMute, isMuted } from './audio.js';

const $ = (id) => document.getElementById(id);
const MAX_HP = 30;
const MAX_ROUND = 8;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const params = new URLSearchParams(location.search);
const rng = params.has('seed') ? seededRng(Number(params.get('seed')) || 1) : Math.random;

let S = null; // whole duel state, rebuilt by newDuel()

function freshFighter() {
  return { hp: MAX_HP, shield: 0, burn: 0, hand: [], deck: [], discard: [] };
}

function newDuel() {
  S = {
    round: 1, score: 0, combo: 0, bestCombo: 0, damageDealt: 0, cardsPlayed: 0,
    you: freshFighter(), opp: freshFighter(),
    energy: 3, maxEnergy: 3, bonusEnergy: 0,
    selected: -1, lastCat: null, busy: false, over: false, started: false,
    playedYou: null, playedOpp: null,
  };
  S.you.deck = buildDeck(rng);
  S.opp.deck = buildDeck(rng);
  draw(S.you, 4);
  draw(S.opp, 4);
}

function draw(fighter, n) {
  for (let i = 0; i < n; i++) {
    if (fighter.hand.length >= 6) return;
    if (!fighter.deck.length) {
      fighter.deck = fighter.discard.splice(0);
      for (let k = fighter.deck.length - 1; k > 0; k--) {
        const j = Math.floor(rng() * (k + 1));
        [fighter.deck[k], fighter.deck[j]] = [fighter.deck[j], fighter.deck[k]];
      }
      if (!fighter.deck.length) return;
    }
    fighter.hand.push(fighter.deck.pop());
  }
}

function energyForRound(round) {
  return Math.min(6, 3 + Math.floor((round - 1) / 2));
}

// ---------- rendering ----------
function cardElement(card, opts = {}) {
  const cat = CATEGORIES[card.cat];
  const el = document.createElement('div');
  el.className = 'card' + (opts.cls ? ' ' + opts.cls : '');
  el.style.setProperty('--cat', cat.color);
  el.style.setProperty('--cat-dark', cat.dark);
  const stats = [`<span class="stat atk">⚔ ${card.atk}</span>`];
  if (card.shield) stats.push(`<span class="stat shd">🛡 ${card.shield}</span>`);
  if (card.heal) stats.push(`<span class="stat heal">✚ ${card.heal}</span>`);
  el.innerHTML =
    `<div class="cost" title="Biaya energi">${card.cost}</div>` +
    `<div class="cat-tag">${cat.icon} ${cat.label.toUpperCase()}</div>` +
    `<div class="art">${card.icon}</div>` +
    `<div class="name">${card.name}</div>` +
    `<div class="stats">${stats.join('')}</div>` +
    `<div class="effect">${card.text}</div>` +
    (opts.keyHint ? `<div class="key-hint">[${opts.keyHint}]</div>` : '');
  return el;
}

function renderVitals() {
  $('round-num').textContent = Math.min(S.round, MAX_ROUND);
  $('score-num').textContent = S.score;
  $('deck-num').textContent = S.you.deck.length;
  $('combo-num').textContent = '×' + S.combo;
  for (const [who, f] of [['you', S.you], ['opp', S.opp]]) {
    $(who + '-hp-num').textContent = `${Math.max(0, f.hp)}/${MAX_HP}`;
    $(who + '-hp-fill').style.width = `${Math.max(0, (f.hp / MAX_HP) * 100)}%`;
    const sh = $(who + '-shield');
    sh.textContent = `🛡 Perisai ${f.shield}`;
    sh.classList.toggle('dim', f.shield === 0);
    const bu = $(who + '-burn');
    bu.textContent = `🌶 Terbakar ${f.burn}`;
    bu.classList.toggle('dim', f.burn === 0);
  }
  $('energy-badge').textContent = `⚡ Energi ${S.energy}/${S.maxEnergy}`;
  const backs = $('opp-hand');
  backs.innerHTML = '';
  S.opp.hand.forEach((_, i) => {
    const b = document.createElement('div');
    b.className = 'card-back';
    b.style.setProperty('--tilt', `${(i - 1.5) * 4}deg`);
    b.textContent = '☕';
    backs.appendChild(b);
  });
  const sel = S.selected >= 0 ? cardById(S.you.hand[S.selected]) : null;
  $('play-btn').disabled = !S.started || S.over || S.busy || !sel || sel.cost > S.energy;
  $('play-btn').textContent = sel ? `🃏 Mainkan ${sel.name}` : '🃏 Mainkan Kartu';
  $('end-btn').disabled = !S.started || S.over || S.busy;
}

function renderHand(dealtIdx = -1) {
  const hand = $('hand');
  hand.innerHTML = '';
  S.you.hand.forEach((id, i) => {
    const card = cardById(id);
    const el = cardElement(card, { keyHint: i + 1 });
    if (i === S.selected) el.classList.add('selected');
    if (card.cost > S.energy) el.classList.add('unaffordable');
    if (i === dealtIdx) el.classList.add('dealt');
    el.addEventListener('click', () => selectCard(i));
    el.addEventListener('dblclick', () => { selectCard(i); playSelected(); });
    hand.appendChild(el);
  });
}

function renderPlayed() {
  const py = $('played-you'), po = $('played-opp');
  py.innerHTML = ''; po.innerHTML = '';
  if (S.playedOpp) po.appendChild(cardElement(cardById(S.playedOpp), { cls: 'played' }));
  if (S.playedYou) py.appendChild(cardElement(cardById(S.playedYou), { cls: 'played' }));
}

function renderAll() { renderVitals(); renderHand(); renderPlayed(); }

function log(html) {
  const li = document.createElement('li');
  li.innerHTML = html;
  const list = $('log');
  list.prepend(li);
  while (list.children.length > 14) list.lastChild.remove();
}

function floater(text, side, cls = '') {
  const el = document.createElement('div');
  el.className = 'floater ' + cls;
  el.textContent = text;
  // side: 'opp' floats over Bang Jaka (left-center), 'you' over the player
  el.style.left = side === 'opp' ? '57%' : '30%';
  el.style.top = side === 'opp' ? '-14%' : '62%';
  $('floaters').appendChild(el);
  setTimeout(() => el.remove(), 1300);
}

let bannerTimer = null;
function banner(text) {
  const b = $('banner');
  b.textContent = text;
  b.classList.add('show');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => b.classList.remove('show'), 1150);
}

function shakeAvatar(who) {
  const av = $(who + '-avatar');
  av.classList.remove('shake');
  void av.offsetWidth;
  av.classList.add('shake');
}

// ---------- duel rules ----------
function dealDamage(target, amount) {
  const absorbed = Math.min(target.shield, amount);
  target.shield -= absorbed;
  const through = amount - absorbed;
  target.hp -= through;
  return { absorbed, through };
}

function applyCard(card, actor, target, actorName, targetName, targetSide) {
  // Combo: same category as the previous card this turn.
  const isCombo = S.lastCat === card.cat;
  if (isCombo) { S.combo += 1; } else if (actor === S.you) { S.combo = 0; }
  S.bestCombo = Math.max(S.bestCombo, S.combo);
  const bonus = isCombo ? 2 : 0;
  S.lastCat = card.cat;

  const total = card.atk + bonus;
  const { absorbed, through } = dealDamage(target, total);
  shakeAvatar(targetSide);
  floater(`−${through}${absorbed ? ` (🛡${absorbed})` : ''}`, targetSide, targetSide === 'you' ? 'hurt' : '');
  if (isCombo) {
    banner(`🔥 KOMBO ${CATEGORIES[card.cat].label.toUpperCase()} +2!`);
    sfx.combo();
  } else {
    sfx.hit();
  }
  log(`${actorName} memainkan <b>${card.icon} ${card.name}</b> — <span class="dmg">${total} damage</span>` +
      (isCombo ? ' <span class="combo">(kombo +2)</span>' : '') +
      (absorbed ? `, perisai menahan ${absorbed}` : '') + '.');

  if (actor === S.you) {
    S.damageDealt += total;
    S.score += total * 10 + (isCombo ? 25 : 0);
    S.cardsPlayed += 1;
  }
  if (card.heal) {
    actor.hp = Math.min(MAX_HP, actor.hp + card.heal);
    floater(`+${card.heal} ✚`, actor === S.you ? 'you' : 'opp', 'heal');
    sfx.heal();
    log(`${actorName} sembuh <span class="heal">+${card.heal} kesabaran</span>.`);
    if (actor === S.you) S.score += card.heal * 4;
  }
  if (card.shield) {
    actor.shield = Math.min(10, actor.shield + card.shield);
    log(`${actorName} dapat perisai +${card.shield}.`);
  }
  if (card.burn) {
    target.burn += card.burn;
    sfx.burn();
    log(`${targetName} <span class="dmg">terbakar sambal ${card.burn}/ronde</span> 🌶`);
  }
  if (card.energyNext && actor === S.you) {
    S.bonusEnergy += card.energyNext;
    log(`Kopi bekerja: <b>+${card.energyNext} ⚡</b> ronde depan.`);
  }
  if (card.draw) {
    draw(actor, card.draw);
    sfx.draw();
    log(`${actorName} menarik ${card.draw} kartu.`);
  }
  if (card.self) {
    actor.hp -= card.self;
    floater(`−${card.self}`, actor === S.you ? 'you' : 'opp', 'hurt');
    log(`${actorName} ikut kepanasan <span class="dmg">−${card.self}</span>.`);
  }
}

function checkEnd() {
  if (S.opp.hp <= 0 && S.you.hp > 0) return finish(true, 'Kesabaran Bang Jaka habis!');
  if (S.you.hp <= 0 && S.opp.hp > 0) return finish(false, 'Kesabaranmu habis duluan.');
  if (S.you.hp <= 0 && S.opp.hp <= 0) return finish(S.you.hp >= S.opp.hp, 'Dua-duanya tumbang bersamaan!');
  return false;
}

function finish(won, reason) {
  S.over = true;
  if (won) S.score += 200 + Math.max(0, S.you.hp) * 10 + (MAX_ROUND - Math.min(S.round, MAX_ROUND)) * 40;
  renderAll();
  $('end-emoji').textContent = won ? '🏆' : '🌧️';
  $('end-title').textContent = won ? 'Kamu Menang!' : 'Bang Jaka Menang';
  $('end-sub').textContent = won
    ? `${reason} Bang Jaka menyerah, mentraktir kopi, dan minta resep sambalmu.`
    : `${reason} Bang Jaka tersenyum: "Besok coba lagi, gratis es teh."`;
  $('end-stats').innerHTML =
    `<div class="stat-box"><b>${S.score}</b><span>SKOR AKHIR</span></div>` +
    `<div class="stat-box"><b>${S.damageDealt}</b><span>DAMAGE</span></div>` +
    `<div class="stat-box"><b>×${S.bestCombo}</b><span>KOMBO TERBAIK</span></div>` +
    `<div class="stat-box"><b>${Math.min(S.round, MAX_ROUND)}/${MAX_ROUND}</b><span>RONDE</span></div>`;
  setTimeout(() => $('end-screen').classList.remove('hidden'), 650);
  if (won) sfx.win(); else sfx.lose();
  log(won ? '🏆 <b>Kamu menang duel senja ini!</b>' : '🌧️ <b>Bang Jaka memenangkan duel.</b>');
  return true;
}

function selectCard(i) {
  if (!S.started || S.over || S.busy) return;
  S.selected = S.selected === i ? -1 : i;
  sfx.select();
  renderAll();
}

function playSelected() {
  if (!S.started || S.over || S.busy || S.selected < 0) return;
  const card = cardById(S.you.hand[S.selected]);
  if (card.cost > S.energy) { banner('⚡ Energi kurang!'); return; }
  S.energy -= card.cost;
  S.you.hand.splice(S.selected, 1);
  S.you.discard.push(card.id);
  S.selected = -1;
  S.playedYou = card.id;
  sfx.play();
  applyCard(card, S.you, S.opp, 'Kamu', 'Bang Jaka', 'opp');
  renderAll();
  checkEnd();
}

// Bang Jaka's brain: heal when his patience runs low, otherwise swing
// the heaviest affordable menu card; at most two cards a turn.
function oppPick(energy) {
  const affordable = S.opp.hand
    .map((id, i) => ({ card: cardById(id), i }))
    .filter((x) => x.card.cost <= energy);
  if (!affordable.length) return null;
  if (S.opp.hp <= 12) {
    const healers = affordable.filter((x) => x.card.heal)
      .sort((a, b) => b.card.heal - a.card.heal);
    if (healers.length) return healers[0];
  }
  return affordable.sort((a, b) => (b.card.atk + (b.card.burn || 0)) - (a.card.atk + (a.card.burn || 0)))[0];
}

async function endTurn() {
  if (!S.started || S.over || S.busy) return;
  S.busy = true;
  S.selected = -1;
  renderAll();
  banner('Giliran Bang Jaka…');
  sfx.turn();
  await sleep(650);

  let energy = energyForRound(S.round);
  S.lastCat = null;
  for (let plays = 0; plays < 2; plays++) {
    const pick = oppPick(energy);
    if (!pick) break;
    energy -= pick.card.cost;
    S.opp.hand.splice(pick.i, 1);
    S.opp.discard.push(pick.card.id);
    S.playedOpp = pick.card.id;
    sfx.play();
    applyCard(pick.card, S.opp, S.you, 'Bang Jaka', 'Kamu', 'you');
    renderAll();
    if (checkEnd()) { S.busy = false; return; }
    await sleep(900);
  }
  draw(S.opp, 2);

  // Next round: burn ticks, energy refills, you draw.
  S.round += 1;
  if (S.round > MAX_ROUND) {
    S.busy = false;
    if (S.you.hp === S.opp.hp) finish(true, 'Ronde habis, kesabaran seri — tuan rumah mengalah.');
    else finish(S.you.hp > S.opp.hp, `Ronde habis: kesabaranmu ${Math.max(0, S.you.hp)} vs ${Math.max(0, S.opp.hp)}.`);
    return;
  }
  for (const [f, name, side] of [[S.opp, 'Bang Jaka', 'opp'], [S.you, 'Kamu', 'you']]) {
    if (f.burn > 0) {
      const { through } = dealDamage(f, f.burn);
      floater(`🌶 −${through}`, side, 'hurt');
      log(`${name} kepedasan sambal <span class="dmg">−${through}</span>.`);
      f.burn = Math.max(0, f.burn - 1);
      sfx.burn();
    }
  }
  if (checkEnd()) { S.busy = false; renderAll(); return; }
  S.maxEnergy = energyForRound(S.round) + S.bonusEnergy;
  S.energy = S.maxEnergy;
  S.bonusEnergy = 0;
  S.lastCat = null;
  S.combo = 0;
  draw(S.you, 2);
  S.busy = false;
  banner(`RONDE ${S.round}`);
  log(`— <b>Ronde ${S.round}</b> — energi ⚡ ${S.energy}, tarik 2 kartu.`);
  renderAll();
}

function startDuel() {
  newDuel();
  S.started = true;
  $('title-screen').classList.add('hidden');
  $('end-screen').classList.add('hidden');
  $('log').innerHTML = '';
  log('☕ Duel dimulai. Bang Jaka: <b>"Menu apa yang berani kamu lempar?"</b>');
  log('Mainkan kartu sejenis berurutan buat <span class="combo">KOMBO +2</span>.');
  banner('RONDE 1 — GAS!');
  renderAll();
}

// ---------- staged screenshots (?shot=cover|title|win|lose) ----------
function stageShot(name) {
  newDuel();
  S.started = true;
  if (name === 'title') {
    S.started = false;
    $('log').innerHTML = '';
    log('☕ Warung buka. Bang Jaka menunggu penantang.');
    renderAll();
    return;
  }
  $('title-screen').classList.add('hidden');
  // A mid-duel moment: round 4, a pedas combo just landed.
  S.round = 4; S.score = 340; S.combo = 2; S.bestCombo = 2;
  S.damageDealt = 27; S.cardsPlayed = 6;
  S.you.hp = 24; S.you.shield = 3; S.you.burn = 1;
  S.opp.hp = 15; S.opp.shield = 2; S.opp.burn = 3;
  S.maxEnergy = 6; S.energy = 3;
  S.you.hand = ['kopi', 'martabak', 'esteh', 'mie'];
  S.opp.hand = ['gorengan', 'pisang', 'wedang'];
  S.playedYou = 'seblak'; S.playedOpp = 'mie';
  S.selected = 1; S.lastCat = 'pedas';
  $('log').innerHTML = '';
  log('— <b>Ronde 4</b> — energi ⚡ 6 (kopi kemarin bekerja), tarik 2 kartu.');
  log('Bang Jaka memainkan <b>🍜 Mie Goreng</b> — <span class="dmg">5 damage</span>, perisai menahan 2.');
  log('Kamu memainkan <b>🌶️ Sambal Bawang</b> — <span class="dmg">4 damage</span>.');
  log('Kamu memainkan <b>🍲 Seblak Ceker</b> — <span class="dmg">9 damage</span> <span class="combo">(kombo +2)</span>.');
  log('Bang Jaka <span class="dmg">terbakar sambal 3/ronde</span> 🌶');
  renderAll();
  banner('🔥 KOMBO PEDAS +2!');
  floater('−9', 'opp');
  if (name === 'win' || name === 'lose') {
    const won = name === 'win';
    S.opp.hp = won ? 0 : 11;
    S.you.hp = won ? 18 : 0;
    S.score = won ? 860 : 410;
    S.damageDealt = won ? 38 : 24;
    S.round = won ? 6 : 7;
    finish(won, won ? 'Kesabaran Bang Jaka habis!' : 'Kesabaranmu habis duluan.');
    $('end-screen').classList.remove('hidden');
  }
}

// ---------- wire up ----------
function buildTitleFan() {
  const fan = $('title-fan');
  for (const id of ['kopi', 'sambal', 'martabak', 'seblak']) {
    fan.appendChild(cardElement(cardById(id)));
  }
}

$('start-btn').addEventListener('click', startDuel);
$('again-btn').addEventListener('click', startDuel);
$('play-btn').addEventListener('click', playSelected);
$('end-btn').addEventListener('click', endTurn);
$('restart-btn').addEventListener('click', () => { if (S.started) startDuel(); });
$('mute-btn').addEventListener('click', () => {
  $('mute-btn').textContent = toggleMute() ? '🔇 Senyap' : '🔊 Suara';
});
document.addEventListener('keydown', (e) => {
  if (e.key >= '1' && e.key <= '6') selectCard(Number(e.key) - 1);
  else if (e.key === ' ' || e.key.toLowerCase() === 'p') { e.preventDefault(); playSelected(); }
  else if (e.key === 'Enter') { if (!S.started || S.over) startDuel(); else endTurn(); }
  else if (e.key.toLowerCase() === 'r') { if (S.started) startDuel(); }
  else if (e.key.toLowerCase() === 'm') $('mute-btn').click();
});

buildTitleFan();
const shot = params.get('shot');
if (shot) {
  stageShot(shot);
  requestAnimationFrame(() => { window.__shotReady = true; });
} else {
  newDuel();
  $('log').innerHTML = '';
  log('☕ Warung buka. Bang Jaka menunggu penantang.');
  renderAll();
}

// Small handle for automated playtests.
window.WKS = {
  state: () => S,
  start: startDuel,
  select: selectCard,
  play: playSelected,
  endTurn,
  cards: CARDS,
};
