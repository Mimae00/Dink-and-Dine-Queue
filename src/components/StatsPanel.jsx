import { useState } from 'react'
import { rankPlayers, GAME_TYPES } from '../gameLogic.js'

const MEDALS = ['🥇', '🥈', '🥉']

function GenderDot({ gender }) {
  return (
    <span className={`gender-dot sm ${gender === 'M' ? 'male' : 'female'}`}>
      {gender === 'M' ? '♂' : '♀'}
    </span>
  )
}

function Leaderboard({ players }) {
  const ranked = rankPlayers(players)
  const anyPlayed = players.some((p) => p.wins + p.losses > 0)
  if (!anyPlayed) {
    return (
      <div className="queue-empty muted">
        No games finished yet. Win/loss records show up here once games are scored.
      </div>
    )
  }
  return (
    <div className="lb-table">
      <div className="lb-row lb-head">
        <span className="lb-rank">#</span>
        <span className="lb-name">Player</span>
        <span className="lb-num">W</span>
        <span className="lb-num">L</span>
        <span className="lb-num">Win%</span>
        <span className="lb-num">+/−</span>
      </div>
      {ranked.map((p, i) => {
        const games = p.wins + p.losses
        const pct = games ? Math.round((p.wins / games) * 100) : 0
        const diff = p.pointsFor - p.pointsAgainst
        return (
          <div key={p.id} className="lb-row">
            <span className="lb-rank">{games > 0 && i < 3 ? MEDALS[i] : i + 1}</span>
            <span className="lb-name">
              <GenderDot gender={p.gender} />
              {p.name}
            </span>
            <span className="lb-num w">{p.wins}</span>
            <span className="lb-num l">{p.losses}</span>
            <span className="lb-num">{pct}%</span>
            <span className={`lb-num ${diff > 0 ? 'w' : diff < 0 ? 'l' : ''}`}>
              {diff > 0 ? `+${diff}` : diff}
            </span>
          </div>
        )
      })}
    </div>
  )
}

function History({ history, playersById, onEdit }) {
  if (!history.length) {
    return <div className="queue-empty muted">No finished games yet.</div>
  }
  const names = (team) => team.map((id) => playersById[id]?.name ?? '?').join(' / ')
  const clock = (ts) => new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  return (
    <div className="history-list">
      {history.map((h) => {
        const aWon = h.scoreA > h.scoreB
        return (
          <div key={h.id} className="history-item">
            <div className="history-body">
              <div className="history-meta">
                <span className={`q-type ${h.type}`}>{GAME_TYPES[h.type]?.label}</span>
                <span className="history-time">
                  {h.courtName} · {clock(h.finishedAt)}
                  {h.editedAt ? ' · edited' : ''}
                </span>
              </div>
              <div className="history-score">
                <span className={`history-team ${aWon ? 'win' : ''}`}>
                  {names(h.teamA)} <b>{h.scoreA}</b>
                </span>
                <span className="history-dash">–</span>
                <span className={`history-team ${!aWon ? 'win' : ''}`}>
                  <b>{h.scoreB}</b> {names(h.teamB)}
                </span>
              </div>
            </div>
            <button className="link-btn" onClick={() => onEdit(h.id)}>
              edit
            </button>
          </div>
        )
      })}
    </div>
  )
}

export default function StatsPanel({ players, playersById, history, onEditHistory }) {
  const [tab, setTab] = useState('leaderboard')
  return (
    <section className="panel stats-panel">
      <div className="panel-head">
        <div className="stat-tabs">
          <button
            className={`stat-tab ${tab === 'leaderboard' ? 'on' : ''}`}
            onClick={() => setTab('leaderboard')}
          >
            🏆 Leaderboard
          </button>
          <button
            className={`stat-tab ${tab === 'history' ? 'on' : ''}`}
            onClick={() => setTab('history')}
          >
            📜 History {history.length ? `(${history.length})` : ''}
          </button>
        </div>
      </div>

      {tab === 'leaderboard' ? (
        <Leaderboard players={players} />
      ) : (
        <History history={history} playersById={playersById} onEdit={onEditHistory} />
      )}
    </section>
  )
}
