import { useMemo, useState } from 'react'
import { useStore } from '../store.jsx'
import { Card, CardHead, SectionTitle } from '../components/ui.jsx'
import CitaForm, { formDesdeCita } from '../components/CitaForm.jsx'
import { Icon } from '../icons.jsx'
import { soles, fechaLarga } from '../lib/format.js'

export default function ActualizarRegistro() {
  const { citas, actualizarCita, eliminarCita, lanzarToast } = useStore()
  const [q, setQ] = useState('')
  const [selId, setSelId] = useState(null)

  // resultados de búsqueda (por nombre, documento o fecha)
  const resultados = useMemo(() => {
    const key = q.trim().toLowerCase()
    let list = [...citas].sort((a, b) => b.id - a.id)
    if (key) {
      list = list.filter((c) =>
        (c.paciente || '').toLowerCase().includes(key) ||
        (c.documento || '').includes(key) ||
        (c.fechaCita || '').includes(key))
    }
    return list.slice(0, 40)
  }, [citas, q])

  const sel = useMemo(() => citas.find((c) => c.id === selId) || null, [citas, selId])

  async function handleSubmit(form) {
    const upd = await actualizarCita(sel.id, form)
    lanzarToast(`Cita de ${upd.paciente} actualizada · tableros recalculados`, 'ok')
  }

  async function borrar() {
    if (!sel) return
    if (!window.confirm(
      `¿Eliminar la cita de ${sel.paciente} del ${fechaLarga(sel.fechaCita)}?\n` +
      'Esta acción no se puede deshacer.')) return
    try {
      await eliminarCita(sel.id)
      lanzarToast('Cita eliminada · tableros recalculados', 'ok')
      setSelId(null)
    } catch (err) {
      lanzarToast(err.message || 'No se pudo eliminar', 'bad')
    }
  }

  return (
    <div className="page">
      {/* ---- Buscador ---- */}
      <Card>
        <CardHead title="Buscar la cita a editar"
          note="Filtra por nombre del paciente, documento o fecha (AAAA-MM-DD)"
          tag={`${citas.length.toLocaleString('es-PE')} citas`} />

        <div style={{ position: 'relative', marginTop: 14 }}>
          <Icon.search style={{
            position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)',
            width: 18, height: 18, color: 'var(--ink-muted)',
          }} />
          <input className="input" style={{ paddingLeft: 40 }}
            placeholder="Escribe el nombre del paciente…"
            value={q} onChange={(e) => setQ(e.target.value)} />
        </div>

        <div style={{
          marginTop: 14, maxHeight: 326, overflowY: 'auto',
          borderRadius: 12, border: '1px solid var(--border)',
        }}>
          <table className="tbl">
            <thead>
              <tr>
                <th>Paciente</th><th>Fecha</th><th>Hora</th>
                <th className="num">Tarifa</th><th>Pago</th><th />
              </tr>
            </thead>
            <tbody>
              {resultados.map((c) => (
                <tr key={c.id} onClick={() => setSelId(c.id)}
                  style={{ cursor: 'pointer', background: c.id === selId ? 'var(--teal-50)' : undefined }}>
                  <td><strong>{c.paciente}</strong></td>
                  <td>{fechaLarga(c.fechaCita)}</td>
                  <td>{c.hora || '—'}</td>
                  <td className="num">{soles(c.tarifa)}</td>
                  <td>
                    <span className={`badge ${c.pagado === 'Sí' ? 'b-ok' : 'b-warn'}`}>
                      {c.pagado === 'Sí' ? 'Pagada' : 'Pendiente'}
                    </span>
                  </td>
                  <td className="num">
                    <span style={{
                      color: c.id === selId ? 'var(--teal-600)' : 'var(--ink-muted)',
                      fontWeight: 700, fontSize: '.78rem',
                    }}>
                      {c.id === selId ? 'EDITANDO' : 'Editar →'}
                    </span>
                  </td>
                </tr>
              ))}
              {!resultados.length && (
                <tr><td colSpan={6}>
                  <div className="empty-state">Sin resultados para “{q}”.</div>
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* ---- Edición ---- */}
      {sel ? (
        <>
          <SectionTitle>Editando la cita de {sel.paciente}</SectionTitle>
          <CitaForm key={sel.id} modo="editar" initial={formDesdeCita(sel)}
            onSubmit={handleSubmit} onCancelar={() => setSelId(null)} />

          <Card className="mt" style={{
            marginTop: 18, display: 'flex', alignItems: 'center',
            gap: 14, flexWrap: 'wrap',
          }}>
            <div style={{ flex: 1, minWidth: 220 }}>
              <div style={{ fontWeight: 600 }}>¿La cita es incorrecta o está duplicada?</div>
              <div style={{ fontSize: '.83rem', color: 'var(--ink-muted)' }}>
                Puedes eliminarla por completo; los tableros se recalcularán.
              </div>
            </div>
            <button className="btn btn-ghost" onClick={borrar}
              style={{ color: 'var(--danger)', borderColor: '#f0d3cd' }}>
              <Icon.trash /> Eliminar esta cita
            </button>
          </Card>
        </>
      ) : (
        <Card className="mt" style={{ marginTop: 18 }}>
          <div className="empty-state">
            <Icon.edit style={{
              width: 30, height: 30, color: 'var(--ink-muted)',
              display: 'block', margin: '0 auto 10px',
            }} />
            Selecciona una cita de la lista para editar sus datos.
          </div>
        </Card>
      )}
    </div>
  )
}
