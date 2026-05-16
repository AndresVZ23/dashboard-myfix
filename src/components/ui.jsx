// Componentes de interfaz reutilizables.
import { useEffect, useRef, useState } from 'react'
import { Icon } from '../icons.jsx'

/* Animacion de conteo para los KPIs (cuenta desde 0 al montar) */
export function useCountUp(target, dur = 950) {
  const [v, setV] = useState(0)
  const from = useRef(0)
  useEffect(() => {
    const start = from.current
    const t0 = performance.now()
    let raf
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / dur)
      const e = 1 - Math.pow(1 - p, 3)
      setV(start + (target - start) * e)
      if (p < 1) raf = requestAnimationFrame(tick)
      else from.current = target
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, dur])
  return v
}

/* Tarjeta contenedora */
export function Card({ children, className = '', pad = true, style }) {
  return (
    <div className={`card ${pad ? 'card-pad' : ''} ${className}`} style={style}>
      {children}
    </div>
  )
}

export function CardHead({ title, note, tag }) {
  return (
    <div className="card-head">
      <div>
        <div className="card-title">{title}</div>
        {note && <div className="card-note">{note}</div>}
      </div>
      {tag && <span className="card-tag">{tag}</span>}
    </div>
  )
}

/* KPI con icono, conteo animado y delta opcional */
export function Kpi({ icon, label, value, format = (x) => x, accent, accentInk, delta, foot }) {
  const animated = useCountUp(Number(value) || 0)
  const IcoComp = Icon[icon] || Icon.spark
  return (
    <div className="kpi" style={{ '--kpi-accent': accent, '--kpi-ink': accentInk }}>
      <div className="kpi-ic"><IcoComp /></div>
      <div className="kpi-label">{label}</div>
      <div className="kpi-value">{format(animated)}</div>
      <div className="kpi-foot">
        {delta && (
          <span className={`delta ${delta.dir}`}>
            {delta.dir === 'up' ? <Icon.up /> : <Icon.down />}
            {delta.text}
          </span>
        )}
        {foot && <span className="muted">{foot}</span>}
      </div>
    </div>
  )
}

export function SectionTitle({ children }) {
  return <h2 className="section-title"><span className="dot" />{children}</h2>
}

const CLASE_BADGE = {
  'VIP': 'b-vip', 'Frecuente': 'b-frec', 'Regular': 'b-reg',
  'Ocasional': 'b-ocas', 'Única visita': 'b-unica',
  'Activo': 'b-ok', 'Seguimiento': 'b-reg', 'En riesgo': 'b-warn',
  'Inactivo +1 año': 'b-danger',
}
export function Badge({ children }) {
  return <span className={`badge ${CLASE_BADGE[children] || 'b-reg'}`}>{children}</span>
}

/* Fila de barra de progreso etiquetada */
export function ProgressRow({ label, value, max, color, right }) {
  const pct = max ? Math.min(100, (value / max) * 100) : 0
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.85rem', marginBottom: 6 }}>
        <span style={{ fontWeight: 600, color: 'var(--ink-soft)' }}>{label}</span>
        <span style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{right}</span>
      </div>
      <div className="bar-track">
        <div className="bar-fill" style={{ width: pct + '%', background: color }} />
      </div>
    </div>
  )
}

/* Tooltip uniforme para los graficos Recharts */
export function ChartTip({ active, payload, label, fmt }) {
  if (!active || !payload || !payload.length) return null
  return (
    <div style={{
      background: '#fff', border: '1px solid var(--border)', borderRadius: 12,
      padding: '10px 13px', boxShadow: '0 10px 30px -10px rgba(36,55,52,.35)', fontSize: '.82rem',
    }}>
      {label != null && <div style={{ fontWeight: 700, marginBottom: 6, color: 'var(--ink)' }}>{label}</div>}
      {payload.map((p, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '2px 0' }}>
          <span style={{ width: 9, height: 9, borderRadius: 3, background: p.color || p.fill, display: 'inline-block' }} />
          <span style={{ color: 'var(--ink-soft)' }}>{p.name}:</span>
          <strong style={{ marginLeft: 'auto', color: 'var(--ink)' }}>
            {fmt ? fmt(p.value, p) : p.value}
          </strong>
        </div>
      ))}
    </div>
  )
}

/* Donut con leyenda al costado */
export function donutTotal(data, key) {
  return data.reduce((a, d) => a + (d[key] || 0), 0)
}
