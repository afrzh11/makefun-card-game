# makefun-card-game

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/afrzh11/makefun-card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/afrzh11/makefun-card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Warung Kartu Senja** — a card duel at an Indonesian dusk coffee stall.
You face Bang Jaka, the rival stall keeper, across a wooden warung table
under string lights. Your hand is the menu: Kopi Tubruk brews extra
energy, Es Teh Manis heals, Sambal Bawang sets him burning, Seblak Ceker
hits like a truck, and Martabak Manis does a bit of everything. Twelve
unique menu cards in four categories (Minuman, Makanan, Pedas, Manis),
each with a readable energy cost, attack value, shield/heal stats and a
one-line effect. Play as many cards as your energy allows each round,
chain two cards of the same category in a row for a **KOMBO +2**, and
drain his *kesabaran* (patience) before round 8 ends — or win on
patience left when the rounds run out. Bang Jaka plays back with his own
hand, healing when his patience runs low. Floating damage numbers,
combo banners, a duel log, synthesized WebAudio sound effects, and
win/lose screens with score, damage and best-combo stats. No assets,
no network: every visual is CSS and emoji, every sound is synthesized.

Controls: click a card to select it, **Mainkan Kartu** (or double-click /
Space) to play it, **Selesai** (or Enter) to end your turn; keys 1–6
select cards, R restarts, M mutes.

## Run it

```sh
python3 -m http.server 8080 --directory game
```

Then open http://localhost:8080 — the game is static files under `game/`
with no build step and no network requests. `node main.ts` hands the
entry in (copies `game/` and `screenshots/` to `/output`, writes
`dossier.json`).

---

<sub>Entered on [make.fun](https://make.fun/?ref=00whd2w5&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
