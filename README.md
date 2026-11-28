# DraftForge

**Fearless draft board, team pools, opponent scouting, and explainable draft suggestions for League of Legends coaches.**

Built for the Cloud9 x JetBrains "Sky's The Limit" Hackathon 2026, Category 2: *Macro Scouting & Draft Management System* (Modular Draft Organizer blueprint with Fearless Draft support).

DraftForge is a static single-page web app (Vite + React + TypeScript). It needs no backend and no account: everything is stored in the browser's `localStorage` and can be exported or imported as JSON.

## Features

| Area | What it does |
|---|---|
| **Draft board** | Tournament pick/ban order: Blue and Red sides, 2 ban phases, 5 bans and 5 picks each (B-R-B-R-B-R bans → B-R-R-B-B-R picks → R-B-R-B bans → R-B-B-R picks). The active slot is highlighted, a 20-step progress bar tracks the draft, "No ban" skips a ban, and **Undo** (or Ctrl/Cmd+Z) steps back one action. |
| **Fearless series** | Bo3 or Bo5. Champions picked in earlier games are locked for **both** teams in later games. Locks show in a "Fearless locked" strip with the game number (G1, G2, …) and as greyed-out, struck-through tiles in the grid. Record each game's winner; the losing team chooses side for the next game. |
| **Teams & Scouting** | Two editable team profiles: name, tag, champion pools per role (Top/Jungle/Mid/Bot/Support), comfort picks (★), and scouting notes: priority picks, first-pick tendencies, and free-text notes. Autosaved to `localStorage`, with **JSON import/export** and a sample data set. |
| **Draft suggestions** | Ranks the champions still available for the side that is acting, using simple, transparent heuristics. Every point comes with a visible reason chip, such as "+30 In SKY Mid pool" or "+12 Fearless: IRN has 1 Bot option left". Click a suggestion to lock it in. |
| **Series summary** | Scoreboard, every game's sides, bans, and picks with inferred roles, Fearless pool usage per role, remaining pool depth (thin pools flagged), and opponent priorities denied. Export as **Markdown** or **JSON**, or **Print / PDF**. |

## Run it

Requires Node.js 18+ (tested with Node 22).

```bash
npm install
npm run dev        # dev server at http://localhost:5173
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build at http://localhost:4173
```

`dist/` is fully static (built with `base: './'`), so you can host it anywhere (GitHub Pages, Netlify, S3) or serve it locally:

```bash
npx serve dist     # or: python3 -m http.server -d dist 8080
```

## Champion data

- At startup the app fetches the latest version from `https://ddragon.leagueoflegends.com/api/versions.json`, then `cdn/<version>/data/en_US/champion.json`. Champion square images come from `cdn/<version>/img/champion/<id>.png`.
- The last successful download is cached in `localStorage`. If Data Dragon can't be reached and there is no cache, the app falls back to a **bundled list of 50 champions** (`src/data/fallback.ts`). Icons that fail to load show the champion's initials instead.
- Data Dragon has no lane or role data, so DraftForge bundles an approximate role map (`src/data/roles.ts`). Champions missing from the map get a role guessed from their Data Dragon class tags. A team's own pool always overrides the map: if a team lists a champion in its Top pool, that is its role for that team.

## Suggestion heuristics

All weights live in `src/suggest.ts` (`WEIGHTS`). A champion's score is the sum of its reasons, and each reason is shown in the UI.

**Picks** (for the acting team; only champions that fit one of the team's still-open roles):

| Reason | Points |
|---|---|
| Fills an open role as its primary role / secondary role | +20 / +12 |
| In the team's pool for that role | +30 |
| Comfort pick | +15 |
| Denies an opponent priority pick | +18 |
| Fearless: denying it also locks it from the opponent for the rest of the series | +6 |
| Flex pick (fits 2+ open roles) | +6 |
| Fearless scarcity: only ≤2 pool options left in that role while more games may follow ("save it?") | −10 |
| Fearless decider game: nothing left to save | +5 |

**Bans** (against the opponent):

| Reason | Points |
|---|---|
| Opponent priority pick | +35 |
| In the opponent's pool / opponent comfort | +15 / +12 |
| Opponent first-pick tendency (ban phase 1) | +15 |
| Ban phase 2: fits a role the opponent still needs / opponent already filled that role | +12 / −15 |
| Fearless: the opponent has ≤2 options left in that role | +12 |
| Also in our own pool (pick it instead?) | −20 |

Open roles are worked out by assigning each team's picks to distinct roles. The app tries every role permutation (at most 5! = 120) and keeps the cheapest, preferring the team's pool roles, then primary roles, then secondary roles.

## Project structure

```
src/
  App.tsx                 layout, tabs, series bar, data loading
  draft.ts                pick/ban order, game view, Fearless locks, role assignment
  suggest.ts              transparent suggestion heuristics
  storage.ts              localStorage, JSON validation, sample teams
  data/ddragon.ts         Data Dragon fetch + cache + fallback
  data/roles.ts           bundled approximate role map
  data/fallback.ts        bundled 50-champion fallback list
  components/             DraftView, TeamsView, SummaryView, shared UI
demo-tools/               Playwright + ffmpeg scripts used to record demo.mp4
```

## Legal

DraftForge isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games and all associated properties are trademarks or registered trademarks of Riot Games, Inc.

Champion data and images are from Riot Games' public Data Dragon CDN. DraftForge uses no Riot logos. The sample teams ("Skyline Academy", "Ironclad Esports") are fictional.

Code is released under the [MIT License](LICENSE).
