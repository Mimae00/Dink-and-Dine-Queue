import { useState } from 'react'
import { GAME_TYPES } from '../gameLogic.js'

function teamLabel(team, playersById) {
  return team.map((id) => playersById[id]?.name ?? '?').join(' / ')
}

export default function FinishGameModal({
  game,
  court,
  playersById,
  heading,
  initialScoreA = '',
  initialScoreB = '',
  onFinish,
  onClose,
}) {
  const [scoreA, setScoreA] = useState(String(initialScoreA))
  const [scoreB, setScoreB] = useState(String(initialScoreB))

  const a = Number(scoreA)
  const b = Number(scoreB)
  const filled = scoreA !== '' && scoreB !== ''
  const valid = filled && Number.isFinite(a) && Number.isFinite(b) && a >= 0 && b >= 0 && a !== b
  const winner = !filled || a === b ? null : a > b ? 'A' : 'B'

  function submit() {
    if (!valid) return
    onFinish({ scoreA: a, scoreB: b })
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>{heading ?? `Finish game · ${court?.name}`}</h2>
          <button className="icon-btn" onClick={onClose}>
            ✕
          </button>
        </div>
        <p className="muted center">{GAME_TYPES[game.type]?.label}</p>

        <div className="score-entry">
          <div className={`score-side ${winner === 'A' ? 'winner' : ''}`}>
            <span className="score-team">{teamLabel(game.teamA, playersById)}</span>
            <input
              className="score-input"
              type="number"
              min="0"
              inputMode="numeric"
              value={scoreA}
              autoFocus
              onChange={(e) => setScoreA(e.target.value)}
            />
            {winner === 'A' && <span className="win-flag">Winner 🏆</span>}
          </div>

          <div className="score-sep">–</div>

          <div className={`score-side ${winner === 'B' ? 'winner' : ''}`}>
            <span className="score-team">{teamLabel(game.teamB, playersById)}</span>
            <input
              className="score-input"
              type="number"
              min="0"
              inputMode="numeric"
              value={scoreB}
              onChange={(e) => setScoreB(e.target.value)}
            />
            {winner === 'B' && <span className="win-flag">Winner 🏆</span>}
          </div>
        </div>

        {filled && a === b && <p className="warn">Scores can&apos;t be a tie.</p>}

        <div className="modal-actions">
          <button className="btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn primary" onClick={submit} disabled={!valid}>
            Save result
          </button>
        </div>
      </div>
    </div>
  )
}
