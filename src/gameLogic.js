// Pure helpers for match rules, player availability and auto-matching.

// A player may be committed to at most this many games (playing + queued) at
// once. This is the "rest" rule: once someone is booked in 2 games they can't
// be pulled into a 3rd until one of theirs finishes.
export const MAX_COMMITMENT = 2

// Target length of a single game, used for the per-game court timer. Games may
// run longer than this.
export const GAME_MINUTES = 15

// Stop queueing new games once this little session time remains. Games already
// queued can still be started and played (and may run past the end).
export const QUEUE_STOP_MINUTES = 10

// Milliseconds left until the session's real end time (Infinity if not set).
// Based on the wall clock, so it counts down correctly no matter when setup
// happened — set 6pm–7pm and finish setup at 6:10pm and it already reads 50:00.
export function sessionRemainingMs(state, now = Date.now()) {
  if (!state.sessionEnd) return Infinity
  return state.sessionEnd - now
}

export const GAME_TYPES = {
  mixed: { key: 'mixed', label: 'Mixed Doubles' },
  mens: { key: 'mens', label: "Men's Doubles" },
  womens: { key: 'womens', label: "Women's Doubles" },
  open: { key: 'open', label: 'Open Game' },
}

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
}

// Parse a plain-text roster. One player per line: a name followed by a gender
// token (M / F / male / female). Commas or spaces separate them, so
// "Michael M", "mae, F" and "Mary Jane female" all work. If no gender token is
// found the line defaults to male. Returns [{ name, gender }].
export function parsePlayerList(text) {
  const out = []
  for (const raw of String(text).split(/\r?\n/)) {
    const tokens = raw.trim().split(/[\s,]+/).filter(Boolean)
    if (tokens.length === 0) continue
    let gender = 'M'
    let nameTokens = tokens
    const last = tokens[tokens.length - 1].toLowerCase()
    if (['m', 'male', 'f', 'female'].includes(last)) {
      gender = last[0] === 'f' ? 'F' : 'M'
      nameTokens = tokens.slice(0, -1)
    }
    const name = nameTokens.join(' ').trim()
    if (name) out.push({ name, gender })
  }
  return out
}

// Decide which parsed players to add: skip names already present (case
// insensitive) and anything past the remaining capacity. Returns the accepted
// list plus counts for user feedback.
export function mergeParsedPlayers(existingNames, parsed, remainingSlots) {
  const seen = new Set(existingNames.map((n) => n.trim().toLowerCase()))
  const toAdd = []
  let duplicates = 0
  let over = 0
  for (const p of parsed) {
    const key = p.name.trim().toLowerCase()
    if (!key) continue
    if (seen.has(key)) {
      duplicates += 1
      continue
    }
    if (toAdd.length >= remainingSlots) {
      over += 1
      continue
    }
    toAdd.push(p)
    seen.add(key)
  }
  return { toAdd, added: toAdd.length, duplicates, over }
}

export function playersInGame(game) {
  if (!game) return []
  return [...game.teamA, ...game.teamB]
}

// Ids of players on a court right now.
export function activePlayerIds(state) {
  const ids = new Set()
  Object.values(state.activeGames).forEach((g) =>
    playersInGame(g).forEach((id) => ids.add(id)),
  )
  return ids
}

// How many games (active + queued) each player is currently booked into.
export function commitmentMap(state) {
  const map = {}
  const add = (g) => playersInGame(g).forEach((id) => (map[id] = (map[id] || 0) + 1))
  Object.values(state.activeGames).forEach(add)
  state.queue.forEach(add)
  return map
}

// A court's state right now: before its start -> upcoming, after its end ->
// closed, inside a manual disabled window -> disabled, otherwise open. `until`
// is the time the current non-open state lasts to.
export function courtStatus(court, now) {
  if (court.startsAt && now < court.startsAt) return { state: 'upcoming', until: court.startsAt }
  if (court.endsAt && now >= court.endsAt) return { state: 'closed', until: court.endsAt }
  const d = (court.disabled || []).find((w) => now >= w.startsAt && now < w.endsAt)
  if (d) return { state: 'disabled', until: d.endsAt }
  return { state: 'open' }
}

export function isCourtOpen(court, now) {
  return courtStatus(court, now).state === 'open'
}

// A queued game can start on a court only if none of its players are busy on
// another court at this moment.
export function isGameStartable(game, activeIds) {
  return playersInGame(game).every((id) => !activeIds.has(id))
}

// Checked-in players who still have room for another booking (rest rule).
export function eligiblePlayers(state) {
  const commit = commitmentMap(state)
  return state.players.filter((p) => p.checkedIn && (commit[p.id] || 0) < MAX_COMMITMENT)
}

function shuffle(list) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// Read the game type from a fixed team arrangement (respects who is paired with
// whom): each team one man + one woman -> Mixed, all four men -> Men's, all four
// women -> Women's, anything else -> Open.
export function typeFromTeams(teamA, teamB, byId) {
  const all = [...teamA, ...teamB].map((id) => byId[id]?.gender)
  if (all.every((g) => g === 'M')) return 'mens'
  if (all.every((g) => g === 'F')) return 'womens'
  const mf = (t) => {
    const g = t.map((id) => byId[id]?.gender)
    return g.includes('M') && g.includes('F')
  }
  return mf(teamA) && mf(teamB) ? 'mixed' : 'open'
}

// Build teams from 4 chosen players. Teams are random. The game type is read
// from the genders that came out: 2+2 -> Mixed (one of each per team), all men
// -> Men's, all women -> Women's, anything else -> Open (rule ignored).
function buildTeams(picks) {
  const males = picks.filter((p) => p.gender === 'M')
  const females = picks.filter((p) => p.gender === 'F')

  if (males.length === 2 && females.length === 2) {
    const m = shuffle(males)
    const f = shuffle(females)
    return { type: 'mixed', teamA: [m[0].id, f[0].id], teamB: [m[1].id, f[1].id] }
  }
  const order = shuffle(picks)
  const ids = order.map((p) => p.id)
  let type = 'open'
  if (males.length === 4) type = 'mens'
  else if (females.length === 4) type = 'womens'
  return { type, teamA: [ids[0], ids[1]], teamB: [ids[2], ids[3]] }
}

// Keep the queue topped up automatically. Courts are filled manually, so this
// only adds upcoming games. Each new game is made of players who are completely
// free, so every queued game is ready to drop onto any open court and never
// reserves someone who is busy. Returns a new state when something changed, or
// the same reference when nothing did (so a React effect settles, not loops).
// Does nothing while the queue is paused or before setup.
export function autoAdvance(state, now = Date.now()) {
  if (!state.setupComplete || state.queuePaused) return state

  // Stop queueing new games in the final stretch so the queue winds down.
  // Already-queued games can still be started on a free court and played.
  if (sessionRemainingMs(state, now) < QUEUE_STOP_MINUTES * 60000) return state

  let queue = [...state.queue]
  let changed = false
  // only buffer games for courts that are open right now
  const buffer = state.courts.filter((c) => isCourtOpen(c, now)).length
  let guard = 0
  while (queue.length < buffer && guard++ < 50) {
    const working = { ...state, queue }
    const g = generateRandomGame(working)
    if (!g) break
    const commit = commitmentMap(working)
    if (playersInGame(g).some((id) => commit[id])) break // would reuse a busy player
    queue = [...queue, { ...g, id: uid('game') }]
    changed = true
  }

  return changed ? { ...state, queue } : state
}

// Apply (sign = +1) or undo (sign = -1) a finished game's effect on player
// records. Editing a past result undoes the old scores then applies the new.
export function applyResult(players, entry, sign) {
  const aWon = entry.scoreA > entry.scoreB
  const winners = aWon ? entry.teamA : entry.teamB
  const losers = aWon ? entry.teamB : entry.teamA
  const winScore = Math.max(entry.scoreA, entry.scoreB)
  const loseScore = Math.min(entry.scoreA, entry.scoreB)
  return players.map((p) => {
    if (winners.includes(p.id)) {
      return {
        ...p,
        wins: p.wins + sign,
        gamesPlayed: p.gamesPlayed + sign,
        pointsFor: p.pointsFor + sign * winScore,
        pointsAgainst: p.pointsAgainst + sign * loseScore,
      }
    }
    if (losers.includes(p.id)) {
      return {
        ...p,
        losses: p.losses + sign,
        gamesPlayed: p.gamesPlayed + sign,
        pointsFor: p.pointsFor + sign * loseScore,
        pointsAgainst: p.pointsAgainst + sign * winScore,
      }
    }
    return p
  })
}

// Rank players for the leaderboard: most wins, then win rate, then point
// differential, then fewest losses, then name. Returns a sorted copy.
export function rankPlayers(players) {
  const rate = (p) => (p.wins + p.losses ? p.wins / (p.wins + p.losses) : 0)
  const diff = (p) => p.pointsFor - p.pointsAgainst
  return [...players].sort(
    (a, b) =>
      b.wins - a.wins ||
      rate(b) - rate(a) ||
      diff(b) - diff(a) ||
      a.losses - b.losses ||
      a.name.localeCompare(b.name),
  )
}

// Work out a game's type from a fixed 4-player line-up, without reshuffling.
export function deriveGameType(ids, playersById) {
  const genders = ids.map((id) => playersById[id]?.gender)
  const m = genders.filter((g) => g === 'M').length
  const f = genders.filter((g) => g === 'F').length
  if (m === 2 && f === 2) return 'mixed'
  if (m === 4) return 'mens'
  if (f === 4) return 'womens'
  return 'open'
}

// Auto-generate the next game. The queue decides who plays and who partners
// whom (random teams). Players are chosen by a rotation score so the people
// who have played/waited least go first; it may borrow up to 2 players who are
// already in a current or queued game (so small groups keep mixing), but never
// books anyone who already has 2 games pending. Returns { type, teamA, teamB }
// or null if fewer than 4 players are eligible.
export function generateRandomGame(state) {
  const commit = commitmentMap(state)
  const active = activePlayerIds(state)
  const byId = {}
  state.players.forEach((p) => (byId[p.id] = p))
  const eligible = state.players.filter(
    (p) => p.checkedIn && (commit[p.id] || 0) < MAX_COMMITMENT,
  )
  if (eligible.length < 4) return null

  // fixed partners: a player paired here must play on the same team as their
  // partner, and can't play at all this round unless the partner is also free
  const partnerOf = {}
  ;(state.fixedPairs || []).forEach(([a, b]) => {
    partnerOf[a] = b
    partnerOf[b] = a
  })
  const eligibleSet = new Set(eligible.map((p) => p.id))

  // Players currently ON a court rank last, so a new game stays startable on an
  // open court. Otherwise the least-used (rotation load) go first.
  const tier = (p) => (active.has(p.id) ? 1 : 0)
  const load = (p) => p.gamesPlayed + (commit[p.id] || 0)

  // group eligible players into units: a fixed pair (both eligible) is one unit
  // that fills a whole team; everyone else is a single
  const seen = new Set()
  const units = []
  for (const p of eligible) {
    if (seen.has(p.id)) continue
    const q = partnerOf[p.id]
    if (q !== undefined) {
      if (eligibleSet.has(q) && !seen.has(q)) {
        const partner = byId[q]
        units.push({
          pair: true,
          players: [p, partner],
          tier: Math.max(tier(p), tier(partner)),
          load: (load(p) + load(partner)) / 2,
        })
        seen.add(p.id)
        seen.add(q)
      } else {
        seen.add(p.id) // partner unavailable -> this player sits out
      }
    } else {
      units.push({ pair: false, players: [p], tier: tier(p), load: load(p) })
      seen.add(p.id)
    }
  }

  units.sort((a, b) => a.tier - b.tier || a.load - b.load || Math.random() - 0.5)

  // greedily fill two team slots: a pair fills one team, two singles fill one
  const filled = []
  let pending = []
  for (const u of units) {
    if (filled.length === 2) break
    if (u.pair) {
      filled.push({ ids: [u.players[0].id, u.players[1].id], fromPair: true })
    } else {
      pending.push(u.players[0])
      if (pending.length === 2) {
        filled.push({ ids: [pending[0].id, pending[1].id], fromPair: false })
        pending = []
      }
    }
  }
  if (filled.length < 2) return null

  // no fixed pair involved -> arrange the four for the best game type
  if (!filled[0].fromPair && !filled[1].fromPair) {
    return buildTeams([...filled[0].ids, ...filled[1].ids].map((id) => byId[id]))
  }
  // a fixed pair is involved -> keep the teams as formed
  const teams = shuffle([filled[0].ids, filled[1].ids])
  return { type: typeFromTeams(teams[0], teams[1], byId), teamA: teams[0], teamB: teams[1] }
}
