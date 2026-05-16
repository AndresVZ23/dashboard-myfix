import {
  ResponsiveContainer, BarChart, Bar, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, PieChart, Pie, Cell,
} from 'recharts'
import { useStore } from '../store.jsx'
import { Card, CardHead, Kpi, SectionTitle, ChartTip, ProgressRow } from '../components/ui.jsx'
import { soles, miles, pct } from '../lib/format.js'
import { C, colorAnio } from '../lib/theme.js'

export default function Finanzas() {
  const { analytics: a } = useStore()
  const k = a.kpis

  return (
    <div className="page">
      <div className="grid g-kpi">
        <Kpi icon="coin" label="Ingresos facturados" value={k.ingresos}
          format={(v) => soles(v)} accent="var(--teal-100)" accentInk="var(--teal-600)"
          foot="suma de tarifas" />
        <Kpi icon="wallet" label="Ingreso recibido" value={k.recibido}
          format={(v) => soles(v)} accent="#f3ecfb" accentInk="var(--lav-600)"
          foot="efectivamente cobrado" />
        <Kpi icon="ticket" label="Ticket promedio" value={k.ticket}
          format={(v) => soles(v, 2)} accent="#fbf1e3" accentInk="#b07a2e"
          foot="por cita" />
        <Kpi icon="check" label="Tasa de cobranza" value={k.pctCobrado * 100}
          format={(v) => pct(v)} accent="#e6f3ec" accentInk="var(--ok)"
          foot={`${k.noPagadas} citas no pagadas`} />
      </div>

      {/* Ingresos mensuales por año */}
      <SectionTitle>Ingresos mensuales por año</SectionTitle>
      <Card className="mt" style={{ marginTop: 4 }}>
        <CardHead title="Comparativo de ingresos mes a mes"
          note="Cada barra es un año · permite ver estacionalidad" tag="S/ por mes" />
        <div style={{ height: 318, marginTop: 10 }}>
          <ResponsiveContainer>
            <BarChart data={a.porMes} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
              <CartesianGrid stroke={C.grid} vertical={false} />
              <XAxis dataKey="mes" tick={{ fontSize: 11, fill: C.muted }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: C.muted }} axisLine={false} tickLine={false}
                tickFormatter={(v) => 'S/' + v / 1000 + 'k'} />
              <Tooltip cursor={{ fill: 'rgba(47,143,131,.06)' }}
                content={<ChartTip fmt={(v) => soles(v)} />} />
              {a.anios.map((y) => (
                <Bar key={y} dataKey={'i' + y} name={String(y)} fill={colorAnio(y)}
                  radius={[4, 4, 0, 0]} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="legend">
          {a.anios.map((y) => (
            <span key={y}><i style={{ background: colorAnio(y) }} />{y}</span>
          ))}
        </div>
      </Card>

      {/* Ticket mensual + forma de pago */}
      <div className="grid g-2-1 mt">
        <Card>
          <CardHead title="Evolución del ticket promedio"
            note="Ingreso promedio por cita, mes a mes" />
          <div style={{ height: 256, marginTop: 8 }}>
            <ResponsiveContainer>
              <LineChart data={a.serieMensual} margin={{ top: 8, right: 10, left: -6, bottom: 0 }}>
                <defs>
                  <linearGradient id="gTk" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor={C.tealLight} />
                    <stop offset="100%" stopColor={C.lav} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={C.grid} vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: C.muted }}
                  interval="preserveStartEnd" minTickGap={26} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: C.muted }} axisLine={false} tickLine={false}
                  domain={['dataMin - 20', 'dataMax + 20']} tickFormatter={(v) => 'S/' + Math.round(v)} />
                <Tooltip content={<ChartTip fmt={(v) => soles(v, 2)} />} />
                <Line type="monotone" dataKey="ticket" name="Ticket promedio"
                  stroke="url(#gTk)" strokeWidth={3} dot={false} activeDot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHead title="Forma de pago" note="Distribución de citas" />
          <div style={{ height: 168, marginTop: 6 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie data={a.formaPago} dataKey="citas" nameKey="forma"
                  innerRadius={46} outerRadius={74} paddingAngle={3} stroke="none">
                  {a.formaPago.map((f, i) => (
                    <Cell key={f.forma} fill={i === 0 ? C.teal : C.gold} />
                  ))}
                </Pie>
                <Tooltip content={<ChartTip fmt={(v) => miles(v) + ' citas'} />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div style={{ marginTop: 8 }}>
            {a.formaPago.map((f, i) => (
              <ProgressRow key={f.forma} label={f.forma} value={f.citas} max={k.totalCitas}
                color={i === 0 ? C.teal : C.gold}
                right={`${pct(f.pct * 100)} · ${soles(f.ingresos)}`} />
            ))}
          </div>
        </Card>
      </div>

      {/* Cobranza por año */}
      <SectionTitle>Cobranza por año</SectionTitle>
      <Card className="mt" pad={false} style={{ marginTop: 4, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="tbl">
            <thead>
              <tr>
                <th>Año</th><th className="num">Citas</th><th className="num">Pagadas</th>
                <th className="num">No pagadas</th><th className="num">Facturado</th>
                <th className="num">Recibido</th><th>% Cobrado</th>
              </tr>
            </thead>
            <tbody>
              {a.porAnio.map((y) => {
                const cob = (y.citas - y.noPagadas) / (y.citas || 1)
                return (
                  <tr key={y.anio}>
                    <td><strong>{y.anio}</strong></td>
                    <td className="num">{miles(y.citas)}</td>
                    <td className="num">{miles(y.citas - y.noPagadas)}</td>
                    <td className="num">{y.noPagadas}</td>
                    <td className="num">{soles(y.ingresos)}</td>
                    <td className="num">{soles(y.recibido)}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                        <div className="bar-track" style={{ width: 90 }}>
                          <div className="bar-fill" style={{ width: cob * 100 + '%', background: C.teal }} />
                        </div>
                        <span style={{ fontSize: '.82rem', fontWeight: 700 }}>{pct(cob * 100)}</span>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
