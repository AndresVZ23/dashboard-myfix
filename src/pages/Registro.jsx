import { useMemo, useState } from 'react'
import { useStore } from '../store.jsx'
import { Card, CardHead, SectionTitle } from '../components/ui.jsx'
import CitaForm, { citaVacia } from '../components/CitaForm.jsx'
import { Icon } from '../icons.jsx'
import { soles, fechaLarga } from '../lib/format.js'

export default function Registro() {
  const { citas, registrarCita, eliminarCita, lanzarToast } = useStore()
  const [sesionIds, setSesionIds] = useState([])

  async function handleSubmit(form) {
    const creada = await registrarCita(form)
    setSesionIds((s) => [creada.id, ...s])
    lanzarToast(`Cita de ${creada.paciente} registrada · tableros actualizados`, 'ok')
  }

  async function borrar(id) {
    try {
      await eliminarCita(id)
      setSesionIds((s) => s.filter((x) => x !== id))
      lanzarToast('Cita eliminada', 'ok')
    } catch (err) {
      lanzarToast(err.message || 'No se pudo eliminar', 'bad')
    }
  }

  const recientes = useMemo(
    () => [...citas].sort((a, b) => b.id - a.id).slice(0, 8),
    [citas],
  )

  return (
    <div className="page">
      <CitaForm modo="crear" initial={citaVacia()} onSubmit={handleSubmit} />

      <SectionTitle>Últimas citas registradas</SectionTitle>
      <Card className="mt" pad={false} style={{ marginTop: 4, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="tbl">
            <thead>
              <tr>
                <th>Paciente</th><th>Fecha</th><th>Hora</th><th>Género</th>
                <th className="num">Tarifa</th><th>Pago</th><th>Estado</th><th />
              </tr>
            </thead>
            <tbody>
              {recientes.map((c) => (
                <tr key={c.id}>
                  <td><strong>{c.paciente}</strong></td>
                  <td>{fechaLarga(c.fechaCita)}</td>
                  <td>{c.hora || '—'}</td>
                  <td>{c.genero === 'F' ? 'Femenino' : c.genero === 'M' ? 'Masculino' : '—'}</td>
                  <td className="num">{soles(c.tarifa)}</td>
                  <td>{c.formaPago === 'Efectivo' ? 'Efectivo' : 'Transferencia'}</td>
                  <td>
                    <span className={`badge ${c.pagado === 'Sí' ? 'b-ok' : 'b-warn'}`}>
                      {c.pagado === 'Sí' ? 'Pagada' : 'Pendiente'}
                    </span>
                  </td>
                  <td>
                    {sesionIds.includes(c.id) && (
                      <button className="btn btn-ghost" style={{ padding: '6px 9px' }}
                        title="Eliminar (registrada en esta sesión)"
                        onClick={() => borrar(c.id)}>
                        <Icon.trash style={{ width: 15, height: 15 }} />
                      </button>
                    )}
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
