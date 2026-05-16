// Estructura general: barra lateral + barra superior + contenido.
import { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Icon } from '../icons.jsx'
import { useStore } from '../store.jsx'

export const NAV = [
  { to: '/', icon: 'grid', label: 'Resumen', titulo: 'Resumen general',
    sub: 'Visión completa del consultorio' },
  { to: '/finanzas', icon: 'wallet', label: 'Finanzas', titulo: 'Análisis financiero',
    sub: 'Ingresos, tarifas y cobranza' },
  { to: '/pacientes', icon: 'users', label: 'Pacientes', titulo: 'Pacientes y fidelización',
    sub: 'Frecuencia, retención y seguimiento' },
  { to: '/clinica', icon: 'pulse', label: 'Operación clínica', titulo: 'Operación clínica',
    sub: 'Estacionalidad, días y horarios' },
  { to: '/flujo', icon: 'cash', label: 'Flujo de caja', titulo: 'Flujo de caja 2026',
    sub: 'Proyección, presupuesto y deuda' },
  { to: '/plan', icon: 'layers', label: 'Plan del mes', titulo: 'Plan financiero del mes',
    sub: 'A dónde va tu dinero, mes a mes' },
]
export const GESTION = [
  { to: '/registro', icon: 'plus', label: 'Registrar cita',
    titulo: 'Registrar nueva cita', sub: 'Agrega una cita y actualiza los tableros' },
  { to: '/actualizar', icon: 'edit', label: 'Actualizar registro',
    titulo: 'Actualizar registro', sub: 'Edita o corrige los datos de una cita existente' },
]

export default function Layout() {
  const [open, setOpen] = useState(false)
  const loc = useLocation()
  const nav = useNavigate()
  const { citas, toast, salir } = useStore()

  const activa = [...NAV, ...GESTION].find((n) =>
    n.to === '/' ? loc.pathname === '/' : loc.pathname.startsWith(n.to)) || NAV[0]

  return (
    <div className={`app ${open ? 'nav-open' : ''}`}>
      <div className="scrim" onClick={() => setOpen(false)} />

      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <svg viewBox="0 0 64 64">
              <path d="M32 14c-7 0-12 5-12 12 0 5 3 8 3 13v3h6v-3c0-4-3-6-3-11 0-4 3-7 6-7s6 3 6 7c0 5-3 7-3 11v3h6v-3c0-5 3-8 3-13 0-7-5-12-12-12z" fill="#1d6359" />
              <circle cx="32" cy="46" r="3.4" fill="#1d6359" />
            </svg>
          </div>
          <div>
            <div className="brand-name">Dra. Rocío Ramírez</div>
            <div className="brand-sub">Centro Psicológico</div>
          </div>
        </div>

        <nav className="nav">
          <div className="nav-label">Tableros</div>
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === '/'}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              onClick={() => setOpen(false)}>
              <Ico name={n.icon} />
              <span>{n.label}</span>
            </NavLink>
          ))}
          <div className="nav-label">Gestión</div>
          {GESTION.map((n) => (
            <NavLink key={n.to} to={n.to}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              onClick={() => setOpen(false)}>
              <Ico name={n.icon} />
              <span>{n.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-foot">
          <button className="logout-btn" onClick={salir}>
            <Icon.logout /> Cerrar sesión
          </button>
          <div className="sidebar-foot-meta">
            {citas.length.toLocaleString('es-PE')} citas · Lima, Perú
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <button className="burger" onClick={() => setOpen(true)} aria-label="Menú">
            <Icon.menu />
          </button>
          <div>
            <h1>{activa.titulo}</h1>
            <div className="sub">{activa.sub}</div>
          </div>
          <div className="topbar-spacer" />
          <div className="topbar-actions">
            {!['/registro', '/actualizar'].includes(activa.to) && (
              <button className="btn btn-primary" onClick={() => nav('/registro')}>
                <Icon.plus /><span>Nueva cita</span>
              </button>
            )}
          </div>
        </header>

        <Outlet />
      </main>

      {toast && (
        <div className={`toast ${toast.tipo === 'ok' ? 'ok' : 'bad'}`}>
          {toast.tipo === 'ok' ? <Icon.check /> : <Icon.alert />}
          <span>{toast.mensaje}</span>
        </div>
      )}
    </div>
  )
}

function Ico({ name }) {
  const C = Icon[name] || Icon.spark
  return <span className="nav-ic"><C /></span>
}
