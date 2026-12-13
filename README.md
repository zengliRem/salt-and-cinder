# Salt & Cinder

[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600) [![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/zenglirem/salt-and-cinder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600) [![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/zenglirem/salt-and-cinder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

A roguelike deckbuilder set in the Drowned Archive. You are the tide
cartographer, charting a route down ten flooded floors of stacks:
build your deck card by card, read each enemy's intent before it lands,
spend your energy wisely, rest, shop, brave elites for relics — and
face the Archivist Below, whose ledger is due.

## How to play

Serve the game folder and open it in a desktop browser:

```sh
node serve.ts        # then open http://localhost:8080
```

- **Map:** click a glowing room to travel. Fights, elites (relic
  rewards), rest nooks (heal or upgrade a card), salvage shops and
  strange events branch toward the boss.
- **Combat:** click a card to play it (keys 1–9 work too). Attack cards
  ask for a target when several enemies stand. The badge over each
  enemy is its intent — the damage, block, buff or debuff coming next.
- **Energy:** the amber orb. Cards cost energy; unspent energy is lost.
- **Deck building:** after each battle, add one of three cards (or
  skip). 27 cards across attacks, skills and powers combine into
  plans: Brine that ticks down, Vulnerable + multi-hits, Block engines,
  extra draw and energy.
- **Relics & potions:** passive treasures from elites and shops;
  potions in the top bar are clicked mid-combat.
- `E` ends the turn, `D` views your deck, `M` mutes, `Esc` cancels
  targeting. Add `?seed=123` to the URL to replay a run.

Everything is original and drawn in code — no libraries, no network
requests, sound synthesised with WebAudio. Source layout: `game/src/`
holds the card/enemy definitions, the pure rules engine, the canvas
renderer, input, audio and screenshot staging, one job per file.

## License

MIT — see `LICENSE`.
