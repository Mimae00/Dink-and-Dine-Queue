# 🏓 Dink &amp; Dine — Pickleball Queue

A front-end-only pickleball queue manager. No server, no database: everything
runs in the browser and is saved to `localStorage`, so it can be hosted for free
on GitHub Pages.

## What it does

- **Setup popup** on first load: choose how many courts you're using, the total
  number of players, and the session's **start and end time** on the real clock
  (e.g. 6:00 PM – 7:00 PM, required, at least 15 min apart). Then add every
  player with a name and gender.
- **Session clock**: a countdown in the top bar shows time left until the end
  time, based on the real clock — so setting up at 6:10 PM for a 6 PM start
  already reads 50 minutes, late or not. At **15 minutes left** it turns red, a
  banner warns you, and the queue stops adding new games so things wind down to
  fit the time. Games target ~15 minutes each (the court timer turns red past
  that) but may run over.
- **Players sidebar** lists everyone with their win/loss record and gender. Each
  player must **check in** to be eligible; players in a live game show "Playing"
  and those booked in an upcoming game show "Queued". You can add players any
  time. Duplicate names (case-insensitive) are rejected.
- **Fixed Partner** (green button in the sidebar): pair two players so they're
  always put on the same team in every generated game. Paired players are shown
  with a 🔗, and they enter and leave games together — if one isn't available,
  neither is picked until you remove the pairing.
- **Fix Game** (blue button in the sidebar): hand-pick a specific matchup —
  Team A vs Team B (e.g. you + player 2 vs player 3 + player 4). It's inserted
  **2nd** in the queue, keeping the current next game first. Existing queued
  games are kept: if one already includes a player you picked, only that player
  is swapped out for a random free player so the game keeps its place (nobody is
  double-booked). The fix game shows **🎯 ready** once all four players are free
  to play, or **🎯 waiting** while some are still on a court.
- **Import from text file** (on setup and in the sidebar): one player per line,
  a name then `M` or `F` — e.g. `Michael M`, `mae F`, `Mary Jane female`. Commas
  are fine, and a line with no gender defaults to male. Names already on the
  roster are skipped.
- **Automatic queue**: the **Next Games** list builds itself. Once players are
  checked in it keeps a ready game queued per court, each made of random teams —
  **Mixed** (man + woman vs man + woman), **Men's** or **Women's** when the
  players allow it, otherwise an **Open** game. Queued games only use players who
  are free, so each one is ready to start on any open court.
- **Pause / Resume**: the button in the Next Games panel pauses auto-queueing
  when someone has to leave or you want to change a line-up. While paused the
  queue is frozen so you can edit safely; resume to carry on.
- **Courts** are started manually: each open court has a **Start next game**
  button that drops the next ready queued game onto it. The panel shows who's
  playing and a live timer per game (red past the ~15-minute target).
- **Add Court** (sidebar): add a court mid-session via a popup that picks a
  **start and end time on the hour**, within the session (e.g. rent an extra
  court 9–10 PM inside a 7–10 PM session). A court whose start time hasn't
  arrived yet shows as **Upcoming** and is disabled until then; when its end
  time passes it shows **Closed** and takes no new games (a game already in play
  can finish). Each court shows its time window.
- **Disable a court** (⏸ on the court): take a court out for a chosen window,
  on the hour, starting from the next hour (e.g. at 7:33 PM you can disable it
  8–9, 9–10, or 8–10). While disabled it shows **Disabled until …** and takes no
  games; it reopens automatically afterward. The popup lists active disable
  windows so you can remove one to re-enable early.
- **Fair rotation + rest rule**: players are chosen so whoever has played/waited
  least goes next, and anyone currently on a court is picked last so a queued
  game never traps a player who's still playing. Nobody is booked into a 3rd
  game while they already have 2 pending.
- **Finish a game**: click the court, enter both scores. The winner is taken
  from the higher score, and each player's win/loss and points update.
- **Edit a game** (ongoing or queued): the ✎ on a court, or "edit" on a queued
  game, opens a popup. **Check out** a player who has to leave (they're removed
  and marked unavailable), then fill the open spot from the available players or
  press **Regenerate open spots** to auto-fill just the vacated slots while
  keeping everyone else. You can also cancel the game outright. The game's type
  updates to match the new line-up.
- **Light / dark theme**: toggle with the 🌙 / ☀️ button (top-right, and on the
  setup screen). Your choice is remembered across sessions.
- **Leaderboard / History tabs** (bottom panel): switch between the standings
  and a list of every finished game (newest first, with scores and the winner
  highlighted). Hit **edit** on any past game to fix a wrong score — the stats
  rewind and reapply automatically, so win/loss and points stay correct.
- **End Session**: the 🏁 button (top bar, and highlighted when the session
  clock runs out) opens a wrap-up popup — the **Top 5 players**, then the **full
  leaderboard**, then a **thank-you** with the champion and total games played.
  From there you can start a new session.
- **Phone friendly**: on small screens the layout stacks, the Players panel
  collapses into a tap-to-open dropdown (showing the checked-in count) so it
  doesn't push the courts and queue down, the leaderboard tightens to fit, and
  the top bar, cards and modals reflow for a comfortable touch layout.

## Run locally

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually http://localhost:5173).

## Deploy to GitHub Pages (free)

1. Create a GitHub repo and push this project to the `main` branch.
2. In the repo: **Settings → Pages → Build and deployment → Source: GitHub
   Actions**.
3. Push to `main`. The included workflow (`.github/workflows/deploy.yml`) builds
   the app and publishes it. The site appears at
   `https://<your-username>.github.io/<repo-name>/`.

The workflow sets Vite's `base` to your repo name automatically, so asset paths
work on a project page. If you run `npm run build` by hand and your repo name
differs, set the base yourself: `VITE_BASE=/your-repo/ npm run build`.
