/**
 * ===========================================================================
 *  BACKEND DEL PANEL DEL CONSULTORIO  ·  Google Apps Script
 * ===========================================================================
 *  Este script reemplaza al servidor local: lee y escribe las citas y el
 *  presupuesto directamente en la hoja de calculo de Google.
 *
 *  COMO INSTALARLO  (ver guia completa en DEPLOY.md):
 *   1. Abre la hoja de calculo "Consultorio_BD" en Google Sheets.
 *   2. Menu  Extensiones > Apps Script.
 *   3. Borra el contenido y pega TODO este archivo.
 *   4. Cambia CLAVE_ACCESO por una contraseña secreta.
 *   5. Implementar > Nueva implementacion > Aplicacion web.
 *        - Ejecutar como: Yo
 *        - Quien tiene acceso: Cualquier persona
 *   6. Copia la URL que termina en /exec  ->  va en VITE_API_URL.
 * ===========================================================================
 */

// >>>>>>>>>>  CAMBIA ESTA CONTRASEÑA  <<<<<<<<<<
// Es la clave que se pedira al entrar a la aplicacion.
var CLAVE_ACCESO = 'consultorio-2026'

var TZ = 'America/Lima'
var MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio',
  'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']

// ----------------------------------------------------------------- HTTP ----
function doGet() {
  return responder({ ok: true, mensaje: 'API del Consultorio activa. Usa POST.' })
}

function doPost(e) {
  var lock = LockService.getScriptLock()
  try {
    var body = JSON.parse(e.postData.contents)
    if (String(body.password) !== CLAVE_ACCESO) {
      return responder({ ok: false, error: 'Contraseña incorrecta' })
    }
    lock.waitLock(25000)
    switch (body.action) {
      case 'datos':
        return responder({ ok: true, citas: leerCitas(), presupuesto: leerPresupuesto() })
      case 'add':
        return responder({ ok: true, cita: agregarCita(body.cita) })
      case 'update':
        return responder({ ok: true, cita: actualizarCita(Number(body.id), body.cita) })
      case 'delete':
        eliminarCita(Number(body.id))
        return responder({ ok: true })
      default:
        return responder({ ok: false, error: 'Accion no reconocida: ' + body.action })
    }
  } catch (err) {
    return responder({ ok: false, error: String((err && err.message) || err) })
  } finally {
    try { lock.releaseLock() } catch (x) {}
  }
}

function responder(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON)
}

// --------------------------------------------------------------- utiles ----
function hojaDe(nombre) {
  var h = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nombre)
  if (!h) throw new Error('Falta la pestaña "' + nombre + '" en la hoja de calculo.')
  return h
}
function aFecha(v) {
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'yyyy-MM-dd')
  return (v === '' || v == null) ? null : String(v)
}
function aHora(v) {
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'HH:mm')
  return (v === '' || v == null) ? null : String(v).slice(0, 5)
}
function esAfirmativo(v) {
  if (v === true) return true
  var t = String(v == null ? '' : v).trim().toLowerCase()
  return t === 'si' || t === 'sí' || t === 'true' || t === '1'
}

// ---------------------------------------------------------------- citas ----
function leerCitas() {
  var datos = hojaDe('Citas').getDataRange().getValues()
  var head = datos[0]
  var citas = []
  for (var i = 1; i < datos.length; i++) {
    if (datos[i][0] === '' || datos[i][0] == null) continue
    var c = {}
    for (var j = 0; j < head.length; j++) c[head[j]] = datos[i][j]
    c.id = Number(c.id)
    c.idPaciente = Number(c.idPaciente)
    c.anio = Number(c.anio)
    c.mesNum = Number(c.mesNum)
    c.tarifa = Number(c.tarifa) || 0
    c.valorNeto = Number(c.valorNeto) || 0
    c.impuesto = Number(c.impuesto) || 0
    c.ingresoRecibido = Number(c.ingresoRecibido) || 0
    c.edadAnios = (c.edadAnios === '' || c.edadAnios == null) ? null : Number(c.edadAnios)
    c.edadMeses = (c.edadMeses === '' || c.edadMeses == null) ? null : Number(c.edadMeses)
    c.fechaCita = aFecha(c.fechaCita)
    c.fNacimiento = aFecha(c.fNacimiento)
    c.hora = c.hora ? aHora(c.hora) : null
    c.documento = (c.documento === '' || c.documento == null) ? null : String(c.documento)
    citas.push(c)
  }
  return citas
}

function encabezados(hoja) {
  return hoja.getRange(1, 1, 1, hoja.getLastColumn()).getValues()[0]
}
function filaDesde(cita, head) {
  return head.map(function (k) { return cita[k] == null ? '' : cita[k] })
}
function filaDeId(hoja, id) {
  var datos = hoja.getDataRange().getValues()
  for (var i = 1; i < datos.length; i++) {
    if (Number(datos[i][0]) === id) return i + 1
  }
  return -1
}

function validar(c) {
  if (!c || !c.fechaCita || !String(c.paciente || '').trim()) {
    throw new Error('La fecha y el nombre del paciente son obligatorios.')
  }
  if (!(Number(c.tarifa) > 0)) {
    throw new Error('La tarifa debe ser mayor a 0.')
  }
}

// calcula los campos derivados de una cita (edad, impuestos, id de paciente)
function normalizarCita(input, citas) {
  var fecha = new Date(input.fechaCita + 'T00:00:00')
  var anio = fecha.getFullYear()
  var mesNum = fecha.getMonth() + 1

  var edadAnios = null, edadMeses = null
  if (input.fNacimiento) {
    var n = new Date(input.fNacimiento + 'T00:00:00')
    var a = anio - n.getFullYear()
    var m = mesNum - 1 - n.getMonth()
    if (fecha.getDate() < n.getDate()) m -= 1
    if (m < 0) { a -= 1; m += 12 }
    edadAnios = a; edadMeses = m
  }

  var nombre = String(input.paciente || '').trim()
  var clave = nombre.toLowerCase()
  var idPaciente = null, maxIdPac = 0
  for (var i = 0; i < citas.length; i++) {
    var p = citas[i]
    if (String(p.paciente || '').trim().toLowerCase() === clave) idPaciente = p.idPaciente
    if (Number(p.idPaciente) > maxIdPac) maxIdPac = Number(p.idPaciente)
  }
  if (idPaciente == null) idPaciente = maxIdPac + 1

  var tarifa = Number(input.tarifa) || 0
  var pagado = esAfirmativo(input.pagado) ? 'Sí' : 'No'

  return {
    id: 0,
    anio: anio, mes: MESES[mesNum - 1], mesNum: mesNum,
    fechaCita: input.fechaCita, hora: input.hora || null,
    idPaciente: idPaciente, paciente: nombre,
    genero: input.genero || null,
    fNacimiento: input.fNacimiento || null,
    documento: input.documento ? String(input.documento) : null,
    edadAnios: edadAnios, edadMeses: edadMeses,
    ausencia: esAfirmativo(input.ausencia) ? 'Sí' : 'No',
    formaPago: input.formaPago || 'Transferencia Bancaria',
    pagado: pagado, tarifa: tarifa,
    valorNeto: Math.round(tarifa * 0.82 * 100) / 100,
    impuesto: Math.round(tarifa * 0.18 * 100) / 100,
    ingresoRecibido: pagado === 'Sí' ? tarifa : 0
  }
}

function agregarCita(input) {
  validar(input)
  var hoja = hojaDe('Citas')
  var citas = leerCitas()
  var cita = normalizarCita(input, citas)
  var maxId = 0
  for (var i = 0; i < citas.length; i++) {
    if (Number(citas[i].id) > maxId) maxId = Number(citas[i].id)
  }
  cita.id = maxId + 1
  hoja.appendRow(filaDesde(cita, encabezados(hoja)))
  return cita
}

function actualizarCita(id, input) {
  validar(input)
  var hoja = hojaDe('Citas')
  var fila = filaDeId(hoja, id)
  if (fila === -1) throw new Error('Cita no encontrada (id ' + id + ').')
  var cita = normalizarCita(input, leerCitas())
  cita.id = id
  var head = encabezados(hoja)
  hoja.getRange(fila, 1, 1, head.length).setValues([filaDesde(cita, head)])
  return cita
}

function eliminarCita(id) {
  var hoja = hojaDe('Citas')
  var fila = filaDeId(hoja, id)
  if (fila === -1) throw new Error('Cita no encontrada (id ' + id + ').')
  hoja.deleteRow(fila)
}

// ---------------------------------------------------------- presupuesto ----
function leerTabla(nombre) {
  var datos = hojaDe(nombre).getDataRange().getValues()
  var head = datos[0]
  var out = []
  for (var i = 1; i < datos.length; i++) {
    if (datos[i][0] === '' || datos[i][0] == null) continue
    var o = {}
    for (var j = 0; j < head.length; j++) {
      var v = datos[i][j]
      if (head[j] === 'fecha' && v instanceof Date) v = Utilities.formatDate(v, TZ, 'yyyy-MM-dd')
      o[head[j]] = v
    }
    out.push(o)
  }
  return out
}

function leerFlujo() {
  var datos = hojaDe('Flujo').getDataRange().getValues()
  var head = datos[0]
  var meses = []
  for (var j = 2; j < head.length; j++) {
    var m = head[j]
    if (m instanceof Date) m = Utilities.formatDate(m, TZ, 'yyyy-MM-dd')
    meses.push(String(m))
  }
  var flujo = { meses: meses }
  for (var i = 1; i < datos.length; i++) {
    var clave = datos[i][0]
    if (!clave) continue
    var arr = []
    for (var k = 2; k < datos[i].length; k++) arr.push(Number(datos[i][k]) || 0)
    flujo[clave] = arr
  }
  return flujo
}

function leerParam() {
  var datos = hojaDe('DeudaParam').getDataRange().getValues()
  var p = {}
  for (var i = 1; i < datos.length; i++) {
    if (!datos[i][0]) continue
    p[datos[i][0]] = Number(datos[i][1])
  }
  return p
}

function leerPresupuesto() {
  return {
    flujo: leerFlujo(),
    categorias: leerTabla('Categorias'),
    detalle: leerTabla('Gastos'),
    deuda: { param: leerParam(), cronograma: leerTabla('Deuda') }
  }
}

// --------------------------------------------------------------- prueba ----
// Ejecuta esta funcion una vez desde el editor para autorizar el script
// y verificar que lee la hoja correctamente.
function probar() {
  var citas = leerCitas()
  var pre = leerPresupuesto()
  Logger.log('Citas leidas: ' + citas.length)
  Logger.log('Meses de flujo: ' + pre.flujo.meses.length)
  Logger.log('Cuotas de deuda: ' + pre.deuda.cronograma.length)
}
