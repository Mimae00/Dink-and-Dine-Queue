import { useState } from 'react'
import { rankPlayers } from '../gameLogic.js'

const MEDALS = ['🥇', '🥈', '🥉']
const TITLES = ['🏆 Top 5 Players', '📋 Full Leaderboard', '🙌 Thank You']

function GenderDot({ gender }) {
  return (
    <span className={`gender-dot sm ${gender === 'M' ? 'male' : 'female'}`}>
      {gender === 'M' ? '♂' : '♀'}
    </span>
  )
}

function diffOf(p) {
  const d = p.pointsFor - p.pointsAgainst
  return d > 0 ? `+${d}` : `${d}`
}

export default function SessionSummaryModal({ players, onClose, onNewSession }) {
  const [step, setStep] = useState(0)

  const ranked = rankPlayers(players)
  const played = ranked.filter((p) => p.wins + p.losses > 0)
  const anyPlayed = played.length > 0
  const top5 = (anyPlayed ? played : ranked).slice(0, 5)
  const totalGames = Math.round(players.reduce((s, p) => s + p.wins, 0) / 2)
  const champion = anyPlayed ? played[0] : null

  function renderTop5() {
    if (!anyPlayed) return <p className="muted center">No games were played this session.</p>
    return (
      <ol className="top5">
        {top5.map((p, i) => {
          const games = p.wins + p.losses
          const pct = games ? Math.round((p.wins / games) * 100) : 0
          return (
            <li key={p.id} className={`top5-row r${i + 1}`}>
              <span className="top5-rank">{MEDALS[i] || i + 1}</span>
              <span className="top5-name">
                <GenderDot gender={p.gender} />
                {p.name}
              </span>
              <span className="top5-stat">
                {p.wins}W-{p.losses}L · {pct}% · {diffOf(p)}
              </span>
            </li>
          )
        })}
      </ol>
    )
  }

  function renderFull() {
    if (!anyPlayed) return <p className="muted center">No games were played this session.</p>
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
          const d = p.pointsFor - p.pointsAgainst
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
              <span className={`lb-num ${d > 0 ? 'w' : d < 0 ? 'l' : ''}`}>
                {d > 0 ? `+${d}` : d}
              </span>
            </div>
          )
        })}
      </div>
    )
  }

  function renderThanks() {
    return (
      <div className="summary-thanks">
        <div className="thanks-emoji">🏓🍽️</div>
        <h3>Thank you for playing!</h3>
        {champion && (
          <p className="thanks-champ">
            🏆 Champion: <strong>{champion.name}</strong> ({champion.wins}W-{champion.losses}L)
          </p>
        )}
        <p className="muted">{totalGames} game{totalGames === 1 ? '' : 's'} played this session.</p>
        <p className="thanks-tag">See you next time at Dink &amp; Dine.</p>
      </div>
    )
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal summary-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>{TITLES[step]}</h2>
          <button className="icon-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="summary-body">
          {step === 0 && renderTop5()}
          {step === 1 && renderFull()}
          {step === 2 && renderThanks()}
        </div>

        <div className="summary-dots">
          {[0, 1, 2].map((i) => (
            <span key={i} className={`dot ${i === step ? 'on' : ''}`} />
          ))}
        </div>

        <div className="modal-actions summary-actions">
          {step > 0 ? (
            <button className="btn ghost" onClick={() => setStep((s) => s - 1)}>
              Back
            </button>
          ) : (
            <button className="btn ghost" onClick={onClose}>
              Cancel
            </button>
          )}
          {step < 2 ? (
            <button className="btn primary" onClick={() => setStep((s) => s + 1)}>
              Next
            </button>
          ) : (
            <button className="btn primary" onClick={onNewSession}>
              Start new session
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
