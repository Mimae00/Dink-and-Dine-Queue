import { useEffect, useMemo, useState } from 'react'
import { loadState, saveState, clearState } from './storage.js'
import {
  uid,
  activePlayerIds,
  commitmentMap,
  isGameStartable,
  deriveGameType,
  typeFromTeams,
  playersInGame,
  autoAdvance,
  sessionRemainingMs,
  applyResult,
} from './gameLogic.js'
import BrandLogo from './components/BrandLogo.jsx'
import SetupModal from './components/SetupModal.jsx'
import PlayersSidebar from './components/PlayersSidebar.jsx'
import QueuePanel from './components/QueuePanel.jsx'
import CourtsPanel from './components/CourtsPanel.jsx'
import FinishGameModal from './components/FinishGameModal.jsx'
import EditGameModal from './components/EditGameModal.jsx'
import StatsPanel from './components/StatsPanel.jsx'
import FixedPartnerModal from './components/FixedPartnerModal.jsx'
import FixGameModal from './components/FixGameModal.jsx'
import SessionSummaryModal from './components/SessionSummaryModal.jsx'
import AddCourtModal from './components/AddCourtModal.jsx'
import DisableCourtModal from './components/DisableCourtModal.jsx'
import AddSessionTimeModal from './components/AddSessionTimeModal.jsx'

const emptyState = {
  setupComplete: false,
  queuePaused: false,
  sessionStart: null,
  sessionEnd: null,
  fixedPairs: [], // [[playerId, playerId], ...]
  courts: [],
  players: [],
  queue: [],
  activeGames: {}, // { [courtId]: game }
  history: [], // finished games, newest first
}

function formatDuration(ms) {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const pad = (n) => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`
}

function formatClock(ts) {
  return new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

export default function App() {
  const [state, setState] = useState(() => loadState() ?? emptyState)
  const [finishingCourtId, setFinishingCourtId] = useState(null)
  const [editing, setEditing] = useState(null) // { kind: 'court' | 'queue', id }
  const [showFixedPartner, setShowFixedPartner] = useState(false)
  const [showFixGame, setShowFixGame] = useState(false)
  const [showSummary, setShowSummary] = useState(false)
  const [editingHistoryId, setEditingHistoryId] = useState(null)
  const [showAddCourt, setShowAddCourt] = useState(false)
  const [disablingCourtId, setDisablingCourtId] = useState(null)
  const [showAddTime, setShowAddTime] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('dink-and-dine-theme') || 'light'
    } catch {
      return 'light'
    }
  })

  useEffect(() => {
    saveState(state)
  }, [state])

  // Keep the queue topped up automatically (unless paused or out of time).
  // autoAdvance returns the same state when there's nothing to do, so this
  // settles instead of looping.
  useEffect(() => {
    setState((s) => autoAdvance(s))
  }, [state])

  // one shared 1-second clock for the session countdown and court timers
  useEffect(() => {
    if (!state.setupComplete) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [state.setupComplete])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem('dink-and-dine-theme', theme)
    } catch {
      // ignore
    }
  }, [theme])

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))

  const playersById = useMemo(() => {
    const map = {}
    state.players.forEach((p) => (map[p.id] = p))
    return map
  }, [state.players])

  // ---- setup ----
  function handleSetup({ courtCount, sessionStart, sessionEnd, players }) {
    const courts = Array.from({ length: courtCount }, (_, i) => ({
      id: uid('court'),
      name: `Court ${i + 1}`,
      startsAt: sessionStart,
      endsAt: sessionEnd,
    }))
    const builtPlayers = players.map((p) => ({
      id: uid('player'),
      name: p.name,
      gender: p.gender,
      wins: 0,
      losses: 0,
      pointsFor: 0,
      pointsAgainst: 0,
      gamesPlayed: 0,
      checkedIn: false,
    }))
    setState({
      setupComplete: true,
      queuePaused: false,
      sessionStart,
      sessionEnd,
      fixedPairs: [],
      courts,
      players: builtPlayers,
      queue: [],
      activeGames: {},
      history: [],
    })
  }

  // ---- players ----
  function toggleCheckIn(playerId) {
    setState((s) => ({
      ...s,
      players: s.players.map((p) =>
        p.id === playerId ? { ...p, checkedIn: !p.checkedIn } : p,
      ),
    }))
  }

  function makePlayer(name, gender) {
    return {
      id: uid('player'),
      name,
      gender,
      wins: 0,
      losses: 0,
      pointsFor: 0,
      pointsAgainst: 0,
      gamesPlayed: 0,
      checkedIn: true,
    }
  }

  function addPlayer(name, gender) {
    setState((s) => {
      const key = name.trim().toLowerCase()
      if (!key || s.players.some((p) => p.name.toLowerCase() === key)) return s
      return { ...s, players: [...s.players, makePlayer(name.trim(), gender)] }
    })
  }

  // Bulk add (from a text-file import). Skips duplicate names and respects cap.
  function addPlayers(list) {
    setState((s) => {
      const seen = new Set(s.players.map((p) => p.name.toLowerCase()))
      const added = []
      for (const { name, gender } of list) {
        const key = name.trim().toLowerCase()
        if (!key || seen.has(key)) continue
        added.push(makePlayer(name.trim(), gender))
        seen.add(key)
      }
      return added.length ? { ...s, players: [...s.players, ...added] } : s
    })
  }

  // ---- fixed partners ----
  function addFixedPair(a, b) {
    setState((s) => {
      if (a === b) return s
      const paired = new Set((s.fixedPairs || []).flat())
      if (paired.has(a) || paired.has(b)) return s
      return { ...s, fixedPairs: [...(s.fixedPairs || []), [a, b]] }
    })
  }

  function removeFixedPair(index) {
    setState((s) => ({ ...s, fixedPairs: (s.fixedPairs || []).filter((_, i) => i !== index) }))
  }

  // ---- queue ----
  function togglePause() {
    setState((s) => ({ ...s, queuePaused: !s.queuePaused }))
  }

  function removeQueuedGame(gameId) {
    setState((s) => ({ ...s, queue: s.queue.filter((g) => g.id !== gameId) }))
  }

  // Add a court with a start/end window (on the hour, within the session).
  function addCourt({ startsAt, endsAt }) {
    setState((s) => ({
      ...s,
      courts: [
        ...s.courts,
        { id: uid('court'), name: `Court ${s.courts.length + 1}`, startsAt, endsAt },
      ],
    }))
    setShowAddCourt(false)
  }

  function addCourtDisable(courtId, interval) {
    setState((s) => ({
      ...s,
      courts: s.courts.map((c) =>
        c.id === courtId ? { ...c, disabled: [...(c.disabled || []), interval] } : c,
      ),
    }))
  }

  function removeCourtDisable(courtId, index) {
    setState((s) => ({
      ...s,
      courts: s.courts.map((c) =>
        c.id === courtId ? { ...c, disabled: (c.disabled || []).filter((_, i) => i !== index) } : c,
      ),
    }))
  }

  // Delete a court that isn't in use (keeps the court list tidy).
  function deleteCourt(courtId) {
    setState((s) => {
      if (s.activeGames[courtId]) return s // never delete a court with a live game
      const activeGames = { ...s.activeGames }
      delete activeGames[courtId]
      return { ...s, activeGames, courts: s.courts.filter((c) => c.id !== courtId) }
    })
  }

  // A hand-picked ("fixed") game is inserted 2nd in the queue (after the current
  // next game). Existing queued games are kept; if one already has a player who
  // is now in the fix game, only that player is swapped out for a random free
  // player so the queued game keeps its spot. Starts once all four are free.
  function addRequestedGame({ teamA, teamB }) {
    setState((s) => {
      const reqIds = new Set([...teamA, ...teamB])
      const byId = {}
      s.players.forEach((p) => (byId[p.id] = p))
      const type = typeFromTeams(teamA, teamB, byId)

      // free substitutes: checked in, not on a court, not already queued, not in
      // the fix game — least-played first, then random
      const activeIds = activePlayerIds(s)
      const queuedIds = new Set()
      s.queue.forEach((g) => playersInGame(g).forEach((id) => queuedIds.add(id)))
      const pool = s.players
        .filter(
          (p) =>
            p.checkedIn && !activeIds.has(p.id) && !queuedIds.has(p.id) && !reqIds.has(p.id),
        )
        .sort((a, b) => a.gamesPlayed - b.gamesPlayed || Math.random() - 0.5)
      let subIdx = 0

      const queue = []
      for (const g of s.queue) {
        if (!playersInGame(g).some((id) => reqIds.has(id))) {
          queue.push(g)
          continue
        }
        let ok = true
        const swap = (team) =>
          team.map((id) => {
            if (!reqIds.has(id)) return id
            if (subIdx < pool.length) return pool[subIdx++].id
            ok = false
            return id
          })
        const teamA2 = swap(g.teamA)
        const teamB2 = swap(g.teamB)
        if (!ok) continue // no free substitute -> drop this game
        queue.push({ ...g, teamA: teamA2, teamB: teamB2, type: typeFromTeams(teamA2, teamB2, byId) })
      }

      const game = { id: uid('game'), teamA, teamB, type, requested: true }
      queue.splice(1, 0, game) // 2nd in line, keeping the current next game first
      return { ...s, queue }
    })
    setShowFixGame(false)
  }

  // Manually put the next ready queued game onto an open court.
  function startNextGame(courtId) {
    setState((s) => {
      if (s.activeGames[courtId]) return s
      const court = s.courts.find((c) => c.id === courtId)
      const t = Date.now()
      const courtOpen =
        court && (!court.startsAt || t >= court.startsAt) && (!court.endsAt || t < court.endsAt)
      if (!courtOpen) return s
      const active = activePlayerIds(s)
      const idx = s.queue.findIndex((g) => isGameStartable(g, active))
      if (idx === -1) return s
      const next = { ...s.queue[idx], startedAt: Date.now() }
      const rest = s.queue.filter((_, i) => i !== idx)
      return { ...s, queue: rest, activeGames: { ...s.activeGames, [courtId]: next } }
    })
  }

  // ---- editing an ongoing / queued game ----
  function saveEdit({ teamA, teamB }, checkedOutIds) {
    setState((s) => {
      const players = checkedOutIds.length
        ? s.players.map((p) => (checkedOutIds.includes(p.id) ? { ...p, checkedIn: false } : p))
        : s.players
      const byId = {}
      players.forEach((p) => (byId[p.id] = p))
      const type = deriveGameType([...teamA, ...teamB], byId)
      if (editing.kind === 'court') {
        const prev = s.activeGames[editing.id]
        if (!prev) return { ...s, players }
        return {
          ...s,
          players,
          activeGames: { ...s.activeGames, [editing.id]: { ...prev, teamA, teamB, type } },
        }
      }
      return {
        ...s,
        players,
        queue: s.queue.map((g) => (g.id === editing.id ? { ...g, teamA, teamB, type } : g)),
      }
    })
    setEditing(null)
  }

  function cancelEditedGame() {
    setState((s) => {
      if (editing.kind === 'court') {
        const activeGames = { ...s.activeGames }
        delete activeGames[editing.id]
        return { ...s, activeGames }
      }
      return { ...s, queue: s.queue.filter((g) => g.id !== editing.id) }
    })
    setEditing(null)
  }

  // ---- finishing a game ----
  function finishGame(courtId, { scoreA, scoreB }) {
    setState((s) => {
      const game = s.activeGames[courtId]
      if (!game) return s
      const court = s.courts.find((c) => c.id === courtId)
      const entry = {
        id: uid('hist'),
        courtName: court?.name ?? '',
        type: game.type,
        teamA: game.teamA,
        teamB: game.teamB,
        scoreA,
        scoreB,
        finishedAt: Date.now(),
      }
      const players = applyResult(s.players, entry, +1)
      const activeGames = { ...s.activeGames }
      delete activeGames[courtId]
      return { ...s, players, activeGames, history: [entry, ...(s.history || [])] }
    })
    setFinishingCourtId(null)
  }

  // ---- editing a past result (wrong score entry) ----
  function editHistoryResult(entryId, { scoreA, scoreB }) {
    setState((s) => {
      const history = s.history || []
      const idx = history.findIndex((h) => h.id === entryId)
      if (idx === -1) return s
      const old = history[idx]
      const updated = { ...old, scoreA, scoreB, editedAt: Date.now() }
      let players = applyResult(s.players, old, -1)
      players = applyResult(players, updated, +1)
      return { ...s, players, history: history.map((h, i) => (i === idx ? updated : h)) }
    })
    setEditingHistoryId(null)
  }

  // Extend the session end, keeping any courts that ran to the old session end
  // in sync with the new end.
  function addSessionTime(mins) {
    setState((s) => {
      if (!s.sessionEnd) return s
      const oldEnd = s.sessionEnd
      const newEnd = oldEnd + mins * 60000
      const courts = s.courts.map((c) => (c.endsAt === oldEnd ? { ...c, endsAt: newEnd } : c))
      return { ...s, sessionEnd: newEnd, courts }
    })
    setShowAddTime(false)
  }

  function resetSession() {
    if (!confirm('Start a new session? This clears all players, scores and games.')) return
    clearState()
    setState(emptyState)
  }

  if (!state.setupComplete) {
    return <SetupModal onComplete={handleSetup} theme={theme} onToggleTheme={toggleTheme} />
  }

  const finishingGame = finishingCourtId ? state.activeGames[finishingCourtId] : null

  const activeIds = activePlayerIds(state)
  const commit = commitmentMap(state)
  const statusById = {}
  state.players.forEach((p) => {
    if (activeIds.has(p.id)) statusById[p.id] = 'playing'
    else if ((commit[p.id] || 0) > 0) statusById[p.id] = 'queued'
  })
  const freePlayers = state.players.filter((p) => p.checkedIn && !commit[p.id])
  const canStartNext = state.queue.some((g) => isGameStartable(g, activeIds))

  const partnerNameById = {}
  ;(state.fixedPairs || []).forEach(([a, b]) => {
    partnerNameById[a] = playersById[b]?.name ?? '?'
    partnerNameById[b] = playersById[a]?.name ?? '?'
  })

  const hasSession = !!state.sessionEnd
  const remainingMs = hasSession ? sessionRemainingMs(state, now) : null
  const sessionWarn = remainingMs !== null && remainingMs <= 15 * 60000
  const sessionOver = remainingMs !== null && remainingMs <= 0

  const editingGame = editing
    ? editing.kind === 'court'
      ? state.activeGames[editing.id]
      : state.queue.find((g) => g.id === editing.id)
    : null
  const editingTitle = editing
    ? editing.kind === 'court'
      ? state.courts.find((c) => c.id === editing.id)?.name
      : 'Queued game'
    : ''
  const editingHistory = editingHistoryId
    ? (state.history || []).find((h) => h.id === editingHistoryId)
    : null

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <BrandLogo />
          <div>
            <h1>Dink &amp; Dine</h1>
            <p>Pickleball Queue</p>
          </div>
        </div>
        <div className="topbar-actions">
          <button
            className={`btn end-session ${sessionOver ? 'hot' : ''}`}
            onClick={() => setShowSummary(true)}
            disabled={hasSession && !sessionOver}
            title={
              hasSession && !sessionOver
                ? 'Available once the session time is up'
                : 'End the session and see the final results'
            }
          >
            🏁 End Session
          </button>
          {hasSession && (
            <button
              className="btn ghost"
              onClick={() => setShowAddTime(true)}
              title="Extend the session end time"
            >
              ＋ Add Session time
            </button>
          )}
          {hasSession && (
            <div
              className={`session-timer ${sessionWarn ? 'warn' : ''} ${sessionOver ? 'over' : ''}`}
              title={`Session ${formatClock(state.sessionStart)} – ${formatClock(state.sessionEnd)}`}
            >
              ⏱ {sessionOver ? "Time's up" : formatDuration(remainingMs)}
              {!sessionOver && <span className="session-label">left</span>}
            </div>
          )}
          <button
            className="btn ghost theme-toggle"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
          <button className="btn ghost" onClick={resetSession}>
            New Session
          </button>
        </div>
      </header>

      {sessionWarn && (
        <div className={`session-banner ${sessionOver ? 'over' : ''}`}>
          {sessionOver
            ? '⏱ Session time is up — finish the games in play, then End Session.'
            : '⚠ 15 minutes left — new games stop queuing in the final 10 minutes.'}
        </div>
      )}

      <div className="layout">
        <PlayersSidebar
          players={state.players}
          statusById={statusById}
          onToggleCheckIn={toggleCheckIn}
          onAddPlayer={addPlayer}
          onAddPlayers={addPlayers}
          onFixedPartner={() => setShowFixedPartner(true)}
          onFixGame={() => setShowFixGame(true)}
          onAddCourt={() => setShowAddCourt(true)}
          partnerNameById={partnerNameById}
        />

        <main className="main">
          <CourtsPanel
            courts={state.courts}
            activeGames={state.activeGames}
            playersById={playersById}
            now={now}
            queueLength={state.queue.length}
            canStartNext={canStartNext}
            onStartNext={startNextGame}
            onFinish={setFinishingCourtId}
            onEdit={(courtId) => setEditing({ kind: 'court', id: courtId })}
            onDisable={setDisablingCourtId}
            onDeleteCourt={deleteCourt}
          />

          <QueuePanel
            queue={state.queue}
            playersById={playersById}
            paused={state.queuePaused}
            activeIds={activeIds}
            onTogglePause={togglePause}
            onRemove={removeQueuedGame}
            onEdit={(gameId) => setEditing({ kind: 'queue', id: gameId })}
          />

          <StatsPanel
            players={state.players}
            playersById={playersById}
            history={state.history || []}
            onEditHistory={setEditingHistoryId}
          />
        </main>
      </div>

      {finishingGame && (
        <FinishGameModal
          game={finishingGame}
          court={state.courts.find((c) => c.id === finishingCourtId)}
          playersById={playersById}
          onFinish={(scores) => finishGame(finishingCourtId, scores)}
          onClose={() => setFinishingCourtId(null)}
        />
      )}

      {showFixedPartner && (
        <FixedPartnerModal
          players={state.players}
          fixedPairs={state.fixedPairs || []}
          onAdd={addFixedPair}
          onRemove={removeFixedPair}
          onClose={() => setShowFixedPartner(false)}
        />
      )}

      {showFixGame && (
        <FixGameModal
          players={state.players}
          playersById={playersById}
          onAdd={addRequestedGame}
          onClose={() => setShowFixGame(false)}
        />
      )}

      {showAddTime && (
        <AddSessionTimeModal onAdd={addSessionTime} onClose={() => setShowAddTime(false)} />
      )}

      {showAddCourt && (
        <AddCourtModal
          now={now}
          sessionStart={state.sessionStart}
          sessionEnd={state.sessionEnd}
          onAdd={addCourt}
          onClose={() => setShowAddCourt(false)}
        />
      )}

      {disablingCourtId && state.courts.find((c) => c.id === disablingCourtId) && (
        <DisableCourtModal
          court={state.courts.find((c) => c.id === disablingCourtId)}
          now={now}
          sessionEnd={state.sessionEnd}
          onAdd={addCourtDisable}
          onRemove={removeCourtDisable}
          onClose={() => setDisablingCourtId(null)}
        />
      )}

      {showSummary && (
        <SessionSummaryModal
          players={state.players}
          onClose={() => setShowSummary(false)}
          onNewSession={() => {
            setShowSummary(false)
            resetSession()
          }}
        />
      )}

      {editingHistory && (
        <FinishGameModal
          game={editingHistory}
          court={{ name: editingHistory.courtName }}
          playersById={playersById}
          heading={`Edit result · ${editingHistory.courtName}`}
          initialScoreA={editingHistory.scoreA}
          initialScoreB={editingHistory.scoreB}
          onFinish={(scores) => editHistoryResult(editingHistory.id, scores)}
          onClose={() => setEditingHistoryId(null)}
        />
      )}

      {editingGame && (
        <EditGameModal
          title={editingTitle}
          game={editingGame}
          playersById={playersById}
          freePlayers={freePlayers}
          onSave={saveEdit}
          onCancelGame={cancelEditedGame}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}
