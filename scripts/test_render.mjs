// Render de prueba (SSR) de cada pagina con los datos reales.
// Detecta errores de ejecucion que el build no captura.
import { createServer } from 'vite'
import { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import fs from 'fs'

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
let ok = true
try {
  const { analizar } = await vite.ssrLoadModule('/src/lib/analytics.js')
  const { Ctx } = await vite.ssrLoadModule('/src/store.jsx')

  const db = JSON.parse(fs.readFileSync(new URL('../server/db.json', import.meta.url)))
  const presupuesto = JSON.parse(
    fs.readFileSync(new URL('../src/data/presupuesto.json', import.meta.url)))
  const analytics = analizar(db.citas)
  const value = {
    citas: db.citas, presupuesto, analytics, estado: 'listo', error: null,
    recargar() {}, ingresar: async () => {}, salir() {},
    registrarCita: async () => ({}), actualizarCita: async () => ({}),
    eliminarCita: async () => {}, toast: null, lanzarToast() {},
  }

  for (const p of ['Resumen', 'Finanzas', 'Pacientes', 'Clinica', 'FlujoCaja',
    'PlanMes', 'Registro', 'ActualizarRegistro', 'Login']) {
    const mod = await vite.ssrLoadModule(`/src/pages/${p}.jsx`)
    try {
      const html = renderToString(h(Ctx.Provider, { value }, h(mod.default)))
      console.log(`  OK  ${p.padEnd(10)} -> ${html.length} chars`)
    } catch (e) {
      ok = false
      console.log(`  XX  ${p.padEnd(10)} -> ${e.message}`)
    }
  }
} catch (e) {
  ok = false
  console.error('Fallo general:', e)
}
await vite.close()
console.log(ok ? '\n==> TODAS LAS PAGINAS RENDERIZAN' : '\n==> HAY ERRORES DE RENDER')
process.exit(ok ? 0 : 1)
