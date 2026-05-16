// Mapa de calor de citas por dia y hora.
import { DIAS_C } from '../lib/format.js'

// interpola entre crema -> teal -> lavanda segun intensidad
function colorIntensidad(t) {
  if (t <= 0) return null
  const stops = [
    [0.0, [212, 233, 228]],
    [0.45, [79, 165, 150]],
    [0.75, [47, 143, 131]],
    [1.0, [102, 84, 159]],
  ]
  let a = stops[0], b = stops[stops.length - 1]
  for (let i = 0; i < stops.length - 1; i++) {
    if (t >= stops[i][0] && t <= stops[i + 1][0]) { a = stops[i]; b = stops[i + 1]; break }
  }
  const span = b[0] - a[0] || 1
  const k = (t - a[0]) / span
  const rgb = a[1].map((c, i) => Math.round(c + (b[1][i] - c) * k))
  return `rgb(${rgb.join(',')})`
}

export default function Heatmap({ heat, heatMax }) {
  return (
    <div>
      <div className="heat" style={{ gridTemplateColumns: `46px repeat(7, 1fr)` }}>
        <div />
        {DIAS_C.map((d) => <div key={d} className="heat-axis">{d}</div>)}

        {heat.map((fila) => (
          <Fila key={fila.hora} fila={fila} heatMax={heatMax} />
        ))}
      </div>
      <div className="legend" style={{ marginTop: 14, alignItems: 'center' }}>
        <span style={{ color: 'var(--ink-muted)' }}>Menos</span>
        {[0.15, 0.4, 0.65, 0.9].map((t) => (
          <i key={t} style={{ background: colorIntensidad(t), width: 22, height: 13 }} />
        ))}
        <span style={{ color: 'var(--ink-muted)' }}>Más citas</span>
      </div>
    </div>
  )
}

function Fila({ fila, heatMax }) {
  return (
    <>
      <div className="heat-axis">{String(fila.hora).padStart(2, '0')}h</div>
      {fila.dias.map((v, i) => {
        const t = heatMax ? v / heatMax : 0
        const bg = colorIntensidad(t)
        return (
          <div
            key={i}
            className={`heat-cell ${v ? '' : 'empty'}`}
            style={bg ? { background: bg } : undefined}
            title={`${DIAS_C[i]} ${fila.hora}:00 — ${v} cita${v === 1 ? '' : 's'}`}
          >
            {v || ''}
          </div>
        )
      })}
    </>
  )
}
