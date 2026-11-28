# DraftForge: Fearless Draft & Scouting Board

**Cloud9 x JetBrains "Sky's The Limit" Hackathon 2026, Category 2: Macro Scouting & Draft Management System**
*Blueprint: Modular Draft Organizer, with Fearless Draft rules*

## Inspiration

Fearless Draft changed how series are prepared. A champion picked in Game 1 is gone for both teams for the rest of the series. A coaching staff now has to think about the whole series, not one draft at a time: which comfort picks to spend early, which opponent priorities to deny for good, and how thin each role's pool gets by Game 3 or Game 5. Most staffs still track this on spreadsheets and whiteboards. We wanted one fast, clear board a coach can drive live, from the first ban of Game 1 to the post-series review.

## What it does

DraftForge is a static web app with no backend and no sign-in. It runs on a laptop in the staff room or on any static host.

1. **Tournament draft board.** Blue and Red sides in standard pick/ban order: 3 bans each, picks B-R-R-B-B-R, 2 bans each, picks R-B-B-R. That makes 5 bans and 5 picks per side over 20 steps. The active slot pulses, a progress bar shows all 20 steps, "No ban" is supported, and **Undo** (or Ctrl/Cmd+Z) steps back one action.
2. **Fearless series mode (Bo3/Bo5).** Every champion picked in an earlier game is locked for **both** teams. Locks are shown clearly: a "Fearless locked" strip lists each champion with the game it was used in (G1, G2…), and locked tiles in the grid are greyed out and struck through, with a tooltip naming the team and game. The coach records each game's winner, and the losing team chooses side for the next game.
3. **Team pools & opponent scouting.** For both teams: champion pools by role, comfort picks (★), priority picks, first-pick tendencies, and free-text scouting notes. Everything autosaves to `localStorage` and can be exported or imported as JSON, so an analyst can prepare a scouting file and hand it to the head coach.
4. **Explainable draft suggestions.** For the side that is acting, DraftForge ranks the available champions and shows **why**, as reason chips with points: "+30 In SKY Mid pool", "+18 Denies IRN priority", "+12 Fearless: IRN has 1 Bot option left", "−10 Fearless: only 2 Mid left in pool, save it?". One click locks a suggestion in.
5. **Series summary.** A scoreboard, every game's sides, bans, and picks with roles, Fearless pool usage per role, remaining pool depth (thin pools flagged), and opponent priorities denied. Export as Markdown or JSON, or print to PDF.

## How it solves the category problem

The category asks for a draft management system that supports macro scouting and Fearless Draft. DraftForge covers that loop end to end:

- **Before the series (scouting):** an analyst records the opponent's priority picks, first-pick tendencies, comfort champions, and role pools, along with our own pools. Because it's plain JSON, a scouting file can be versioned, shared, and re-imported.
- **During the draft (organizer):** the board follows tournament order exactly, so it can be used live or for mock drafts. Suggestions turn the scouting into concrete ban and pick options, and every reason is shown, so the coach stays in control.
- **Across the series (Fearless):** the app tracks which champions each team has spent, locks them automatically, and makes Fearless cost part of the ranking. It flags when our pool in a role is running thin, rewards bans that squeeze an opponent's thin pool, values picks that deny an opponent priority for the rest of the series, and recognises a decider game where nothing needs saving.
- **After the series (review):** the summary page is a ready-made review document showing what was spent, what was denied, and how deep each role's pool still is.

It is modular by design. Draft rules (`draft.ts`), suggestion heuristics (`suggest.ts`), data loading (`data/`), and storage (`storage.ts`) are separate modules, so a team can swap in its own weights, role map, or data source without touching the UI.

## Methodology / approach

- **Rules first.** The pick/ban order is a single 20-step table, and every view of a game is derived from the list of actions. That makes Undo trivial, keeps saved data small, and makes Fearless locks a pure function of the earlier games' picks.
- **Role inference.** Data Dragon has no lane data, so we bundle an approximate role map and let each team's pool override it. Open roles are found by assigning a team's picks to distinct roles, trying every permutation (at most 120) and keeping the lowest-cost fit.
- **Transparent heuristics over black-box predictions.** Each suggestion score is a sum of a few named, fixed-weight reasons. These cover role need, pool comfort, opponent priority, first-pick tendencies, and Fearless scarcity. Coaches can audit every point, and the weights are documented in the README and in one `WEIGHTS` object.
- **Live data, offline-safe.** At runtime the app fetches the latest Data Dragon version and champion list. It caches the last good copy and ships a small bundled fallback list, so a draft never fails because of network trouble at a venue.
- **Built for the room.** Dark theme, high contrast, large active-slot cues, and a layout tuned for 1280×720, so it reads well on a projector or a screen share.

## How we built it

Vite + React 18 + TypeScript, no runtime dependencies beyond React, and plain CSS. State is a single serialisable object persisted to `localStorage`. The demo video is a real screen recording of the production build, driven by a scripted browser session with captions added on top.

## Challenges

- Getting the open-role logic right for flex picks without any lane data from the API.
- Making Fearless locks clear at a glance without hiding the champion grid.
- Keeping the suggestions honest: simple enough to explain and still useful in a real draft.

## What's next

- Per-player pools and champion mastery tiers
- Importing scouting data from match-history exports
- Side-selection and first-pick analytics across many series
- A shared live board for analyst + coach

## JetBrains tools used

- **JetBrains WebStorm (2026.3):** Used to open the project, run full-project Code Inspections and Problems analysis across TypeScript, React, HTML, and CSS, and verify builds.
- **JetBrains Air & Junie:** Used Junie inside JetBrains Air to act on inspection findings and tighten code quality and dependency hygiene:
  - Refactored `onImport` in `src/components/TeamsView.tsx` to eliminate the local throw/catch pattern flagged by inspections.
  - Replaced subpixel CSS typography values with relative units (`em`/`rem`) in `src/styles.css`.
  - Normalized the favicon reference in `index.html`.
  - Upgraded `vite` from `^5.4.11` to `^6.4.6` in `package.json` / `package-lock.json` and verified the production TypeScript check and Vite bundle (`dist/`).

## Built with

`typescript` · `react` · `vite` · `css` · `riot-data-dragon` · `localstorage` · `webstorm` · `junie`

## Legal

DraftForge isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games and all associated properties are trademarks or registered trademarks of Riot Games, Inc. Champion data and images come from Riot's public Data Dragon CDN. DraftForge uses no Riot logos. Sample teams are fictional. Code is MIT licensed.
