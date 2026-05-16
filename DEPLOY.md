# Guía de despliegue · Panel del Consultorio

Esta guía te lleva paso a paso para poner la aplicación en internet, con la
base de datos en **Google Sheets** y protegida con **contraseña**.

## Cómo queda la arquitectura

```
   Navegador  ──►  Página web (React, estática)   ── Vercel / Netlify
                         │
                         ▼
   Google Apps Script (backend)   ── dentro de la hoja de cálculo
                         │
                         ▼
   Google Sheets (base de datos)  ── citas + presupuesto
```

- **Tú haces** los pasos en Google y en el hosting (necesitan tu cuenta).
- La contraseña real vive en el Apps Script; la web solo la pide y la envía.

---

## Parte 1 · Crear la base de datos en Google Sheets

1. Entra a **https://sheets.google.com** y crea una hoja en blanco.
2. Menú **Archivo → Importar → pestaña “Subir”**.
3. Sube el archivo **`google-sheets-import/Consultorio_BD.xlsx`** (está en este proyecto).
4. En las opciones de importación elige **“Reemplazar la hoja de cálculo”** → **Importar datos**.
5. Tu hoja ahora tiene **6 pestañas**: `Citas`, `Flujo`, `Categorias`, `Gastos`, `Deuda`, `DeudaParam`.
6. Renómbrala (arriba a la izquierda) como **Consultorio BD**. Puedes moverla a la carpeta de Drive que prefieras.

> La pestaña `Citas` es la que crece al registrar citas. Las otras 5 son el presupuesto.

---

## Parte 2 · Instalar el backend (Google Apps Script)

1. En esa misma hoja: menú **Extensiones → Apps Script**.
2. Borra el contenido del archivo que aparece y **pega todo** el contenido de
   **`apps-script/Codigo.gs`** (de este proyecto).
3. En la línea `var CLAVE_ACCESO = '...'`, **cambia la contraseña** por una secreta.
   Esa será la clave para entrar a la aplicación.
4. Guarda con **Ctrl+S**.
5. Arriba, elige la función **`probar`** y pulsa **Ejecutar** (▶).
   - Google pedirá autorización → **Revisar permisos → elige tu cuenta → Permitir**.
   - Abre **Registro de ejecución**: debe decir `Citas leidas: 1309`.
6. Pulsa **Implementar → Nueva implementación**.
   - Tipo (ícono ⚙): **Aplicación web**.
   - **Ejecutar como:** Yo.
   - **Quién tiene acceso:** Cualquier persona.
   - **Implementar** → autoriza si lo pide.
7. Copia la **URL del Web App** (termina en **`/exec`**). La necesitas en la Parte 3.

> 🔒 Aunque el acceso sea “cualquier persona”, el backend rechaza toda petición
> sin la contraseña correcta. La contraseña es la protección real de los datos.

---

## Parte 3 · Desplegar la página web

Primero genera el build apuntando a tu backend:

```bash
# 1. crea el archivo .env con la URL del paso 2.7
#    (en Windows PowerShell:  "VITE_API_URL=...tu-url.../exec" | Out-File .env -Encoding utf8)
echo "VITE_API_URL=https://script.google.com/macros/s/XXXX/exec" > .env

# 2. instala y construye
npm install
npm run build      # genera la carpeta dist/
```

Luego publica la carpeta `dist/`. Elige **una** opción:

### Opción A — Netlify Drop (la más rápida, sin Git)
1. Entra a **https://app.netlify.com/drop**.
2. Arrastra la carpeta **`dist`** completa.
3. Listo: te da una URL pública.

### Opción B — Vercel o Netlify conectado a GitHub
1. Sube este proyecto a un repositorio de GitHub.
2. En Vercel/Netlify: **New Project → importa el repo**.
3. Configura la variable de entorno **`VITE_API_URL`** con tu URL `/exec`.
4. Build command: `npm run build` · Output: `dist`.
5. Deploy.

> El archivo `.gitignore` ya excluye los datos sensibles (citas de pacientes y
> presupuesto). Al subir el proyecto a GitHub **no se publican** nombres ni DNI:
> la app desplegada toma todo desde Google Sheets.

---

## Parte 4 · Entrar a la aplicación

Abre la URL pública → aparece la **pantalla de contraseña** → ingresa la clave
que pusiste en `CLAVE_ACCESO` (Parte 2.3). ¡Listo!

---

## Mantenimiento

| Quiero… | Cómo |
|---|---|
| Ver o corregir datos a mano | Abre la hoja de cálculo en Google Sheets |
| Cambiar la contraseña | Edita `CLAVE_ACCESO` en Apps Script y vuelve a implementar* |
| Aplicar un cambio del backend | Apps Script → **Implementar → Administrar implementaciones → ✏️ → Versión: Nueva** |
| Registrar / editar citas | Desde la propia aplicación web |

\* *Tras editar el Apps Script siempre debes crear una **nueva versión** de la
implementación; si no, la URL `/exec` sigue sirviendo el código anterior.*

---

## Desarrollo local (opcional, sin Google)

Para trabajar sin tocar Google Sheets, deja el `.env` **sin** `VITE_API_URL`:

```bash
npm install
npm start          # API local (:3001) + web (:5173)
```

Contraseña de desarrollo: **`consultorio-2026`** (definida en `server/server.js`).
