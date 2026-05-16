# -*- coding: utf-8 -*-
"""Genera el archivo .xlsx que el usuario sube a Google Drive para convertirlo
en la base de datos de Google Sheets. Una sola subida -> 6 pestañas listas.

Pestañas:  Citas · Flujo · Categorias · Gastos · Deuda · DeudaParam
"""
import json, os
import openpyxl

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
db = json.load(open(os.path.join(BASE, 'server', 'db.json'), encoding='utf-8'))
pre = json.load(open(os.path.join(BASE, 'src', 'data', 'presupuesto.json'), encoding='utf-8'))

wb = openpyxl.Workbook()

# ---- Citas -----------------------------------------------------------------
COLS = ['id', 'anio', 'mes', 'mesNum', 'fechaCita', 'hora', 'idPaciente',
        'paciente', 'genero', 'fNacimiento', 'documento', 'edadAnios',
        'edadMeses', 'ausencia', 'formaPago', 'pagado', 'tarifa', 'valorNeto',
        'impuesto', 'ingresoRecibido']
ws = wb.active
ws.title = 'Citas'
ws.append(COLS)
for c in db['citas']:
    fila = []
    for k in COLS:
        v = c.get(k)
        # fechas y documento como texto para evitar conversiones de Sheets
        if k in ('fechaCita', 'fNacimiento', 'hora', 'documento') and v is not None:
            v = str(v)
        fila.append(v)
    ws.append(fila)

# ---- Flujo (concepto x meses) ---------------------------------------------
FLUJO_FILAS = [
    ('consultorio', 'Consultorio'),
    ('minsa', 'MINSA (sueldo)'),
    ('unmsm', 'UNMSM (sueldo)'),
    ('totalIngresos', 'TOTAL INGRESOS'),
    ('comun', 'Comun (servicios, comida, hogar)'),
    ('lujo', 'Lujo (tarjetas, ropa, ocio)'),
    ('excepcional', 'Excepcional (eventos unicos)'),
    ('ahorro', 'Ahorro (metas)'),
    ('sunat', 'SUNAT (fraccionamiento)'),
    ('banbif', 'BANBIF (cuota prestamo)'),
    ('ir', 'IR (pago a cuenta)'),
    ('totalEgresos', 'TOTAL EGRESOS'),
    ('flujoNeto', 'FLUJO NETO'),
    ('flujoAcumulado', 'FLUJO ACUMULADO'),
]
fl = pre['flujo']
wf = wb.create_sheet('Flujo')
wf.append(['clave', 'Concepto'] + [str(m) for m in fl['meses']])
for clave, etiqueta in FLUJO_FILAS:
    wf.append([clave, etiqueta] + list(fl[clave]))

# ---- Categorias ------------------------------------------------------------
wc = wb.create_sheet('Categorias')
wc.append(['categoria', 'diciembre', 'enero', 'promedio', 'pct'])
for c in pre['categorias']:
    wc.append([c['categoria'], c['diciembre'], c['enero'], c['promedio'], c['pct']])

# ---- Gastos (detalle) ------------------------------------------------------
wg = wb.create_sheet('Gastos')
wg.append(['categoria', 'concepto', 'diciembre', 'enero', 'promedio'])
for g in pre['detalle']:
    wg.append([g['categoria'], g['concepto'], g['diciembre'], g['enero'], g['promedio']])

# ---- Deuda (cronograma) ----------------------------------------------------
wd = wb.create_sheet('Deuda')
wd.append(['n', 'fecha', 'saldoInicial', 'cuota', 'interes', 'amortizacion', 'saldoFinal'])
for c in pre['deuda']['cronograma']:
    wd.append([c['n'], str(c['fecha']), c['saldoInicial'], c['cuota'],
               c['interes'], c['amortizacion'], c['saldoFinal']])

# ---- DeudaParam ------------------------------------------------------------
wp = wb.create_sheet('DeudaParam')
wp.append(['parametro', 'valor'])
for k, v in pre['deuda']['param'].items():
    wp.append([k, v])

os.makedirs(os.path.join(BASE, 'google-sheets-import'), exist_ok=True)
salida = os.path.join(BASE, 'google-sheets-import', 'Consultorio_BD.xlsx')
wb.save(salida)
print('Generado:', salida)
print('Pestañas:', [s.title for s in wb.worksheets])
print('Citas:', len(db['citas']), 'filas  |  Deuda:', len(pre['deuda']['cronograma']), 'cuotas')
