import {
  ResponsiveContainer, BarChart, Bar, AreaChart, Area, XAxis, YAxis,
  CartesianGrid, Tooltip, Cell,
} from 'recharts'
import { useStore } from '../store.jsx'
import { Card, CardHead, Kpi, SectionTitle, ChartTip } from '../components/ui.jsx'
import Heatmap from '../components/Heatmap.jsx'
import { miles, pct, dec1, soles } from '../lib/format.js'
import { C } from '../lib/theme.js'

export default function Clinica() {
  const { analytics: a } = useStore()
  const k = a.kpis

  const diaPico = [...a.porDia].sort((x, y) => y.citas - x.citas)[0] || {}
  const franjaPico = [...a.porFranja].sort((x, y) => y.citas - x.citas)[0] || {}
  const maxFranja = Math.max(...a.porFranja.map((f) => f.citas), 1)

  return (
    <div className="page">
      <div className="grid g-kpi">
        <Kpi icon="calendar" label="Citas por mes" value={k.citasPorMes}
          format={(v) => dec1(v)} accent="var(--teal-100)" accentInk="var(--teal-600)"
          foot="promedio en meses activos" />
        <Kpi icon="sun" label={`Citas en ${diaPico.dia || '—'}`} value={diaPico.citas || 0}
          format={miles} accent="#fbf1e3" accentInk="#b07a2e" foot="día más concurrido" />
        <Kpi icon="clock" label="Franja pico" value={franjaPico.citas || 0} format={miles}
          accent="#f3ecfb" accentInk="var(--lav-600)" foot={franjaPico.franja || '—'} />
        <Kpi icon="alert" label="Ausencias" value={k.ausencias} format={miles}
          accent="#f8e7e3" accentInk="var(--danger)"
          foot={`${pct((k.ausencias / (k.totalCitas || 1)) * 100, 2)} del total`} />
      </div>

      {/* Heatmap */}
      <SectionTitle>Mapa de calor de ocupación</SectionTitle>
      <Card className="mt" style={{ marginTop: 4 }}>
        <CardHead title="Citas por día de la semana y hora"
          note="Identifica los bloques horarios de mayor y menor demanda"
          tag="Patrón histórico" />
        <div style={{ marginTop: 14 }}>
          <Heatmap heat={a.heat} heatMax={a.heatMax} />
        </div>
      </Card>

      {/* Día de la semana + franja horaria */}
      <div className="grid g-2 mt">
        <Card>
          <CardHead title="Citas por día de la semana" note="Volumen acumulado 2023–2026" />
          <div style={{ height: 256, marginTop: 8 }}>
            <ResponsiveContainer>
              <BarChart data={a.porDia} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
                <CartesianGrid stroke={C.grid} vertical={false} />
                <XAxis dataKey="dia" tick={{ fontSize: 11, fill: C.muted }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: C.muted }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: 'rgba(47,143,131,.06)' }}
                  content={<ChartTip fmt={(v, p) => p.dataKey === 'ingresos' ? soles(v) : miles(v) + ' citas'} />} />
                <Bar dataKey="citas" name="Citas" radius={[6, 6, 0, 0]} barSize={34}>
                  {a.porDia.map((d) => (
                    <Cell key={d.dia} fill={d === diaPico ? C.teal : C.tealLight} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHead title="Distribución por franja horaria"
            note="Proporción de citas según el momento del día" />
          <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {a.porFranja.map((f) => (
              <div key={f.franja}>
                <div style={{ display: 'flex', fontSize: '.85rem', marginBottom: 5 }}>
                  <span style={{ fontWeight: 600 }}>{f.franja}</span>
                  <span style={{ marginLeft: 'auto', color: 'var(--ink-muted)' }}>
                    {miles(f.citas)} citas · {pct(f.pct * 100)}
                  </span>
                </div>
                <div className="bar-track" style={{ height: 11 }}>
                  <div className="bar-fill" style={{
                    width: (f.citas / maxFranja) * 100 + '%',
                    background: f === franjaPico
                      ? `linear-gradient(90deg, ${C.lav}, ${C.teal})`
                      : C.tealLight,
                  }} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Nuevos pacientes */}
      <SectionTitle>Captación de nuevos pacientes</SectionTitle>
      <Card className="mt" style={{ marginTop: 4 }}>
        <CardHead title="Pacientes nuevos por mes"
          note="Cantidad de pacientes cuya primera cita ocurrió en ese mes" tag="Cohorte" />
        <div style={{ height: 248, marginTop: 10 }}>
          <ResponsiveContainer>
            <AreaChart data={a.nuevosPorMes} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="gNuevos" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={C.lav} stopOpacity={0.4} />
                  <stop offset="100%" stopColor={C.lav} stopOpacity={0.03} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={C.grid} vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: C.muted }}
                interval="preserveStartEnd" minTickGap={26} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: C.muted }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip content={<ChartTip fmt={(v) => miles(v) + ' nuevos'} />} />
              <Area type="monotone" dataKey="nuevos" name="Nuevos pacientes"
                stroke={C.lav} strokeWidth={2.6} fill="url(#gNuevos)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  )
}
