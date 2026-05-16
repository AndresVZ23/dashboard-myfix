// Verificacion: el motor de analitica debe reproducir los totales del Excel.
import fs from 'fs'
import { analizar } from '../src/lib/analytics.js'

const db = JSON.parse(fs.readFileSync(new URL('../server/db.json', import.meta.url)))
const a = analizar(db.citas)
const k = a.kpis

const esperado = { totalCitas: 1309, ingresos: 300990, pacientesUnicos: 243 }
let ok = true
const check = (nombre, real, esp) => {
  const pasa = real === esp
  if (!pasa) ok = false
  console.log(`  ${pasa ? 'OK ' : 'XX '} ${nombre}: ${real} (esperado ${esp})`)
}
console.log('KPIs globales:')
check('total citas', k.totalCitas, esperado.totalCitas)
check('ingresos', k.ingresos, esperado.ingresos)
check('pacientes unicos', k.pacientesUnicos, esperado.pacientesUnicos)
console.log('  -- ticket promedio:', k.ticket.toFixed(2), '(Excel 229.94)')
console.log('  -- retencion:', (a.retencion.tasaRetencion * 100).toFixed(1) + '%', '(Excel 75.7%)')
console.log('  -- VIP:', a.retencion.vip, '(Excel 10)')

console.log('\nAgregaciones generadas:')
for (const key of ['porAnio', 'serieMensual', 'porMes', 'genero', 'edad',
  'frecuencia', 'topPacientes', 'seguimiento', 'porDia', 'porFranja', 'heat'])
  console.log(`  ${key}: ${a[key].length} filas`)

console.log('\nHeatmap max:', a.heatMax, '| sabado citas:', a.porDia[5].citas, '(Excel 680)')
console.log(ok ? '\n==> TODOS LOS TOTALES COINCIDEN' : '\n==> HAY DIFERENCIAS')
process.exit(ok ? 0 : 1)
