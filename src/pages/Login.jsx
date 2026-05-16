import { useState } from 'react'
import { useStore } from '../store.jsx'
import { Icon } from '../icons.jsx'

export default function Login() {
  const { ingresar } = useStore()
  const [clave, setClave] = useState('')
  const [ver, setVer] = useState(false)
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  async function entrar(e) {
    e.preventDefault()
    if (!clave.trim()) { setError('Ingresa la contraseña.'); return }
    setCargando(true)
    setError('')
    try {
      await ingresar(clave.trim())
    } catch (err) {
      setError(err.codigo === 'auth'
        ? 'Contraseña incorrecta. Inténtalo de nuevo.'
        : (err.message || 'No se pudo ingresar.'))
      setCargando(false)
    }
  }

  return (
    <div className="login-wrap">
      <form className="login-card" onSubmit={entrar}>
        <div className="login-mark">
          <svg viewBox="0 0 64 64">
            <path d="M32 14c-7 0-12 5-12 12 0 5 3 8 3 13v3h6v-3c0-4-3-6-3-11 0-4 3-7 6-7s6 3 6 7c0 5-3 7-3 11v3h6v-3c0-5 3-8 3-13 0-7-5-12-12-12z" fill="#fff" />
            <circle cx="32" cy="46" r="3.4" fill="#fff" />
          </svg>
        </div>
        <h1>Panel Clínico</h1>
        <div className="sub">Consultorio Psicológico<br />Dra. Rocío Ramírez Flores</div>

        <div className="login-field">
          <label>Contraseña de acceso</label>
          <div className="login-input">
            <input
              type={ver ? 'text' : 'password'}
              className={`input ${error ? 'err' : ''}`}
              placeholder="Ingresa tu contraseña"
              value={clave} autoFocus
              onChange={(e) => { setClave(e.target.value); setError('') }}
            />
            <button type="button" className="login-ver" onClick={() => setVer((v) => !v)}
              tabIndex={-1} aria-label="Mostrar u ocultar contraseña">
              {ver ? <Icon.x /> : <Icon.search />}
            </button>
          </div>
          {error && (
            <div className="login-error"><Icon.alert /> {error}</div>
          )}
        </div>

        <button className="btn btn-primary login-btn" disabled={cargando}>
          {cargando ? 'Verificando…' : 'Ingresar'}
        </button>

        <div className="login-foot">
          Acceso restringido al personal autorizado del consultorio.
        </div>
      </form>
    </div>
  )
}
