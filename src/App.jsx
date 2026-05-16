import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import { useStore } from './store.jsx'
import Resumen from './pages/Resumen.jsx'
import Finanzas from './pages/Finanzas.jsx'
import Pacientes from './pages/Pacientes.jsx'
import Clinica from './pages/Clinica.jsx'
import FlujoCaja from './pages/FlujoCaja.jsx'
import PlanMes from './pages/PlanMes.jsx'
import Registro from './pages/Registro.jsx'
import ActualizarRegistro from './pages/ActualizarRegistro.jsx'
import Login from './pages/Login.jsx'
import { Icon } from './icons.jsx'

export default function App() {
  const { estado, error, recargar } = useStore()

  if (estado === 'login') return <Login />

  if (estado === 'cargando') {
    return (
      <div className="loader">
        <div className="spin" />
        <div>Cargando datos del consultorio…</div>
      </div>
    )
  }

  if (estado === 'error') {
    return (
      <div className="loader">
        <Icon.alert style={{ width: 40, height: 40, color: 'var(--danger)' }} />
        <div style={{ textAlign: 'center', maxWidth: 440 }}>
          <strong>No se pudo conectar con el servidor.</strong>
          <p style={{ margin: '8px 0 16px', color: 'var(--ink-muted)' }}>{error}</p>
          <p style={{ color: 'var(--ink-muted)', fontSize: '.85rem' }}>
            Revisa tu conexión a internet y que la URL del servicio
            (Google Apps Script) esté bien configurada.
          </p>
        </div>
        <button className="btn btn-primary" onClick={recargar}>
          <Icon.refresh /> Reintentar
        </button>
      </div>
    )
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Resumen />} />
        <Route path="finanzas" element={<Finanzas />} />
        <Route path="pacientes" element={<Pacientes />} />
        <Route path="clinica" element={<Clinica />} />
        <Route path="flujo" element={<FlujoCaja />} />
        <Route path="plan" element={<PlanMes />} />
        <Route path="registro" element={<Registro />} />
        <Route path="actualizar" element={<ActualizarRegistro />} />
      </Route>
    </Routes>
  )
}
