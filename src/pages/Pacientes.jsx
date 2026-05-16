import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  Cell, RadialBarChart, RadialBar, PolarAngleAxis,
} from 'recharts'
import { useStore } from '../store.jsx'
import { Card, CardHead, Kpi, SectionTitle, ChartTip, Badge } from '../components/ui.jsx'
import { soles, miles, pct, dec1, fechaLarga } from '../lib/format.js'
import { C } from '../lib/theme.js'
import { Icon } from '../icons.jsx'

const SEG_COLOR = {
  'Única visita': C.coral, 'Ocasional': C.gold, 'Regular': C.sky,
  'Frecuente': C.teal, 'VIP': C.lav,
}
const ACCION = {
  'Inactivo +1 año': 'Llamada de reactivación',
  'En riesgo': 'Mensaje de seguimiento',
  'Seguimiento': 'Recordatorio amable',
  'Activo': 'Sin acción',
}

export default function Pacientes() {
  const { analytics: a } = useStore()
  const r = a.retencion
  const maxSeg = Math.max(...a.frecuencia.map((s) => s.pacientes), 1)

  return (
    <div className="page">
      <div className="grid g-kpi">
        <Kpi icon="users" label="Pacientes únicos" value={r.pacientes} format={miles}
          accent="var(--teal-100)" accentInk="var(--teal-600)" foot="atendidos al menos una vez" />
        <Kpi icon="heart" label="Tasa de retención" value={r.tasaRetencion * 100}
          format={(v) => pct(v)} accent="#f3ecfb" accentInk="var(--lav-600)"
          foot={`${r.recurrentes} pacientes recurrentes`} />
        <Kpi icon="spark" label="Pacientes VIP" value={r.vip} format={miles}
          accent="#fbf1e3" accentInk="#b07a2e"
          foot={`generan ${pct(r.pctIngresosVip * 100)} de ingresos`} />
        <Kpi icon="refresh" label="Visitas por paciente" value={r.promVisitas}
          format={(v) => dec1(v)} accent="#eaf2f7" accentInk="#3d7ea0"
          foot={`${r.unaVez} vinieron una sola vez`} />
      </div>

      {/* Segmentación */}
      <SectionTitle>Segmentación por frecuencia de visitas</SectionTitle>
      <div className="grid g-1-2" style={{ marginTop: 4 }}>
        <Card>
          <CardHead title="Retención" note="Pacientes que regresaron" />
          <div style={{ height: 178, marginTop: 4, position: 'relative' }}>
            <ResponsiveContainer>
              <RadialBarChart innerRadius="74%" outerRadius="100%"
                data={[{ v: r.tasaRetencion * 100 }]} startAngle={90} endAngle={-270}>
                <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
                <RadialBar dataKey="v" cornerRadius={20} fill={C.lav} background={{ fill: '#eee8f6' }} />
              </RadialBarChart>
            </ResponsiveContainer>
            <div style={{
              position: 'absolute', inset: 0, display: 'grid', placeItems: 'center',
              textAlign: 'center', pointerEvents: 'none',
            }}>
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 600 }}>
                  {pct(r.tasaRetencion * 100, 0)}
                </div>
                <div style={{ fontSize: '.76rem', color: 'var(--ink-muted)' }}>regresan</div>
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
            <MiniStat label="Recurrentes" value={miles(r.recurrentes)} />
            <MiniStat label="Una sola vez" value={miles(r.unaVez)} />
          </div>
        </Card>

        <Card>
          <CardHead title="Embudo de fidelización"
            note="De visita única a paciente VIP" tag="5 segmentos" />
          <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 13 }}>
            {a.frecuencia.map((s) => (
              <div key={s.segmento}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 5 }}>
                  <span style={{ fontWeight: 600, fontSize: '.88rem', minWidth: 104 }}>{s.segmento}</span>
                  <span style={{ fontSize: '.78rem', color: 'var(--ink-muted)' }}>
                    {s.pacientes} pacientes · {miles(s.citas)} citas
                  </span>
                  <span style={{ marginLeft: 'auto', fontWeight: 700, fontSize: '.86rem' }}>
                    {soles(s.ingresos)}
                  </span>
                </div>
                <div className="bar-track" style={{ height: 12 }}>
                  <div className="bar-fill" style={{
                    width: (s.pacientes / maxSeg) * 100 + '%',
                    background: SEG_COLOR[s.segmento],
                  }} />
                </div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 14, fontSize: '.8rem', color: 'var(--ink-muted)' }}>
            Los pacientes VIP (20+ visitas) concentran <strong style={{ color: C.lav }}>
            {pct(r.pctIngresosVip * 100)}</strong> de los ingresos totales.
          </div>
        </Card>
      </div>

      {/* Edad + Top pacientes */}
      <div className="grid g-2 mt">
        <Card>
          <CardHead title="Distribución por rango de edad" note="Citas atendidas según edad del paciente" />
          <div style={{ height: 256, marginTop: 8 }}>
            <ResponsiveContainer>
              <BarChart data={a.edad} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
                <CartesianGrid stroke={C.grid} vertical={false} />
                <XAxis dataKey="rango" tick={{ fontSize: 10, fill: C.muted }} axisLine={false}
                  tickLine={false} interval={0} angle={-18} textAnchor="end" height={48} />
                <YAxis tick={{ fontSize: 11, fill: C.muted }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: 'rgba(47,143,131,.06)' }}
                  content={<ChartTip fmt={(v, p) => p.dataKey === 'ingresos' ? soles(v) : miles(v) + ' citas'} />} />
                <Bar dataKey="citas" name="Citas" radius={[6, 6, 0, 0]} barSize={30}>
                  {a.edad.map((e, i) => {
                    const t = i / (a.edad.length - 1)
                    const mix = (x, y) => Math.round(x + (y - x) * t)
                    return <Cell key={e.rango}
                      fill={`rgb(${mix(130, 124)},${mix(196, 106)},${mix(184, 184)})`} />
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card pad={false}>
          <div className="card-pad" style={{ paddingBottom: 4 }}>
            <CardHead title="Top 10 pacientes" note="Por ingresos generados" tag="Ranking" />
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="tbl">
              <thead>
                <tr><th>#</th><th>Paciente</th><th>Segmento</th>
                  <th className="num">Visitas</th><th className="num">Ingresos</th></tr>
              </thead>
              <tbody>
                {a.topPacientes.map((p, i) => (
                  <tr key={p.id}>
                    <td><span className="rank">{i + 1}</span></td>
                    <td><strong>{p.nombre}</strong></td>
                    <td><Badge>{p.clasificacion}</Badge></td>
                    <td className="num">{p.visitas}</td>
                    <td className="num">{soles(p.ingresos)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* Seguimiento */}
      <SectionTitle>Lista de seguimiento</SectionTitle>
      <div className="grid g-kpi" style={{ marginTop: 4 }}>
        <Kpi icon="users" label="En seguimiento" value={a.segMeta.total} format={miles}
          accent="var(--teal-100)" accentInk="var(--teal-600)" foot="pacientes con 2+ visitas" />
        <Kpi icon="clock" label="Sin venir +6 meses" value={a.segMeta.riesgo6m} format={miles}
          accent="#fbf0e0" accentInk="var(--warn)" foot="en riesgo de abandono" />
        <Kpi icon="alert" label="Inactivos +1 año" value={a.segMeta.inactivo1a} format={miles}
          accent="#f8e7e3" accentInk="var(--danger)" foot="requieren reactivación" />
        <Kpi icon="coin" label="Ingreso potencial" value={a.segMeta.potencial}
          format={(v) => soles(v)} accent="#f3ecfb" accentInk="var(--lav-600)"
          foot="si se recuperan los inactivos" />
      </div>

      <Card className="mt" pad={false} style={{ overflow: 'hidden' }}>
        <div className="card-pad" style={{ paddingBottom: 4 }}>
          <CardHead title="Pacientes que necesitan atención"
            note="Ordenados por tiempo sin venir · los 14 más urgentes" />
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="tbl">
            <thead>
              <tr>
                <th>Paciente</th><th>Visitas</th><th>Última cita</th>
                <th className="num">Días sin venir</th><th>Estado</th>
                <th className="num">Histórico</th><th>Acción sugerida</th>
              </tr>
            </thead>
            <tbody>
              {a.seguimiento.slice(0, 14).map((p) => (
                <tr key={p.id}>
                  <td><strong>{p.nombre}</strong>
                    <span style={{ color: 'var(--ink-muted)', marginLeft: 6, fontSize: '.8rem' }}>
                      {p.genero === 'F' ? '♀' : '♂'}
                    </span>
                  </td>
                  <td>{p.visitas}</td>
                  <td>{fechaLarga(p.ultimaCita)}</td>
                  <td className="num">{miles(p.diasSinVenir)}</td>
                  <td><Badge>{p.estado}</Badge></td>
                  <td className="num">{soles(p.ingresos)}</td>
                  <td style={{ color: 'var(--ink-soft)', fontSize: '.83rem' }}>
                    <Icon.phone style={{ width: 13, height: 13, verticalAlign: -2, marginRight: 5, color: C.muted }} />
                    {ACCION[p.estado]}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}

function MiniStat({ label, value }) {
  return (
    <div style={{
      flex: 1, background: 'var(--surface-2)', borderRadius: 12, padding: '10px 12px',
    }}>
      <div style={{ fontSize: '.74rem', color: 'var(--ink-muted)' }}>{label}</div>
      <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>{value}</div>
    </div>
  )
}
