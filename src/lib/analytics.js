// ===========================================================================
//  Motor de analitica.  Funcion pura: citas[] -> agregaciones para dashboards.
//  Todo se recalcula cuando se registra una cita nueva (memoizado en el store).
// ===========================================================================
import { diaSemana, MESES_C } from './format.js'

const sum = (arr, f) => arr.reduce((a, x) => a + (f(x) || 0), 0)

export function rangoEdad(a) {
  if (a == null) return null
  if (a <= 5) return '0-5'
  if (a <= 9) return '6-9'
  if (a <= 12) return '10-12'
  if (a <= 15) return '13-15'
  if (a <= 18) return '16-18'
  if (a <= 25) return '19-25'
  if (a <= 35) return '26-35'
  if (a <= 50) return '36-50'
  return '51+'
}
export const RANGOS_EDAD = ['0-5', '6-9', '10-12', '13-15', '16-18', '19-25', '26-35', '36-50', '51+']

export function clasificar(v) {
  if (v <= 1) return 'Única visita'
  if (v <= 3) return 'Ocasional'
  if (v <= 9) return 'Regular'
  if (v <= 19) return 'Frecuente'
  return 'VIP'
}
export const SEGMENTOS = ['Única visita', 'Ocasional', 'Regular', 'Frecuente', 'VIP']

export function franja(h) {
  if (h == null) return null
  if (h <= 9) return 'Mañana temprana'
  if (h <= 11) return 'Mañana'
  if (h <= 13) return 'Mediodía'
  if (h <= 15) return 'Tarde temprana'
  if (h <= 17) return 'Tarde'
  if (h <= 19) return 'Tarde-noche'
  return 'Noche'
}
export const FRANJAS = ['Mañana temprana', 'Mañana', 'Mediodía', 'Tarde temprana', 'Tarde', 'Tarde-noche', 'Noche']

const horaInt = (h) => (h ? parseInt(h.split(':')[0], 10) : null)
const moda = (arr) => {
  const c = {}; let best = null, bn = -1
  for (const v of arr) { c[v] = (c[v] || 0) + 1; if (c[v] > bn) { bn = c[v]; best = v } }
  return best
}

export function analizar(citas) {
  const n = citas.length
  const ingresos = sum(citas, (c) => c.tarifa)
  const recibido = sum(citas, (c) => c.ingresoRecibido)
  const pacientesSet = new Set(citas.map((c) => c.idPaciente))
  const pacientesUnicos = pacientesSet.size
  const ticket = n ? ingresos / n : 0

  // ---- meses transcurridos (criterio calendario: incluye meses sin citas) -
  const hoy = new Date()
  const ymDe = (iso) => {
    const [y, m] = iso.split('-').map(Number)
    return y * 12 + m
  }
  const fechasOrden = citas.map((c) => c.fechaCita).filter(Boolean).sort()
  const firstYM = fechasOrden.length ? ymDe(fechasOrden[0]) : 0
  const lastYM = fechasOrden.length ? ymDe(fechasOrden[fechasOrden.length - 1]) : 0
  const todayYM = hoy.getFullYear() * 12 + (hoy.getMonth() + 1)
  const endYM = Math.max(lastYM, todayYM)
  const mesesCalendario = firstYM ? endYM - firstYM + 1 : 0
  // meses de calendario de un año dentro del rango [1ra cita .. hoy]
  const mesesDeAnio = (Y) => {
    if (!firstYM) return 0
    const lo = Math.max(firstYM, Y * 12 + 1)
    const hi = Math.min(endYM, Y * 12 + 12)
    return Math.max(0, hi - lo + 1)
  }

  // ---- por año -----------------------------------------------------------
  const anioMap = new Map()
  for (const c of citas) {
    if (!anioMap.has(c.anio)) anioMap.set(c.anio, [])
    anioMap.get(c.anio).push(c)
  }
  const anios = [...anioMap.keys()].sort()
  const porAnio = anios.map((y) => {
    const g = anioMap.get(y)
    const ing = sum(g, (c) => c.tarifa)
    const mesesY = mesesDeAnio(y)
    return {
      anio: y, citas: g.length, ingresos: ing,
      recibido: sum(g, (c) => c.ingresoRecibido),
      ticket: g.length ? ing / g.length : 0,
      citasMes: mesesY ? g.length / mesesY : 0,
      noPagadas: g.filter((c) => c.pagado !== 'Sí').length,
      pacientes: new Set(g.map((c) => c.idPaciente)).size,
      pctEfectivo: g.length ? g.filter((c) => c.formaPago === 'Efectivo').length / g.length : 0,
      pctTransfer: g.length ? g.filter((c) => c.formaPago !== 'Efectivo').length / g.length : 0,
    }
  })

  // ---- serie mensual cronologica ----------------------------------------
  const fechas = citas.map((c) => c.fechaCita).filter(Boolean).sort()
  const serieMensual = []
  const porMesAnio = {} // 'YYYY-M' -> {citas, ingresos}
  for (const c of citas) {
    const k = c.anio + '-' + c.mesNum
    if (!porMesAnio[k]) porMesAnio[k] = { citas: 0, ingresos: 0 }
    porMesAnio[k].citas++
    porMesAnio[k].ingresos += c.tarifa || 0
  }
  if (fechas.length) {
    const [y0, m0] = fechas[0].split('-').map(Number)
    const [y1, m1] = fechas[fechas.length - 1].split('-').map(Number)
    let y = y0, m = m0
    while (y < y1 || (y === y1 && m <= m1)) {
      const d = porMesAnio[y + '-' + m] || { citas: 0, ingresos: 0 }
      serieMensual.push({
        key: y + '-' + String(m).padStart(2, '0'),
        label: MESES_C[m - 1] + ' ' + String(y).slice(2),
        anio: y, mes: m, citas: d.citas, ingresos: d.ingresos,
        ticket: d.citas ? d.ingresos / d.citas : 0,
      })
      m++; if (m > 12) { m = 1; y++ }
    }
  }

  // ---- citas e ingresos por mes (1-12) comparando años ------------------
  const porMes = MESES_C.map((nombre, i) => {
    const fila = { mes: nombre, mesNum: i + 1 }
    for (const y of anios) {
      const d = porMesAnio[y + '-' + (i + 1)] || { citas: 0, ingresos: 0 }
      fila['c' + y] = d.citas
      fila['i' + y] = d.ingresos
    }
    return fila
  })

  // ---- genero ------------------------------------------------------------
  const genMap = { F: [], M: [] }
  for (const c of citas) (genMap[c.genero] || (genMap[c.genero] = [])).push(c)
  const genero = ['F', 'M'].map((g) => {
    const grp = genMap[g] || []
    const ing = sum(grp, (c) => c.tarifa)
    return {
      genero: g,
      etiqueta: g === 'F' ? 'Mujeres' : 'Hombres',
      citas: grp.length,
      ingresos: ing,
      pacientes: new Set(grp.map((c) => c.idPaciente)).size,
      ticket: grp.length ? ing / grp.length : 0,
      pctCitas: n ? grp.length / n : 0,
    }
  })

  // ---- edad --------------------------------------------------------------
  const edadMap = {}
  for (const c of citas) {
    const r = rangoEdad(c.edadAnios)
    if (!r) continue
    if (!edadMap[r]) edadMap[r] = { citas: 0, ingresos: 0 }
    edadMap[r].citas++
    edadMap[r].ingresos += c.tarifa || 0
  }
  const edad = RANGOS_EDAD.map((r) => {
    const d = edadMap[r] || { citas: 0, ingresos: 0 }
    return {
      rango: r + ' años', citas: d.citas, ingresos: d.ingresos,
      ticket: d.citas ? d.ingresos / d.citas : 0,
      pct: n ? d.citas / n : 0,
    }
  })

  // ---- pacientes (agregado por idPaciente) ------------------------------
  const pMap = new Map()
  for (const c of citas) {
    if (!pMap.has(c.idPaciente)) {
      pMap.set(c.idPaciente, {
        id: c.idPaciente, nombre: c.paciente, genero: c.genero,
        documento: c.documento, visitas: 0, ingresos: 0,
        pagos: [], fechas: [],
      })
    }
    const p = pMap.get(c.idPaciente)
    p.visitas++
    p.ingresos += c.tarifa || 0
    p.pagos.push(c.formaPago)
    if (c.fechaCita) p.fechas.push(c.fechaCita)
    if (c.paciente) p.nombre = c.paciente
  }
  const pacientes = [...pMap.values()].map((p) => {
    p.fechas.sort()
    const ultima = p.fechas[p.fechas.length - 1]
    const primera = p.fechas[0]
    let dias = null
    if (ultima) {
      const [y, m, d] = ultima.split('-').map(Number)
      dias = Math.round((hoy - new Date(y, m - 1, d)) / 86400000)
    }
    return {
      id: p.id, nombre: p.nombre, genero: p.genero, documento: p.documento,
      visitas: p.visitas, ingresos: p.ingresos,
      ticket: p.visitas ? p.ingresos / p.visitas : 0,
      formaPago: moda(p.pagos),
      clasificacion: clasificar(p.visitas),
      primeraCita: primera, ultimaCita: ultima, diasSinVenir: dias,
    }
  })

  // ---- frecuencia / segmentacion ----------------------------------------
  const frecuencia = SEGMENTOS.map((s) => {
    const grp = pacientes.filter((p) => p.clasificacion === s)
    const cit = sum(grp, (p) => p.visitas)
    const ing = sum(grp, (p) => p.ingresos)
    return {
      segmento: s, pacientes: grp.length, citas: cit, ingresos: ing,
      ticket: cit ? ing / cit : 0,
      pctPacientes: pacientesUnicos ? grp.length / pacientesUnicos : 0,
      pctIngresos: ingresos ? ing / ingresos : 0,
    }
  })

  // ---- retencion ---------------------------------------------------------
  const recurrentes = pacientes.filter((p) => p.visitas >= 2).length
  const unaVez = pacientes.filter((p) => p.visitas === 1).length
  const vip = pacientes.filter((p) => p.clasificacion === 'VIP')
  const retencion = {
    pacientes: pacientesUnicos,
    promVisitas: pacientesUnicos ? n / pacientesUnicos : 0,
    unaVez, recurrentes,
    tasaRetencion: pacientesUnicos ? recurrentes / pacientesUnicos : 0,
    vip: vip.length,
    pctIngresosVip: ingresos ? sum(vip, (p) => p.ingresos) / ingresos : 0,
    ticketGlobal: ticket,
    ticketVip: sum(vip, (p) => p.visitas) ? sum(vip, (p) => p.ingresos) / sum(vip, (p) => p.visitas) : 0,
  }

  // ---- top pacientes -----------------------------------------------------
  const topPacientes = [...pacientes].sort((a, b) => b.ingresos - a.ingresos).slice(0, 10)

  // ---- lista de seguimiento (>=2 visitas, mas inactivos primero) --------
  const seguimiento = pacientes
    .filter((p) => p.visitas >= 2)
    .sort((a, b) => (a.ultimaCita || '').localeCompare(b.ultimaCita || ''))
    .map((p) => {
      let estado = 'Activo'
      if (p.diasSinVenir > 365) estado = 'Inactivo +1 año'
      else if (p.diasSinVenir > 180) estado = 'En riesgo'
      else if (p.diasSinVenir > 90) estado = 'Seguimiento'
      return { ...p, estado }
    })
  const segMeta = {
    total: seguimiento.length,
    riesgo6m: seguimiento.filter((p) => p.diasSinVenir > 180).length,
    inactivo1a: seguimiento.filter((p) => p.diasSinVenir > 365).length,
    potencial: sum(seguimiento.filter((p) => p.diasSinVenir > 180), (p) => p.ticket),
  }

  // ---- nuevos pacientes por mes (cohorte de primera cita) ---------------
  const nuevosMap = {}
  for (const p of pacientes) {
    if (!p.primeraCita) continue
    const [y, m] = p.primeraCita.split('-').map(Number)
    const k = y + '-' + String(m).padStart(2, '0')
    nuevosMap[k] = (nuevosMap[k] || 0) + 1
  }
  const nuevosPorMes = serieMensual.map((s) => ({
    label: s.label, nuevos: nuevosMap[s.key] || 0,
  }))

  // ---- dia de la semana --------------------------------------------------
  const diaMap = Array.from({ length: 7 }, () => ({ citas: 0, ingresos: 0 }))
  for (const c of citas) {
    const d = diaSemana(c.fechaCita)
    if (d == null) continue
    diaMap[d].citas++
    diaMap[d].ingresos += c.tarifa || 0
  }
  const DIAS_C = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
  const porDia = diaMap.map((d, i) => ({
    dia: DIAS_C[i], citas: d.citas, ingresos: d.ingresos,
    ticket: d.citas ? d.ingresos / d.citas : 0,
  }))

  // ---- franja horaria ----------------------------------------------------
  const franjaMap = {}
  for (const c of citas) {
    const f = franja(horaInt(c.hora))
    if (!f) continue
    if (!franjaMap[f]) franjaMap[f] = { citas: 0, ingresos: 0 }
    franjaMap[f].citas++
    franjaMap[f].ingresos += c.tarifa || 0
  }
  const conHora = sum(FRANJAS, (f) => (franjaMap[f] ? franjaMap[f].citas : 0))
  const porFranja = FRANJAS.map((f) => {
    const d = franjaMap[f] || { citas: 0, ingresos: 0 }
    return { franja: f, citas: d.citas, ingresos: d.ingresos, pct: conHora ? d.citas / conHora : 0 }
  })

  // ---- heatmap dia x hora -----------------------------------------------
  const HORAS = []
  for (let h = 7; h <= 21; h++) HORAS.push(h)
  const heat = HORAS.map((h) => ({ hora: h, dias: Array(7).fill(0) }))
  let heatMax = 0
  for (const c of citas) {
    const d = diaSemana(c.fechaCita)
    const h = horaInt(c.hora)
    if (d == null || h == null) continue
    const fila = heat.find((r) => r.hora === h)
    if (fila) { fila.dias[d]++; if (fila.dias[d] > heatMax) heatMax = fila.dias[d] }
  }

  // ---- forma de pago -----------------------------------------------------
  const fpMap = {}
  for (const c of citas) {
    const f = c.formaPago || 'Otro'
    if (!fpMap[f]) fpMap[f] = { citas: 0, ingresos: 0 }
    fpMap[f].citas++
    fpMap[f].ingresos += c.tarifa || 0
  }
  const formaPago = Object.entries(fpMap).map(([k, v]) => ({
    forma: k, citas: v.citas, ingresos: v.ingresos, pct: n ? v.citas / n : 0,
  })).sort((a, b) => b.citas - a.citas)

  // ---- cobranza ----------------------------------------------------------
  const noPagadas = citas.filter((c) => c.pagado !== 'Sí').length
  const ausencias = citas.filter((c) => c.ausencia === 'Sí').length

  return {
    kpis: {
      totalCitas: n, ingresos, recibido, pacientesUnicos, ticket,
      citasPorMes: mesesCalendario ? n / mesesCalendario : 0,
      noPagadas, ausencias,
      pctCobrado: n ? (n - noPagadas) / n : 1,
    },
    anios, porAnio, serieMensual, porMes,
    genero, edad, pacientes, frecuencia, retencion, topPacientes,
    seguimiento, segMeta, nuevosPorMes,
    porDia, porFranja, heat, heatMax, HORAS, formaPago,
  }
}
