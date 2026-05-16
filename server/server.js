// ---------------------------------------------------------------------------
//  Servidor LOCAL de desarrollo  ·  Consultorio Dra. Rocío Ramírez
//
//  En producción el backend es Google Apps Script (ver apps-script/Codigo.gs).
//  Este servidor replica el MISMO contrato para poder desarrollar sin internet:
//  una sola ruta POST /api con { action, password, ... }.
// ---------------------------------------------------------------------------
import express from 'express'
import cors from 'cors'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DB_PATH = path.join(__dirname, 'db.json')
const PRESUPUESTO_PATH = path.join(__dirname, '..', 'src', 'data', 'presupuesto.json')
const DIST_PATH = path.join(__dirname, '..', 'dist')
const PORT = process.env.PORT || 3001
// contraseña para el login en desarrollo (en producción se define en Apps Script)
const CLAVE = process.env.APP_PASSWORD || 'consultorio-2026'

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio',
  'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']

const esAfirmativo = (v) => {
  if (v === true) return true
  const t = String(v == null ? '' : v).trim().toLowerCase()
  return t === 'si' || t === 'sí' || t === 'true' || t === '1'
}

function loadDB() {
  try { return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8')) }
  catch { return { citas: [], meta: { nextId: 1 } } }
}
function saveDB(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 1), 'utf-8')
}
function loadPresupuesto() {
  try { return JSON.parse(fs.readFileSync(PRESUPUESTO_PATH, 'utf-8')) }
  catch { return null }
}

// calcula los campos derivados de una cita
function normalizarCita(input, db) {
  const fecha = new Date(input.fechaCita + 'T00:00:00')
  const anio = fecha.getFullYear()
  const mesNum = fecha.getMonth() + 1

  let edadAnios = null, edadMeses = null
  if (input.fNacimiento) {
    const n = new Date(input.fNacimiento + 'T00:00:00')
    let a = anio - n.getFullYear()
    let m = mesNum - 1 - n.getMonth()
    if (fecha.getDate() < n.getDate()) m -= 1
    if (m < 0) { a -= 1; m += 12 }
    edadAnios = a
    edadMeses = m
  }

  const nombre = (input.paciente || '').trim()
  const clave = nombre.toLowerCase()
  let idPaciente = null
  for (const c of db.citas) {
    if ((c.paciente || '').trim().toLowerCase() === clave) { idPaciente = c.idPaciente; break }
  }
  if (idPaciente == null) {
    const maxId = db.citas.reduce((mx, c) => Math.max(mx, c.idPaciente || 0), 0)
    idPaciente = maxId + 1
  }

  const tarifa = Number(input.tarifa) || 0
  const pagado = esAfirmativo(input.pagado) ? 'Sí' : 'No'

  return {
    id: db.meta.nextId,
    anio,
    mes: MESES[mesNum - 1],
    mesNum,
    fechaCita: input.fechaCita,
    hora: input.hora || null,
    idPaciente,
    paciente: nombre,
    genero: input.genero || null,
    fNacimiento: input.fNacimiento || null,
    documento: input.documento ? String(input.documento) : null,
    edadAnios,
    edadMeses,
    ausencia: esAfirmativo(input.ausencia) ? 'Sí' : 'No',
    formaPago: input.formaPago || 'Transferencia Bancaria',
    pagado,
    tarifa,
    valorNeto: Math.round(tarifa * 0.82 * 100) / 100,
    impuesto: Math.round(tarifa * 0.18 * 100) / 100,
    ingresoRecibido: pagado === 'Sí' ? tarifa : 0,
  }
}

function validar(c) {
  if (!c || !c.fechaCita || !String(c.paciente || '').trim()) {
    throw new Error('La fecha y el nombre del paciente son obligatorios.')
  }
  if (!(Number(c.tarifa) > 0)) {
    throw new Error('La tarifa debe ser mayor a 0.')
  }
}

const app = express()
app.use(cors())
app.use(express.json({ type: () => true })) // acepta text/plain como JSON

app.get('/api/health', (_req, res) => res.json({ ok: true }))

// ruta única: replica el doPost del Apps Script
app.post('/api', (req, res) => {
  const body = req.body || {}
  if (String(body.password) !== CLAVE) {
    return res.json({ ok: false, error: 'Contraseña incorrecta' })
  }
  try {
    if (body.action === 'datos') {
      return res.json({ ok: true, citas: loadDB().citas, presupuesto: loadPresupuesto() })
    }
    if (body.action === 'add') {
      validar(body.cita)
      const db = loadDB()
      const cita = normalizarCita(body.cita, db)
      db.citas.push(cita)
      db.meta.nextId += 1
      saveDB(db)
      return res.json({ ok: true, cita })
    }
    if (body.action === 'update') {
      validar(body.cita)
      const db = loadDB()
      const id = Number(body.id)
      const idx = db.citas.findIndex((c) => c.id === id)
      if (idx === -1) return res.json({ ok: false, error: 'Cita no encontrada.' })
      const cita = normalizarCita(body.cita, db)
      cita.id = id
      db.citas[idx] = cita
      saveDB(db)
      return res.json({ ok: true, cita })
    }
    if (body.action === 'delete') {
      const db = loadDB()
      const id = Number(body.id)
      const antes = db.citas.length
      db.citas = db.citas.filter((c) => c.id !== id)
      if (db.citas.length === antes) return res.json({ ok: false, error: 'Cita no encontrada.' })
      saveDB(db)
      return res.json({ ok: true })
    }
    return res.json({ ok: false, error: 'Acción no reconocida.' })
  } catch (err) {
    return res.json({ ok: false, error: err.message || 'Error del servidor.' })
  }
})

// sirve el build de producción si existe
if (fs.existsSync(DIST_PATH)) {
  app.use(express.static(DIST_PATH))
  app.get('*', (_req, res) => res.sendFile(path.join(DIST_PATH, 'index.html')))
}

app.listen(PORT, () => {
  console.log(`\n  Servidor local del Consultorio  ->  http://localhost:${PORT}`)
  console.log(`  ${loadDB().citas.length} citas · contraseña de desarrollo: "${CLAVE}"\n`)
})
