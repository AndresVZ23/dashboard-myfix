import { useState } from 'react'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  Cell, LabelList,
} from 'recharts'
import { Card, CardHead, Kpi, SectionTitle, ProgressRow } from '../components/ui.jsx'
import { Icon } from '../icons.jsx'
import { soles, pct, MESES, MESES_C } from '../lib/format.js'
import { C } from '../lib/theme.js'
import { useStore } from '../store.jsx'

const mesChip = (iso) => { const [y, m] = iso.split('-'); return MESES_C[+m - 1] + ' ' + y.slice(2) }
const mesLargo = (iso) => { const [y, m] = iso.split('-'); return MESES[+m - 1].toLowerCase() + ' de ' + y }
const solesK = (v) => (Math.abs(v) >= 1000 ? 'S/ ' + (v / 1000).toFixed(1) + 'k' : soles(v))

// Distribución de ejemplo del ahorro entre las metas de la Dra. Rocío
const METAS = [
  { nombre: 'Casa propia', icon: 'home', color: C.teal, peso: 0.35 },
  { nombre: 'Departamento', icon: 'building', color: C.lav, peso: 0.25 },
  { nombre: 'Educación', icon: 'book', color: C.sky, peso: 0.22 },
  { nombre: 'Viaje a España', icon: 'plane', color: C.gold, peso: 0.18 },
]

export default function PlanMes() {
  const { presupuesto } = useStore()
  const [mi, setMi] = useState(0) // índice de mes (0 = primer mes del flujo)
  if (!presupuesto) {
    return <div className="page"><div className="empty-state">Presupuesto no disponible.</div></div>
  }
  const data = presupuesto
  const f = data.flujo

  const ingresos = f.totalIngresos[mi]
  const comun = f.comun[mi], lujo = f.lujo[mi], excep = f.excepcional[mi]
  const gastosVida = comun + lujo + excep
  const deuda = f.banbif[mi] + f.sunat[mi]
  const ir = f.ir[mi]
  const ahorro = f.ahorro[mi]
  const saldo = f.flujoNeto[mi]
  const egresos = ingresos - saldo // total comprometido del mes
  const pctComprometido = ingresos > 0 ? Math.min(100, (egresos / ingresos) * 100) : 0
  const nombreMes = mesLargo(f.meses[mi])

  // ---- gráfico de cascada: a dónde va cada sol --------------------------
  const pasos = [
    { name: 'Ingresos', monto: ingresos, tipo: 'in' },
    { name: 'Gastos comunes', monto: comun, tipo: 'out' },
    { name: 'Gastos de lujo', monto: lujo, tipo: 'out' },
    { name: 'Gastos excepcionales', monto: excep, tipo: 'out' },
    { name: 'Pago de deuda', monto: deuda, tipo: 'out' },
    ...(ir > 0 ? [{ name: 'Impuestos', monto: ir, tipo: 'out' }] : []),
    { name: 'Ahorro / metas', monto: ahorro, tipo: 'save' },
    { name: 'Saldo final', monto: saldo, tipo: 'end' },
  ]
  let run = 0
  const cascada = pasos.map((p) => {
    if (p.tipo === 'in') { run = p.monto; return { ...p, base: 0, valor: p.monto } }
    if (p.tipo === 'end') return { ...p, base: 0, valor: p.monto }
    const nuevo = run - p.monto
    const d = { ...p, base: nuevo, valor: p.monto }
    run = nuevo
    return d
  })
  const COLOR = { in: C.teal, out: C.coral, save: C.lav, end: '#3f9d6e' }

  // ---- préstamo BANBIF en el mes seleccionado ---------------------------
  const cuotaBanbif = data.deuda.cronograma.find((c) => c.fecha === f.meses[mi])
  const totalAhorro12 = f.ahorro.reduce((a, b) => a + b, 0)

  return (
    <div className="page">
      {/* selector de mes */}
      <div className="chip-row" style={{ marginBottom: 18 }}>
        {f.meses.map((iso, i) => (
          <button key={iso} className={`chip ${i === mi ? 'on' : ''}`} onClick={() => setMi(i)}>
            {mesChip(iso)}
          </button>
        ))}
      </div>

      {/* KPIs del mes */}
      <div className="grid g-kpi-5">
        <Kpi icon="trend" label="Presupuesto del mes" value={ingresos}
          format={(v) => soles(v)} accent="var(--teal-100)" accentInk="var(--teal-600)"
          foot="ingresos totales" />
        <Kpi icon="wallet" label="Gastos de vida" value={gastosVida}
          format={(v) => soles(v)} accent="#fbf1e3" accentInk="#b07a2e"
          foot="común + lujo + excepcional" />
        <Kpi icon="cash" label="Pago de deuda" value={deuda}
          format={(v) => soles(v)} accent="#f8e7e3" accentInk="var(--danger)"
          foot="BANBIF + SUNAT" />
        <Kpi icon="target" label="Ahorro para metas" value={ahorro}
          format={(v) => soles(v)} accent="#f3ecfb" accentInk="var(--lav-600)"
          foot="destinado a tus objetivos" />
        <Kpi icon="coin" label="Saldo del mes" value={saldo}
          format={(v) => soles(v)} accent={saldo >= 0 ? '#e6f3ec' : '#f8e7e3'}
          accentInk={saldo >= 0 ? 'var(--ok)' : 'var(--danger)'}
          foot={saldo >= 0 ? 'queda disponible' : 'déficit del mes'} />
      </div>

      {/* narrativa */}
      <Card className="mt" style={{
        marginTop: 18,
        background: 'linear-gradient(135deg,#eef6f4,#f1eef7)',
        borderColor: 'transparent',
      }}>
        <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
          <div style={{
            width: 46, height: 46, borderRadius: 13, flex: 'none',
            background: '#fff', display: 'grid', placeItems: 'center', color: C.teal,
          }}>
            <Icon.layers />
          </div>
          <div style={{ fontSize: '.96rem', lineHeight: 1.65, color: 'var(--ink-soft)' }}>
            En <strong style={{ color: C.tealDark, textTransform: 'capitalize' }}>{nombreMes}</strong> tu
            presupuesto fue de <B>{soles(ingresos)}</B>. De ese monto, debías destinar{' '}
            <B c={C.coral}>{soles(deuda)}</B> al pago de tu deuda
            {f.sunat[mi] > 0 ? ' (cuota BANBIF + fraccionamiento SUNAT)' : ' (cuota del préstamo BANBIF)'}
            {ir > 0 ? <> y <B c={C.coral}>{soles(ir)}</B> a impuestos</> : null}, separar{' '}
            <B c={C.lav}>{soles(ahorro)}</B> de ahorro para tus metas (casa, departamento,
            educación y un viaje a España), y cubrir <B c="#b07a2e">{soles(gastosVida)}</B> de
            gastos de vida. Al cerrar el mes te {saldo >= 0 ? 'quedaban' : 'faltaban'}{' '}
            <B c={saldo >= 0 ? '#3f9d6e' : C.danger}>{soles(Math.abs(saldo))}</B>.
          </div>
        </div>
      </Card>

      {/* monto restante del mes */}
      <Card className="mt" style={{ marginTop: 18 }}>
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
          gap: 16, flexWrap: 'wrap',
        }}>
          <div>
            <div className="card-title">Monto restante del mes</div>
            <div className="card-note">
              Presupuesto disponible tras cubrir gastos de vida, deuda y ahorro
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{
              fontFamily: 'var(--font-display)', fontSize: '2.15rem', fontWeight: 600,
              lineHeight: 1, color: saldo >= 0 ? C.tealDark : C.danger,
            }}>
              {soles(saldo)}
            </div>
            <div style={{ fontSize: '.78rem', color: 'var(--ink-muted)', marginTop: 3 }}>
              de {soles(ingresos)} de presupuesto
            </div>
          </div>
        </div>

        <div style={{
          display: 'flex', height: 16, borderRadius: 999, overflow: 'hidden', marginTop: 16,
          background: 'var(--surface-2)',
        }}>
          <div style={{ width: pctComprometido + '%', background: 'linear-gradient(90deg,#e08572,#e0a458)' }} />
          <div style={{ width: (100 - pctComprometido) + '%', background: '#3f9d6e' }} />
        </div>
        <div style={{
          display: 'flex', justifyContent: 'space-between', marginTop: 9,
          fontSize: '.82rem', color: 'var(--ink-soft)', flexWrap: 'wrap', gap: 6,
        }}>
          <span>
            <i style={{ display: 'inline-block', width: 9, height: 9, borderRadius: 3, background: C.coral, marginRight: 6 }} />
            Comprometido {soles(egresos)} ({pct(pctComprometido)})
          </span>
          <span>
            <i style={{ display: 'inline-block', width: 9, height: 9, borderRadius: 3, background: '#3f9d6e', marginRight: 6 }} />
            Restante {soles(saldo)} ({pct(Math.max(0, 100 - pctComprometido))})
          </span>
        </div>
      </Card>

      {/* gráfico de cascada */}
      <SectionTitle>¿A dónde va cada sol?</SectionTitle>
      <Card className="mt" style={{ marginTop: 4 }}>
        <CardHead title={`Recorrido del presupuesto — ${nombreMes}`}
          note="Desde los ingresos, restando cada compromiso, hasta el saldo final"
          tag="Gráfico de cascada" />
        <div style={{ height: 340, marginTop: 10 }}>
          <ResponsiveContainer>
            <BarChart data={cascada} margin={{ top: 24, right: 8, left: 6, bottom: 4 }}>
              <CartesianGrid stroke={C.grid} vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 10.5, fill: C.muted }} axisLine={false}
                tickLine={false} interval={0} angle={-16} textAnchor="end" height={64} />
              <YAxis tick={{ fontSize: 11, fill: C.muted }} axisLine={false} tickLine={false}
                tickFormatter={(v) => 'S/' + Math.round(v / 1000) + 'k'} />
              <Tooltip cursor={{ fill: 'rgba(47,143,131,.05)' }} content={<CascadaTip />} />
              <Bar dataKey="base" stackId="a" fill="transparent" isAnimationActive={false} />
              <Bar dataKey="valor" stackId="a" radius={[5, 5, 0, 0]}>
                {cascada.map((d, i) => <Cell key={i} fill={COLOR[d.tipo]} />)}
                <LabelList dataKey="monto" position="top"
                  formatter={(v) => solesK(v)}
                  style={{ fontSize: 10.5, fontWeight: 700, fill: C.ink }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="legend">
          <span><i style={{ background: C.teal }} />Ingresos</span>
          <span><i style={{ background: C.coral }} />Gastos y deuda</span>
          <span><i style={{ background: C.lav }} />Ahorro para metas</span>
          <span><i style={{ background: '#3f9d6e' }} />Saldo final</span>
        </div>
      </Card>

      {/* compromisos: deuda + metas */}
      <SectionTitle>Compromisos del mes</SectionTitle>
      <div className="grid g-2" style={{ marginTop: 4 }}>
        {/* Deuda */}
        <Card>
          <CardHead title="Pago de deudas" note="Cuánto debes pagar este mes" />
          <div style={{ marginTop: 12 }}>
            <Linea etiqueta="Cuota préstamo BANBIF" color={C.coral} valor={soles(f.banbif[mi])} />
            <Linea etiqueta="Fraccionamiento SUNAT" color={C.gold}
              valor={f.sunat[mi] > 0 ? soles(f.sunat[mi]) : 'Finalizado'} />
            {ir > 0 && <Linea etiqueta="Impuesto a la renta" color={C.muted} valor={soles(ir)} />}
            <div style={{
              display: 'flex', justifyContent: 'space-between', padding: '12px 0 4px',
              marginTop: 4, borderTop: '2px solid var(--surface-2)', fontWeight: 700,
            }}>
              <span>Total a pagar</span>
              <span>{soles(deuda + ir)}</span>
            </div>
          </div>
          {cuotaBanbif && (
            <div style={{ marginTop: 16 }}>
              <ProgressRow label="Préstamo BANBIF pagado"
                value={data.deuda.param.monto - cuotaBanbif.saldoFinal}
                max={data.deuda.param.monto} color={C.teal}
                right={soles(cuotaBanbif.saldoFinal) + ' pendiente'} />
              <div style={{ fontSize: '.78rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                Cuota {cuotaBanbif.n} de {data.deuda.param.plazo} ·
                préstamo original de {soles(data.deuda.param.monto)}
              </div>
            </div>
          )}
        </Card>

        {/* Ahorro / metas */}
        <Card>
          <CardHead title="Ahorro para tus metas"
            note={`${soles(ahorro)} este mes, repartidos entre tus objetivos`}
            tag="Ejemplo" />
          <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 14 }}>
            {METAS.map((m) => {
              const Ico = Icon[m.icon]
              const mensual = ahorro * m.peso
              const anual = totalAhorro12 * m.peso
              return (
                <div key={m.nombre} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{
                    width: 40, height: 40, borderRadius: 11, flex: 'none',
                    background: m.color + '22', color: m.color,
                    display: 'grid', placeItems: 'center',
                  }}>
                    <Ico style={{ width: 20, height: 20 }} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <strong style={{ fontSize: '.9rem' }}>{m.nombre}</strong>
                      <strong style={{ fontSize: '.9rem' }}>{soles(mensual)}</strong>
                    </div>
                    <div className="bar-track" style={{ height: 8 }}>
                      <div className="bar-fill" style={{ width: m.peso * 100 + '%', background: m.color }} />
                    </div>
                    <div style={{ fontSize: '.74rem', color: 'var(--ink-muted)', marginTop: 4 }}>
                      Proyección a 12 meses: <strong>{soles(anual)}</strong>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
          <div style={{
            marginTop: 16, padding: '10px 13px', borderRadius: 11,
            background: 'var(--surface-2)', fontSize: '.79rem', color: 'var(--ink-muted)',
          }}>
            El reparto entre metas es un ejemplo ilustrativo. El monto total de ahorro
            ({soles(ahorro)}/mes) proviene del presupuesto registrado en la base de datos.
          </div>
        </Card>
      </div>
    </div>
  )
}

function B({ children, c }) {
  return <strong style={{ color: c || 'var(--ink)' }}>{children}</strong>
}

function Linea({ etiqueta, color, valor }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 10,
      padding: '9px 0', borderBottom: '1px solid var(--surface-2)', fontSize: '.88rem',
    }}>
      <i style={{ width: 9, height: 9, borderRadius: 3, background: color, flex: 'none' }} />
      <span style={{ color: 'var(--ink-soft)' }}>{etiqueta}</span>
      <strong style={{ marginLeft: 'auto' }}>{valor}</strong>
    </div>
  )
}

function CascadaTip({ active, payload }) {
  if (!active || !payload || !payload.length) return null
  const p = payload.find((x) => x.dataKey === 'valor')
  if (!p) return null
  const { name, monto, tipo } = p.payload
  const signo = tipo === 'in' ? '+' : tipo === 'end' ? '=' : '−'
  return (
    <div style={{
      background: '#fff', border: '1px solid var(--border)', borderRadius: 12,
      padding: '10px 13px', boxShadow: '0 10px 30px -10px rgba(36,55,52,.35)', fontSize: '.84rem',
    }}>
      <div style={{ fontWeight: 700, marginBottom: 3 }}>{name}</div>
      <div style={{ color: 'var(--ink-soft)' }}>{signo} {soles(Math.abs(monto))}</div>
    </div>
  )
}
