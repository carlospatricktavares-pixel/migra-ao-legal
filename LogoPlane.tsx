import { useState } from 'react'

// Rota da seta do logótipo (Brasil → Portugal/Espanha), em coordenadas da imagem logo.png (540 × 490).
const ROUTE = 'M150 206 C170 176 218 152 258 138 C276 131 290 123 304 113'
const PLANE = 'M14 0 L5 -2 L-2 -13 L-6 -13 L-3 -2 L-10 -2 L-13 -6 L-16 -6 L-14 0 L-16 6 L-13 6 L-10 2 L-3 2 L-6 13 L-2 13 L5 2 Z'
const DUR = '5s'

/** Logótipo com um avião a voar ao longo da seta. Toca/clica para repetir o voo. */
export default function LogoPlane() {
  const [flight, setFlight] = useState(0)
  return (
    <button type="button" className="logo-plane" onClick={() => setFlight(f => f + 1)} aria-label="Migração Legal — Brasil, Portugal, Espanha. Toca para ver o avião voar.">
      <img src="/logo.png" alt="" />
      <svg className="plane-svg" viewBox="0 0 540 490" aria-hidden="true">
        <defs>
          <filter id="plane-shadow" x="-50%" y="-50%" width="200%" height="200%">
            <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#0b2a4d" floodOpacity="0.45" />
          </filter>
        </defs>
        <path d={ROUTE} className="plane-route" />
        <g key={flight} className="plane-flight" filter="url(#plane-shadow)">
          <path d={PLANE} className="plane-body" transform="scale(1.15)" />
          <animateMotion dur={DUR} repeatCount="indefinite" rotate="auto" path={ROUTE} calcMode="spline" keyTimes="0;1" keySplines="0.45 0 0.3 1" />
          <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.9;1" dur={DUR} repeatCount="indefinite" />
        </g>
      </svg>
    </button>
  )
}
