import {
  ResponsiveContainer, ComposedChart, Bar, Line, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell,
} from 'recharts'
import { Card, CardHead, Kpi, SectionTitle, ChartTip } from '../components/ui.jsx'
import { soles, miles, pct, MESES_C } from '../lib/format.js'
import { C } from '../lib/theme.js'
import { useStore } from '../store.jsx'

const mesLabel = (iso) => {
  const [y, m] = iso.split('-')
  return MESES_C[+m - 1] + ' ' + y.slice(2)
}
const prom = (arr) => arr.reduce((a, b) => a + b, 0) / (arr.length || 1)
const CAT_COLOR = { 'Común': C.teal, 'Lujo': C.lav, 'Excepcional': C.gold, 'Ahorro': C.sky, 'Deuda': C.coral }

export default function FlujoCaja() {
  const { presupuesto } = useStore()
  if (!presupuesto) {
    return <div className="page"><div className="empty-state">Presupuesto no disponible.</div></div>
  }
  const { flujo, categorias, detalle, deuda } = presupuesto

  const flujoData = flujo.meses.map((iso, i) => ({
    label: mesLabel(iso),
    ingresos: flujo.totalIngresos[i],
    egresos: flujo.totalEgresos[i],
    acumulado: flujo.flujoAcumulado[i],
  }))
  const cronograma = deuda.cronograma.slice(0, deuda.param.plazo)
    .map((c) => ({ ...c, label: mesLabel(c.fecha) }))
  const topGastos = [...detalle].sort((a, b) => b.promedio - a.promedio).slice(0, 8)

  return (
    <div className="page">
      <div className="grid g-kpi">
        <Kpi icon="trend" label="Ingreso mensual proyectado" value={prom(flujo.totalIngresos)}
          format={(v) => soles(v)} accent="var(--teal-100)" accentInk="var(--teal-600)"
          foot="promedio 12 meses" />
        <Kpi icon="wallet" label="Egreso mensual proyectado" value={prom(flujo.totalEgresos)}
          format={(v) => soles(v)} accent="#fbf1e3" accentInk="#b07a2e"
          foot="presupuesto + obligaciones" />
        <Kpi icon="coin" label="Flujo acumulado" value={flujo.flujoAcumulado[flujo.flujoAcumulado.length - 1]}
          format={(v) => soles(v)} accent="#e6f3ec" accentInk="var(--ok)"
          foot="saldo proyectado a 12 meses" />
        <Kpi icon="cash" label="Cuota préstamo BANBIF" value={deuda.param.cuota}
          format={(v) => soles(v)} accent="#f8e7e3" accentInk="var(--danger)"
          foot={`${deuda.param.plazo} cuotas mensuales`} />
      </div>

      {/* Flujo de caja */}
      <SectionTitle>Flujo de caja proyectado</SectionTitle>
      <Card className="mt" style={{ marginTop: 4 }}>
        <CardHead title="Ingresos, egresos y saldo acumulado"
          note="Proyección mayo 2026 – abril 2027 (incluye ingresos del consultorio, sueldos y obligaciones)"
          tag="Proyección" />
        <div style={{ height: 320, marginTop: 10 }}>
          <ResponsiveContainer>
            <ComposedChart data={flujoData} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
              <CartesianGrid stroke={C.grid} vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: C.muted }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: C.muted }} axisLine={false} tickLine={false}
                tickFormatter={(v) => 'S/' + v / 1000 + 'k'} />
              <Tooltip cursor={{ fill: 'rgba(47,143,131,.06)' }}
                content={<ChartTip fmt={(v) => soles(v)} />} />
              <Bar dataKey="ingresos" name="Ingresos" fill={C.teal} radius={[4, 4, 0, 0]} barSize={15} />
              <Bar dataKey="egresos" name="Egresos" fill={C.coral} radius={[4, 4, 0, 0]} barSize={15} />
              <Line type="monotone" dataKey="acumulado" name="Saldo acumulado"
                stroke={C.lav} strokeWidth={2.8} dot={{ r: 3, fill: C.lav }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        <div className="legend">
          <span><i style={{ background: C.teal }} />Ingresos</span>
          <span><i style={{ background: C.coral }} />Egresos</span>
          <span><i style={{ background: C.lav }} />Saldo acumulado</span>
        </div>
      </Card>

      {/* Composición del gasto */}
      <div className="grid g-1-2 mt">
        <Card>
          <CardHead title="Composición del gasto" note="Promedio mensual por categoría" />
          <div style={{ height: 184, marginTop: 6 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie data={categorias} dataKey="promedio" nameKey="categoria"
                  innerRadius={48} outerRadius={78} paddingAngle={3} stroke="none">
                  {categorias.map((c) => <Cell key={c.categoria} fill={CAT_COLOR[c.categoria] || C.muted} />)}
                </Pie>
                <Tooltip content={<ChartTip fmt={(v) => soles(v)} />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {categorias.map((c) => (
              <div key={c.categoria} style={{ display: 'flex', alignItems: 'center', gap: 9, fontSize: '.86rem' }}>
                <i style={{ width: 11, height: 11, borderRadius: 4, background: CAT_COLOR[c.categoria] || C.muted }} />
                <span style={{ fontWeight: 600 }}>{c.categoria}</span>
                <span style={{ marginLeft: 'auto', color: 'var(--ink-muted)' }}>{pct(c.pct * 100)}</span>
                <strong style={{ width: 78, textAlign: 'right' }}>{soles(c.promedio)}</strong>
              </div>
            ))}
          </div>
        </Card>

        <Card pad={false}>
          <div className="card-pad" style={{ paddingBottom: 4 }}>
            <CardHead title="Mayores gastos mensuales" note="Top 8 conceptos por promedio" />
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="tbl">
              <thead>
                <tr><th>Concepto</th><th>Categoría</th>
                  <th className="num">Diciembre</th><th className="num">Enero</th>
                  <th className="num">Promedio</th></tr>
              </thead>
              <tbody>
                {topGastos.map((g) => (
                  <tr key={g.concepto}>
                    <td><strong>{g.concepto}</strong></td>
                    <td>
                      <span style={{
                        display: 'inline-flex', alignItems: 'center', gap: 6,
                        fontSize: '.82rem', color: 'var(--ink-soft)',
                      }}>
                        <i style={{
                          width: 9, height: 9, borderRadius: 3,
                          background: CAT_COLOR[g.categoria] || C.muted,
                        }} />
                        {g.categoria}
                      </span>
                    </td>
                    <td className="num">{soles(g.diciembre)}</td>
                    <td className="num">{soles(g.enero)}</td>
                    <td className="num"><strong>{soles(g.promedio)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* Deuda BANBIF */}
      <SectionTitle>Préstamo BANBIF</SectionTitle>
      <div className="grid g-kpi" style={{ marginTop: 4 }}>
        <Kpi icon="cash" label="Monto del préstamo" value={deuda.param.monto}
          format={(v) => soles(v)} accent="var(--teal-100)" accentInk="var(--teal-600)"
          foot={`${deuda.param.plazo} meses de plazo`} />
        <Kpi icon="coin" label="Total a pagar" value={deuda.param.totalPagar}
          format={(v) => soles(v)} accent="#f3ecfb" accentInk="var(--lav-600)"
          foot="capital + intereses" />
        <Kpi icon="trend" label="Total de intereses" value={deuda.param.totalIntereses}
          format={(v) => soles(v)} accent="#f8e7e3" accentInk="var(--danger)"
          foot={`TCEA ${pct(deuda.param.tcea * 100)}`} />
        <Kpi icon="wallet" label="Cuota mensual" value={deuda.param.cuota}
          format={(v) => soles(v)} accent="#fbf1e3" accentInk="#b07a2e" foot="cuota fija" />
      </div>

      <Card className="mt">
        <CardHead title="Cronograma de amortización"
          note="Cómo disminuye el saldo del préstamo cuota a cuota" tag={`${cronograma.length} cuotas`} />
        <div style={{ height: 280, marginTop: 10 }}>
          <ResponsiveContainer>
            <AreaChart data={cronograma} margin={{ top: 8, right: 8, left: 6, bottom: 0 }}>
              <defs>
                <linearGradient id="gSaldo" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={C.teal} stopOpacity={0.32} />
                  <stop offset="100%" stopColor={C.teal} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={C.grid} vertical={false} />
              <XAxis dataKey="n" tick={{ fontSize: 11, fill: C.muted }} axisLine={false} tickLine={false}
                interval={5} tickFormatter={(v) => 'Cuota ' + v} />
              <YAxis tick={{ fontSize: 11, fill: C.muted }} axisLine={false} tickLine={false}
                tickFormatter={(v) => 'S/' + Math.round(v / 1000) + 'k'} />
              <Tooltip content={<ChartTip fmt={(v) => soles(v)} />}
                labelFormatter={(v) => 'Cuota ' + v} />
              <Area type="monotone" dataKey="saldoFinal" name="Saldo pendiente"
                stroke={C.teal} strokeWidth={2.6} fill="url(#gSaldo)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  )
}
