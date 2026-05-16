// Estado global: sesión + citas + presupuesto + analítica derivada.
// Los datos vienen de Google Sheets (vía Apps Script) o del servidor local.
import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react'
import { api, setClave } from './lib/api.js'
import { analizar } from './lib/analytics.js'

export const Ctx = createContext(null)
const SS_KEY = 'consultorio_clave'

export function StoreProvider({ children }) {
  const [citas, setCitas] = useState([])
  const [presupuesto, setPresupuesto] = useState(null)
  const [estado, setEstado] = useState('login') // login | cargando | listo | error
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)

  // descarga citas + presupuesto con la clave ya fijada
  const cargarDatos = useCallback(async () => {
    setEstado('cargando')
    setError(null)
    try {
      const data = await api.getDatos()
      setCitas(data.citas || [])
      setPresupuesto(data.presupuesto || null)
      setEstado('listo')
    } catch (e) {
      if (e.codigo === 'auth') {
        sessionStorage.removeItem(SS_KEY)
        setClave('')
        setEstado('login')
      } else {
        setError(e.message)
        setEstado('error')
      }
    }
  }, [])

  // al abrir la app: si hay una sesión guardada, entra directo
  useEffect(() => {
    const guardada = sessionStorage.getItem(SS_KEY)
    if (guardada) { setClave(guardada); cargarDatos() }
    else setEstado('login')
  }, [cargarDatos])

  // login: valida la clave pidiendo los datos
  const ingresar = useCallback(async (password) => {
    setClave(password)
    setEstado('cargando')
    try {
      const data = await api.getDatos()
      sessionStorage.setItem(SS_KEY, password)
      setCitas(data.citas || [])
      setPresupuesto(data.presupuesto || null)
      setEstado('listo')
    } catch (e) {
      setClave('')
      setEstado('login')
      throw e
    }
  }, [])

  const salir = useCallback(() => {
    sessionStorage.removeItem(SS_KEY)
    setClave('')
    setCitas([])
    setPresupuesto(null)
    setEstado('login')
  }, [])

  const lanzarToast = useCallback((mensaje, tipo = 'ok') => {
    setToast({ mensaje, tipo, id: Date.now() })
    setTimeout(() => setToast(null), 3800)
  }, [])

  const registrarCita = useCallback(async (form) => {
    const { cita } = await api.addCita(form)
    setCitas((prev) => [...prev, cita])
    return cita
  }, [])

  const actualizarCita = useCallback(async (id, form) => {
    const { cita } = await api.updateCita(id, form)
    setCitas((prev) => prev.map((c) => (c.id === id ? cita : c)))
    return cita
  }, [])

  const eliminarCita = useCallback(async (id) => {
    await api.deleteCita(id)
    setCitas((prev) => prev.filter((c) => c.id !== id))
  }, [])

  // recálculo memoizado: corre solo cuando cambian las citas
  const analytics = useMemo(() => analizar(citas), [citas])

  const value = {
    citas, presupuesto, analytics, estado, error,
    ingresar, salir, recargar: cargarDatos,
    registrarCita, actualizarCita, eliminarCita,
    toast, lanzarToast,
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useStore fuera del StoreProvider')
  return v
}
