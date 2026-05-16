// Utilidades de formato (es-PE)

export const soles = (n, dec = 0) =>
  'S/ ' + (Number(n) || 0).toLocaleString('es-PE', {
    minimumFractionDigits: dec, maximumFractionDigits: dec,
  })

export const miles = (n) => (Number(n) || 0).toLocaleString('es-PE')

export const pct = (n, dec = 1) =>
  (Number(n) || 0).toLocaleString('es-PE', {
    minimumFractionDigits: dec, maximumFractionDigits: dec,
  }) + '%'

export const dec1 = (n) =>
  (Number(n) || 0).toLocaleString('es-PE', { maximumFractionDigits: 1 })

export const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
export const MESES_C = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
  'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
export const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
export const DIAS_C = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

// fecha 'YYYY-MM-DD' -> indice de dia 0=Lunes ... 6=Domingo
export const diaSemana = (iso) => {
  if (!iso) return null
  const [y, m, d] = iso.split('-').map(Number)
  const js = new Date(y, m - 1, d).getDay() // 0=Dom
  return (js + 6) % 7
}

export const fechaCorta = (iso) => {
  if (!iso) return '—'
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

export const fechaLarga = (iso) => {
  if (!iso) return '—'
  const [y, m, d] = iso.split('-').map(Number)
  return `${d} ${MESES_C[m - 1]} ${y}`
}
