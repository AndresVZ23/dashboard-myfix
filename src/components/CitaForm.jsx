// Formulario de cita reutilizable: sirve para registrar (modo "crear")
// y para editar una cita existente (modo "editar").
import { useEffect, useMemo, useState } from 'react'
import { useStore } from '../store.jsx'
import { Card, CardHead } from './ui.jsx'
import { Icon } from '../icons.jsx'
import { soles, fechaLarga } from '../lib/format.js'
import { C } from '../lib/theme.js'
import generos from '../data/generos.json'

export const HOY = new Date().toISOString().slice(0, 10)
const HORAS = Array.from({ length: 15 }, (_, i) => String(i + 7).padStart(2, '0') + ':00')

export const citaVacia = () => ({
  fechaCita: HOY, hora: '', paciente: '', genero: '', fNacimiento: '',
  documento: '', formaPago: 'Transferencia Bancaria', tarifa: '',
  pagado: 'Sí', ausencia: 'No',
})

// convierte una cita del API al formato que usa el formulario
export const formDesdeCita = (c) => ({
  fechaCita: c.fechaCita || HOY,
  hora: c.hora || '',
  paciente: c.paciente || '',
  genero: c.genero || '',
  fNacimiento: c.fNacimiento || '',
  documento: c.documento || '',
  formaPago: c.formaPago || 'Transferencia Bancaria',
  tarifa: c.tarifa ?? '',
  pagado: c.pagado || 'Sí',
  ausencia: c.ausencia || 'No',
})

export function calcEdad(fNac, fCita) {
  if (!fNac || !fCita) return null
  const n = new Date(fNac + 'T00:00:00')
  const c = new Date(fCita + 'T00:00:00')
  if (isNaN(n) || isNaN(c) || n > c) return null
  let a = c.getFullYear() - n.getFullYear()
  let m = c.getMonth() - n.getMonth()
  if (c.getDate() < n.getDate()) m -= 1
  if (m < 0) { a -= 1; m += 12 }
  return { anios: a, meses: m }
}

export default function CitaForm({ modo = 'crear', initial, onSubmit, onCancelar }) {
  const { citas, lanzarToast } = useStore()
  const [form, setForm] = useState(() => initial || citaVacia())
  const [errores, setErrores] = useState({})
  const [guardando, setGuardando] = useState(false)
  const editar = modo === 'editar'

  const set = (campo) => (e) => {
    const v = e && e.target ? e.target.value : e
    setForm((f) => ({ ...f, [campo]: v }))
    setErrores((er) => ({ ...er, [campo]: undefined }))
  }

  // paciente recurrente / autodetección de género por nombre
  const recurrente = useMemo(() => {
    const key = form.paciente.trim().toLowerCase()
    if (key.length < 3) return null
    const ms = citas.filter((c) => (c.paciente || '').trim().toLowerCase() === key)
    if (!ms.length) return null
    const ord = [...ms].sort((a, b) => (a.fechaCita || '').localeCompare(b.fechaCita || ''))
    return { visitas: ms.length, ultima: ord[ord.length - 1] }
  }, [form.paciente, citas])

  useEffect(() => {
    const key = form.paciente.trim().toLowerCase()
    if (key.length < 3) return
    if (recurrente) {
      const u = recurrente.ultima
      setForm((f) => ({
        ...f,
        genero: f.genero || u.genero || '',
        fNacimiento: f.fNacimiento || u.fNacimiento || '',
        documento: f.documento || (u.documento || ''),
      }))
    } else {
      const g = generos[key.split(/\s+/)[0]]
      if (g) setForm((f) => ({ ...f, genero: f.genero || g }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.paciente, recurrente])

  const tarifaNum = Number(form.tarifa) || 0
  const edad = calcEdad(form.fNacimiento, form.fechaCita)
  const derivado = {
    valorNeto: Math.round(tarifaNum * 0.82 * 100) / 100,
    impuesto: Math.round(tarifaNum * 0.18 * 100) / 100,
    ingreso: form.pagado === 'Sí' ? tarifaNum : 0,
  }

  function validar() {
    const e = {}
    if (!form.fechaCita) e.fechaCita = 'Indica la fecha de la cita'
    if (!form.paciente.trim()) e.paciente = 'Ingresa el nombre del paciente'
    if (!form.genero) e.genero = 'Selecciona el género'
    if (!(tarifaNum > 0)) e.tarifa = 'La tarifa debe ser mayor a 0'
    if (form.fNacimiento && edad === null) e.fNacimiento = 'Fecha de nacimiento inválida'
    return e
  }

  async function guardar() {
    const e = validar()
    setErrores(e)
    if (Object.keys(e).length) {
      lanzarToast('Revisa los campos marcados', 'bad')
      return
    }
    setGuardando(true)
    try {
      await onSubmit(form)
      if (!editar) setForm({ ...citaVacia(), fechaCita: form.fechaCita })
    } catch (err) {
      lanzarToast(err.message || 'No se pudo guardar', 'bad')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="grid g-2-1">
      {/* ---- Formulario ---- */}
      <Card>
        <CardHead
          title={editar ? 'Editar datos de la cita' : 'Datos de la cita'}
          note="Los campos derivados (edad, impuestos) se calculan solos"
          tag={editar ? 'Edición' : 'Nueva cita'} />

        <div className="form-grid" style={{ marginTop: 16 }}>
          <Field label="Fecha de la cita" error={errores.fechaCita}>
            <input type="date" className={`input ${errores.fechaCita ? 'err' : ''}`}
              value={form.fechaCita} max={HOY} onChange={set('fechaCita')} />
          </Field>

          <Field label="Hora">
            <select className="select" value={form.hora} onChange={set('hora')}>
              <option value="">— Sin especificar —</option>
              {HORAS.map((h) => <option key={h} value={h}>{h}</option>)}
            </select>
          </Field>

          <Field label="Nombre del paciente" error={errores.paciente} full
            hint={recurrente
              ? `Paciente con ${recurrente.visitas} cita(s) en el sistema · última el ${fechaLarga(recurrente.ultima.fechaCita)}`
              : 'Si es paciente nuevo, el sistema detecta el género por el nombre'}>
            <input type="text" className={`input ${errores.paciente ? 'err' : ''}`}
              placeholder="Ej. María Fernanda Quispe Rojas"
              value={form.paciente} onChange={set('paciente')} />
          </Field>

          <Field label="Género" error={errores.genero}>
            <div className="seg">
              <button type="button" className={form.genero === 'F' ? 'on' : ''}
                onClick={() => set('genero')('F')}>Femenino</button>
              <button type="button" className={form.genero === 'M' ? 'on' : ''}
                onClick={() => set('genero')('M')}>Masculino</button>
            </div>
          </Field>

          <Field label="Documento (DNI)">
            <input type="text" className="input" inputMode="numeric"
              placeholder="Opcional" value={form.documento} onChange={set('documento')} />
          </Field>

          <Field label="Fecha de nacimiento" error={errores.fNacimiento}
            hint={edad ? `Edad: ${edad.anios} años y ${edad.meses} meses` : 'Opcional'}>
            <input type="date" className={`input ${errores.fNacimiento ? 'err' : ''}`}
              value={form.fNacimiento} max={form.fechaCita} onChange={set('fNacimiento')} />
          </Field>

          <Field label="Tarifa (S/)" error={errores.tarifa}>
            <input type="number" className={`input ${errores.tarifa ? 'err' : ''}`}
              min="0" step="10" placeholder="Ej. 250"
              value={form.tarifa} onChange={set('tarifa')} />
          </Field>

          <Field label="Forma de pago">
            <select className="select" value={form.formaPago} onChange={set('formaPago')}>
              <option>Transferencia Bancaria</option>
              <option>Efectivo</option>
            </select>
          </Field>

          <Field label="¿Cita pagada?">
            <div className="seg">
              <button type="button" className={form.pagado === 'Sí' ? 'on' : ''}
                onClick={() => set('pagado')('Sí')}>Sí, pagada</button>
              <button type="button" className={form.pagado === 'No' ? 'on' : ''}
                onClick={() => set('pagado')('No')}>Pendiente</button>
            </div>
          </Field>

          <Field label="¿Hubo ausencia?">
            <div className="seg">
              <button type="button" className={form.ausencia === 'No' ? 'on' : ''}
                onClick={() => set('ausencia')('No')}>Asistió</button>
              <button type="button" className={form.ausencia === 'Sí' ? 'on' : ''}
                onClick={() => set('ausencia')('Sí')}>No asistió</button>
            </div>
          </Field>
        </div>

        <div style={{ display: 'flex', gap: 10, marginTop: 22 }}>
          <button className="btn btn-primary" disabled={guardando} onClick={guardar}>
            <Icon.check />
            {guardando ? 'Guardando…' : editar ? 'Guardar cambios' : 'Registrar cita'}
          </button>
          {editar ? (
            <button className="btn btn-ghost" disabled={guardando} onClick={onCancelar}>
              Cancelar
            </button>
          ) : (
            <button className="btn btn-ghost" disabled={guardando}
              onClick={() => { setForm(citaVacia()); setErrores({}) }}>
              Limpiar
            </button>
          )}
        </div>
      </Card>

      {/* ---- Vista previa ---- */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <Card>
          <CardHead title="Vista previa" note="Cómo quedará guardada la cita" />
          <div style={{ marginTop: 10 }}>
            <Prev label="Paciente" value={form.paciente || '—'} />
            <Prev label="Fecha" value={form.fechaCita ? fechaLarga(form.fechaCita) : '—'} />
            <Prev label="Edad calculada"
              value={edad ? `${edad.anios} años, ${edad.meses} meses` : '—'} />
            <Prev label="Tarifa" value={tarifaNum ? soles(tarifaNum) : '—'} />
            <Prev label="Valor neto (82%)" value={tarifaNum ? soles(derivado.valorNeto, 2) : '—'} />
            <Prev label="Impuesto (18%)" value={tarifaNum ? soles(derivado.impuesto, 2) : '—'} />
            <Prev label="Ingreso recibido" value={soles(derivado.ingreso)}
              strong color={derivado.ingreso ? C.teal : C.muted} />
          </div>
        </Card>

        <Card style={{ background: 'linear-gradient(150deg,#eef6f4,#f1eef7)' }}>
          <div style={{ display: 'flex', gap: 12 }}>
            <div style={{
              width: 38, height: 38, borderRadius: 11, flex: 'none',
              background: '#fff', display: 'grid', placeItems: 'center', color: C.teal,
            }}>
              <Icon.trend />
            </div>
            <div style={{ fontSize: '.85rem', color: 'var(--ink-soft)', lineHeight: 1.5 }}>
              {editar
                ? <>Al guardar los cambios, los <strong>5 tableros</strong> se recalculan
                  al instante con los nuevos datos.</>
                : <>Al registrar la cita, los <strong>5 tableros</strong> se recalculan
                  automáticamente: KPIs, evolución mensual, segmentación, mapa de calor y más.</>}
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}

function Field({ label, error, hint, full, children }) {
  return (
    <div className="field" style={full ? { gridColumn: '1 / -1' } : undefined}>
      <label>{label}</label>
      {children}
      {error
        ? <span className="hint" style={{ color: 'var(--danger)' }}>{error}</span>
        : hint ? <span className="hint">{hint}</span> : null}
    </div>
  )
}

function Prev({ label, value, strong, color }) {
  return (
    <div style={{
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      padding: '9px 0', borderBottom: '1px solid var(--surface-2)', fontSize: '.88rem',
    }}>
      <span style={{ color: 'var(--ink-muted)' }}>{label}</span>
      <span style={{ fontWeight: strong ? 700 : 600, color: color || 'var(--ink)' }}>{value}</span>
    </div>
  )
}
