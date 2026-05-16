// Cliente del API.
//  - En producción VITE_API_URL apunta al Web App de Google Apps Script.
//  - En local (sin esa variable) usa el servidor Express a través de /api.
const BASE = import.meta.env.VITE_API_URL || '/api'

// contraseña de acceso, en memoria (la fija el store tras el login)
let clave = ''
export function setClave(c) { clave = c || '' }

async function llamar(action, extra) {
  let r
  try {
    r = await fetch(BASE, {
      method: 'POST',
      // text/plain evita la verificación CORS "preflight" (la exige Apps Script)
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, password: clave, ...extra }),
    })
  } catch {
    throw new Error('No se pudo conectar con el servidor.')
  }
  if (!r.ok) throw new Error('El servidor respondió con un error (' + r.status + ').')

  let data
  try { data = await r.json() } catch { throw new Error('Respuesta inválida del servidor.') }

  if (!data.ok) {
    const err = new Error(data.error || 'Error desconocido')
    if (String(data.error || '').toLowerCase().includes('contraseña')) err.codigo = 'auth'
    throw err
  }
  return data
}

export const api = {
  getDatos: () => llamar('datos'),
  addCita: (cita) => llamar('add', { cita }),
  updateCita: (id, cita) => llamar('update', { id, cita }),
  deleteCita: (id) => llamar('delete', { id }),
}
