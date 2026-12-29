import { useState } from 'react'

// Shows /public/logo.png as the brand mark if present, otherwise falls back to
// the paddle emoji. Click it to see the full logo; click anywhere to close.
export default function BrandLogo({ big = false }) {
  const [failed, setFailed] = useState(false)
  const [zoom, setZoom] = useState(false)

  if (failed) {
    return <span className={`brand-mark ${big ? 'big' : ''}`}>🏓</span>
  }

  const src = `${import.meta.env.BASE_URL}logo.png?v=2`
  return (
    <>
      <img
        className={`brand-logo clickable ${big ? 'big' : ''}`}
        src={src}
        alt="OOO Dropouts"
        title="View logo"
        onError={() => setFailed(true)}
        onClick={() => setZoom(true)}
      />
      {zoom && (
        <div className="logo-viewer" onClick={() => setZoom(false)}>
          <img className="logo-viewer-img" src={src} alt="OOO Dropouts logo" />
        </div>
      )}
    </>
  )
}
