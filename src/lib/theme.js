// Colores para gráficos (alineados con la paleta CSS).
export const C = {
  teal: '#2f8f83',
  tealDark: '#1d6359',
  tealLight: '#82c4b8',
  lav: '#7c6ab8',
  lavDark: '#66549f',
  lavLight: '#b4a6dc',
  gold: '#e0a458',
  coral: '#e08572',
  sky: '#6ba8c9',
  rose: '#d98ca6',
  ink: '#243734',
  muted: '#8a9b97',
  grid: '#e7ecea',
}

// secuencia para series múltiples
export const SERIE = [C.teal, C.lav, C.gold, C.sky, C.coral, C.rose]

// color por año (consistente en todos los dashboards)
export const colorAnio = (anio) => {
  const m = { 2023: C.tealLight, 2024: C.teal, 2025: C.lav, 2026: C.gold }
  return m[anio] || SERIE[anio % SERIE.length]
}

export const ejeChart = {
  fontSize: 12,
  fill: '#8a9b97',
}
