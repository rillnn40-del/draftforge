# DraftForge: demo video script (2:35, 1280×720)

`demo.mp4` is a real screen recording of the production build (`dist/`), driven by a scripted Playwright session in headless Chromium. The captions below are overlaid on the page during recording. Nothing in the video is AI-generated footage. The audio is a quiet generated ambient tone (no voice-over).

If you record your own voice-over, read the **Narration** column. It follows the same beats.

| # | Time | On screen | Caption | Narration (optional) |
|---|---|---|---|---|
| 1 | 0:00–0:04 | Empty Draft Board, champion grid loaded live from Data Dragon | "DraftForge: Fearless draft board & scouting for coaches" | "DraftForge is a draft board and scouting tool built for Fearless series. It's a static web app: no backend, and champion data comes live from Riot's Data Dragon." |
| 2 | 0:04–0:09 | Open **Teams & Scouting**, click **Load sample teams** | "Step 1: set up both teams" | "First, set up both teams: champion pools by role, comfort picks, and scouting notes on the opponent." |
| 3 | 0:09–0:15 | Add **Ryze** to Ironclad's Priority list, append to the notes, star Taliyah as a comfort pick | "Scouting: add an opponent priority pick" | "Priority picks and first-pick tendencies feed straight into the ban suggestions." |
| 4 | 0:15–0:18 | Hover **Export JSON** | "Saved in localStorage automatically" | "Everything autosaves, and the whole setup exports to JSON to share with the staff." |
| 5 | 0:18–0:22 | Back to **Draft Board**; series bar shows Best of 3 + Fearless on | "Best of 3 with Fearless Draft on" | "Best of 3, Fearless: a champion picked in one game is gone for both teams for the rest of the series." |
| 6 | 0:22–1:03 | **Game 1** (SKY blue vs IRN red), tournament order, mostly by clicking suggestions; a misclick (Ahri) is undone | "Game 1: tournament pick/ban order" → "Pick phase: suggestions switch to picks" → "Misclick? One click (or Ctrl+Z) undoes the last action" → "Ban phase 2: bans target the roles the opponent still needs" | "Three bans each, six picks, two more bans, four picks. Each suggestion shows its reasons and points. Misclick? Undo." |
| 7 | 1:03–1:09 | Record **SKY won**; losing team takes blue for Game 2 | "Draft complete: record the result" → "Losing team chooses side for the next game" | "Record the winner, and the losing team picks side." |
| 8 | 1:09–1:20 | **Game 2**: Fearless lock strip with G1 badges; search "Or" shows Orianna locked, greyed out and struck through | "Game 2: all 10 Game 1 picks are now Fearless-locked" → "Orianna can't be picked again by either team this series" | "All ten Game 1 picks are locked for both teams. You see them in the lock strip and greyed out in the grid." |
| 9 | 1:20–1:49 | Game 2 drafted. Ban phase 2 shows "+12 Fearless: SKY has 2 Jungle options left". Viego shows "−10 Fearless: only 1 Jungle left in pool, save it?" and is picked anyway. | "Ban phase 2: +12 for squeezing a thin opponent pool" → "Picks carry a Fearless cost too" | "Now suggestions weigh Fearless cost: bans that squeeze a thin pool, and a warning before you spend your last option in a role. The coach still decides." |
| 10 | 1:49–2:21 | IRN win Game 2 → **Game 3** decider with 20 locks, drafted quickly; SKY win 2–1 | "1–1. Game 3 is the decider" → "Game 3: 20 champions locked" → "SKY win the series 2–1" | "Game 3: twenty champions locked. In a decider there's nothing left to save." |
| 11 | 2:21–2:31 | **Series summary**: scoreboard, three draft cards, Fearless usage per role, remaining pool depth; click **Export Markdown** | "Series summary…" → "Fearless pool usage per role…" → "Export as Markdown, JSON, or print to PDF" | "The summary has every draft, Fearless pool usage, and what's left in each role. Export it for the review." |
| 12 | 2:31–2:35 | Closing caption | "DraftForge: Vite + React + TypeScript · Riot Games Data Dragon · MIT licensed" | "That's DraftForge." |

## Drafts used in the recording

Sample teams are fictional: **Skyline Academy (SKY)** and **Ironclad Esports (IRN)**.

- **Game 1** (SKY blue): bans Sylas, Azir, Corki, Kalista, Lee Sin, Vi / Varus, Ryze, Rell, Nidalee. SKY: K'Sante, Orianna, Sejuani, Xayah, Rakan. IRN: Zeri, Thresh, Aatrox, Yone, Wukong. **SKY win.**
- **Game 2** (IRN blue): bans Azir, Sylas, Kalista, Corki, Vi, Lee Sin / Akali, Maokai, Nidalee, Nautilus. IRN: Gwen, Jinx, Leona, Ryze, Xin Zhao. SKY: Varus, Taliyah, Renekton, Viego, Braum. **IRN win.**
- **Game 3** (SKY blue): bans Sylas, Azir, Corki, Kalista, Lee Sin, Vi / Rell, Akali, Nautilus, Lucian. SKY: Maokai, Syndra, Jhin, Alistar, Gnar. IRN: Nidalee, Kai'Sa, Karma, Jayce, Hwei. **SKY win 2–1.**

## How the video was produced

1. `npm run build`, then serve `dist/` on `http://127.0.0.1:4173`.
2. A Playwright (Python) script opens a 1280×720 headless Chromium page with video recording on. It clicks through the real UI with a visible pointer, and injects caption and pointer overlays as page elements (they are not part of the app).
3. ffmpeg trims the loading frames, encodes H.264 (yuv420p, CRF 20, `+faststart`), and mixes in a soft generated sine-pad tone with fades.
