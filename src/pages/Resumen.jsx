import {
  ResponsiveContainer, ComposedChart, Area, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell,
} from 'recharts'
import { useStore } from '../store.jsx'
import { Card, CardHead, Kpi, SectionTitle, ChartTip } from '../components/ui.jsx'
import { soles, miles, pct, dec1 } from '../lib/format.js'
import { C, colorAnio } from '../lib/theme.js'

export default function Resumen() {
  const { analytics: a } = useStore()
  const k = a.kpis

  // crecimiento entre los dos ultimos años completos (excluye el año en curso)
  const anioActual = new Date().getFullYear()
  const completos = a.porAnio.filter((y) => y.anio !== anioActual)
  let dCitas, dIng, dTicket, dCitasMes
  if (completos.length >= 2) {
    const u = completos[completos.length - 1], p = completos[completos.length - 2]
    const d = (cur, prev) => {
      const v = prev ? (cur - prev) / prev : 0
      return { dir: v >= 0 ? 'up' : 'down', text: pct(Math.abs(v) * 100, 1) }
    }
    dCitas = d(u.citas, p.citas)
    dIng = d(u.ingresos, p.ingresos)
    dTicket = d(u.ticket, p.ticket)
    dCitasMes = d(u.citasMes, p.citasMes)
  }

  return (
    <div className="page">
      {/* ---- KPIs ---- */}
      <div className="grid g-kpi-5">
        <Kpi icon="calendar" label="Total de citas" value={k.totalCitas} format={miles}
          accent="var(--teal-100)" accentInk="var(--teal-600)"
          delta={dCitas} foot={dCitas ? 'vs. año anterior' : 'histórico 2023–2026'} />
        <Kpi icon="coin" label="Ingresos facturados" value={k.ingresos}
          format={(v) => soles(v)} accent="#f3ecfb" accentInk="var(--lav-600)"
          delta={dIng} foot={dIng ? 'vs. año anterior' : 'histórico'} />
        <Kpi icon="users" label="Pacientes únicos" value={k.pacientesUnicos} format={miles}
          accent="#eaf2f7" accentInk="#3d7ea0"
          foot={`Prom. ${dec1(a.retencion.promVisitas)} visitas c/u`} />
        <Kpi icon="ticket" label="Ticket promedio" value={k.ticket}
          format={(v) => soles(v, 2)} accent="#fbf1e3" accentInk="#b07a2e"
          delta={dTicket} foot="por cita atendida" />
        <Kpi icon="pulse" label="Citas por mes" value={k.citasPorMes}
          format={(v) => dec1(v)} accent="#e6f3ec" accentInk="var(--ok)"
          delta={dCitasMes} foot="promedio mensual" />
      </div>

      {/* ---- Evolución mensual ---- */}
      <SectionTitle>Evolución mensual</SectionTitle>
      <Card className="mt" style={{ marginTop: 4 }}>
        <CardHead title="Citas e ingresos a lo largo del tiempo"
          note="Cada punto es un mes · 2023 a la fecha" tag="Serie histórica" />
        <div style={{ height: 320, marginTop: 10 }}>
          <ResponsiveContainer>
            <ComposedChart data={a.serieMensual} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
              <defs>
                <linearGradient id="gCitas" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={C.teal} stopOpacity={0.34} />
                  <stop offset="100%" stopColor={C.teal} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={C.grid} vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: C.muted }}
                interval="preserveStartEnd" minTickGap={26} axisLine={false} tickLine={false} />
              <YAxis yAxisId="L" tick={{ fontSize: 11, fill: C.muted }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="R" orientation="right" tick={{ fontSize: 11, fill: C.muted }}
                axisLine={false} tickLine={false} tickFormatter={(v) => 'S/' + v / 1000 + 'k'} />
              <Tooltip content={<ChartTip fmt={(v, p) => p.dataKey === 'ingresos' ? soles(v) : miles(v)} />} />
              <Area yAxisId="L" type="monotone" dataKey="citas" name="Citas"
                stroke={C.teal} strokeWidth={2.5} fill="url(#gCitas)" />
              <Line yAxisId="R" type="monotone" dataKey="ingresos" name="Ingresos"
                stroke={C.lav} strokeWidth={2.4} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        <div className="legend">
          <span><i style={{ background: C.teal }} />Citas atendidas</span>
          <span><i style={{ background: C.lav }} />Ingresos facturados (S/)</span>
        </div>
      </Card>

      {/* ---- Comparativa anual + género ---- */}
      <SectionTitle>Comparativa por año</SectionTitle>
      <div className="grid g-2-1" style={{ marginTop: 4 }}>
        <Card>
          <CardHead title="Citas e ingresos por año" note="Volumen anual del consultorio" />
          <div style={{ height: 268, marginTop: 8 }}>
            <ResponsiveContainer>
              <BarChart data={a.porAnio} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                <CartesianGrid stroke={C.grid} vertical={false} />
                <XAxis dataKey="anio" tick={{ fontSize: 12, fill: C.muted }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="L" tick={{ fontSize: 11, fill: C.muted }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="R" orientation="right" tick={{ fontSize: 11, fill: C.muted }}
                  axisLine={false} tickLine={false} tickFormatter={(v) => 'S/' + v / 1000 + 'k'} />
                <Tooltip cursor={{ fill: 'rgba(47,143,131,.06)' }}
                  content={<ChartTip fmt={(v, p) => p.dataKey === 'ingresos' ? soles(v) : miles(v)} />} />
                <Bar yAxisId="L" dataKey="citas" name="Citas" radius={[6, 6, 0, 0]} barSize={26}>
                  {a.porAnio.map((y) => <Cell key={y.anio} fill={colorAnio(y.anio)} />)}
                </Bar>
                <Line yAxisId="R" type="monotone" dataKey="ingresos" name="Ingresos"
                  stroke={C.ink} strokeWidth={2.2} dot={{ r: 3, fill: C.ink }} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHead title="Distribución por género" note="Citas atendidas" />
          <div style={{ height: 184, marginTop: 6 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie data={a.genero} dataKey="citas" nameKey="etiqueta"
                  innerRadius={50} outerRadius={78} paddingAngle={3} stroke="none">
                  <Cell fill={C.lav} />
                  <Cell fill={C.teal} />
                </Pie>
                <Tooltip content={<ChartTip fmt={(v) => miles(v) + ' citas'} />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {a.genero.map((g, i) => (
              <div key={g.genero} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <i style={{ width: 11, height: 11, borderRadius: 4, background: i === 0 ? C.lav : C.teal }} />
                <span style={{ fontWeight: 600 }}>{g.etiqueta}</span>
                <span style={{ marginLeft: 'auto', color: 'var(--ink-muted)', fontSize: '.85rem' }}>
                  {pct(g.pctCitas * 100)}
                </span>
                <strong style={{ width: 56, textAlign: 'right' }}>{miles(g.citas)}</strong>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* ---- Tabla por año ---- */}
      <SectionTitle>Detalle por año</SectionTitle>
      <Card className="mt" pad={false} style={{ marginTop: 4, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="tbl">
            <thead>
              <tr>
                <th>Año</th><th className="num">Citas</th><th className="num">Ingresos</th>
                <th className="num">Ticket prom.</th><th className="num">Citas/mes</th>
                <th className="num">Pacientes</th><th className="num">% Cobrado</th>
              </tr>
            </thead>
            <tbody>
              {a.porAnio.map((y) => (
                <tr key={y.anio}>
                  <td><strong>{y.anio}</strong></td>
                  <td className="num">{miles(y.citas)}</td>
                  <td className="num">{soles(y.ingresos)}</td>
                  <td className="num">{soles(y.ticket, 2)}</td>
                  <td className="num">{dec1(y.citasMes)}</td>
                  <td className="num">{miles(y.pacientes)}</td>
                  <td className="num">{pct((1 - y.noPagadas / (y.citas || 1)) * 100)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
