import { useEffect, useRef, useState } from 'react'

// Skener čiarových kódov cez kameru (ZXing, funguje aj v Safari na iPhone).
// Knižnica sa načíta až pri otvorení skenera, aby appka štartovala rýchlo.
export default function Scanner({ onDetected, onClose }) {
  const videoRef = useRef(null)
  const [error, setError] = useState('')
  const [manual, setManual] = useState('')
  const onDetectedRef = useRef(onDetected)
  useEffect(() => {
    onDetectedRef.current = onDetected
  })

  useEffect(() => {
    let controls = null
    let stopped = false
    ;(async () => {
      try {
        const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([
          import('@zxing/browser'),
          import('@zxing/library'),
        ])
        const hints = new Map([
          [
            DecodeHintType.POSSIBLE_FORMATS,
            [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E],
          ],
        ])
        const reader = new BrowserMultiFormatReader(hints, { delayBetweenScanAttempts: 150 })
        if (stopped) return
        controls = await reader.decodeFromConstraints(
          { video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } },
          videoRef.current,
          (result) => {
            if (result && !stopped) {
              stopped = true
              navigator.vibrate?.(50)
              controls?.stop()
              onDetectedRef.current(result.getText())
            }
          },
        )
        if (stopped) controls.stop()
      } catch (e) {
        const denied = e?.name === 'NotAllowedError'
        setError(
          denied
            ? 'Appka nemá prístup ku kamere. Povoľ ho v Nastaveniach iPhonu (Safari → Kamera) a skús znova.'
            : 'Kameru sa nepodarilo spustiť. Kód môžeš napísať ručne nižšie.',
        )
      }
    })()
    return () => {
      stopped = true
      controls?.stop()
    }
  }, [])

  const submitManual = (e) => {
    e.preventDefault()
    const code = manual.replace(/\D/g, '')
    if (code.length >= 8) onDetected(code)
  }

  return (
    <div className="scanner">
      <div className="scanner-view">
        <video ref={videoRef} playsInline muted autoPlay />
        <div className="scanner-frame" />
        <button className="scanner-close" onClick={onClose}>
          Zavrieť
        </button>
        <p className="scanner-help">Namier kameru na čiarový kód</p>
      </div>
      {error && <p className="error scanner-error">{error}</p>}
      <form className="scanner-manual" onSubmit={submitManual}>
        <input
          value={manual}
          onChange={(e) => setManual(e.target.value)}
          inputMode="numeric"
          placeholder="alebo napíš číslo kódu"
        />
        <button className="add" disabled={manual.replace(/\D/g, '').length < 8}>
          OK
        </button>
      </form>
    </div>
  )
}
