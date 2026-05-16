# Centro Psicológico Dra. Rocío Ramírez · Panel Clínico

Aplicación web con **dashboards interactivos** y módulos para **registrar y
actualizar citas**. Construida con **React + Vite**. Acceso protegido con
**contraseña**.

- **Base de datos:** Google Sheets
- **Backend:** Google Apps Script (dentro de la hoja de cálculo)
- **Frontend:** React estático (Vercel / Netlify)

Los tableros se calculan en vivo a partir de las citas: al registrar o editar
una cita, todos los KPIs y gráficos se recalculan automáticamente.

## Puesta en internet

Sigue **[DEPLOY.md](DEPLOY.md)** — guía paso a paso para crear la hoja de
Google, instalar el backend (Apps Script) y publicar la web.

## Desarrollo local

Para trabajar sin Google (usa un servidor local de prueba):

```bash
npm install
npm start          # API local (:3001) + web (:5173)
```

Abre **http://localhost:5173** · contraseña de desarrollo: `consultorio-2026`

## Estructura

```
apps-script/Codigo.gs        backend para Google Apps Script (producción)
google-sheets-import/        Consultorio_BD.xlsx — se sube a Google Sheets
server/server.js             servidor local equivalente (solo desarrollo)
src/
  pages/                     Resumen, Finanzas, Pacientes, Clínica, Flujo,
                             Plan del mes, Registro, Actualizar, Login
  lib/analytics.js           motor de cálculo de KPIs y agregaciones
  lib/api.js                 cliente del API (Apps Script o servidor local)
  components/                layout, formulario de cita, gráficos, mapa de calor
  store.jsx                  estado global: sesión + datos + analítica
scripts/                     generadores de datos y pruebas
```

## Tableros

| Módulo | Contenido |
|---|---|
| **Resumen** | KPIs globales, evolución mensual, comparativa anual |
| **Finanzas** | Ingresos por mes/año, ticket promedio, cobranza |
| **Pacientes** | Segmentación, retención, edad, top 10, seguimiento |
| **Operación clínica** | Mapa de calor día×hora, días, franjas, captación |
| **Flujo de caja** | Proyección, presupuesto y préstamo BANBIF |
| **Plan del mes** | Gráfico de cascada: a dónde va el dinero cada mes |
| **Registrar / Actualizar cita** | Alta y edición de citas (se guardan en Sheets) |

## Regenerar datos desde los Excel

Si cambian los archivos en `/database`:

```bash
pip install openpyxl
python scripts/seed_from_excel.py     # regenera los JSON de desarrollo
python scripts/gen_google_sheet.py    # regenera Consultorio_BD.xlsx
```
