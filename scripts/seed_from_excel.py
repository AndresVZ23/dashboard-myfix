# -*- coding: utf-8 -*-
"""Genera los archivos JSON limpios usados por la app a partir de los Excel."""
import openpyxl, json, os, datetime

def d_iso(v):
    if isinstance(v, (datetime.datetime, datetime.date)):
        return v.strftime('%Y-%m-%d')
    return v

def t_hhmm(v):
    if isinstance(v, datetime.time):
        return v.strftime('%H:%M')
    if isinstance(v, str) and len(v) >= 5:
        return v[:5]
    return None

os.makedirs('server', exist_ok=True)
os.makedirs('src/data', exist_ok=True)

# ---------- CITAS (datastore mutable) ----------
wb = openpyxl.load_workbook('database/BD_ROCIO.xlsx', data_only=True, read_only=True)
ws = wb['Citas']
citas = []
cid = 0
for i, row in enumerate(ws.iter_rows(values_only=True)):
    if i < 2:  # fila 1 titulo, fila 2 encabezados
        continue
    if row[0] is None:
        continue
    cid += 1
    citas.append({
        'id': cid,
        'anio': row[0],
        'mes': row[1],
        'mesNum': row[2],
        'fechaCita': d_iso(row[4]),
        'hora': t_hhmm(row[5]),
        'idPaciente': row[7],
        'paciente': (row[8] or '').strip(),
        'genero': row[9],
        'fNacimiento': d_iso(row[10]),
        'documento': str(row[11]) if row[11] is not None else None,
        'edadAnios': row[12],
        'edadMeses': row[13],
        'ausencia': row[14] or 'No',
        'formaPago': row[15],
        'pagado': row[16],
        'tarifa': row[17] or 0,
        'valorNeto': round(row[18], 2) if row[18] else 0,
        'impuesto': round(row[19], 2) if row[19] else 0,
        'ingresoRecibido': row[20] or 0,
    })
wb.close()

json.dump({'citas': citas, 'meta': {'seedAt': datetime.date.today().isoformat(),
          'nextId': cid + 1}},
          open('server/db.json', 'w', encoding='utf-8'),
          ensure_ascii=False, indent=1)
print('server/db.json ->', len(citas), 'citas')

# ---------- GENEROS (lookup nombre -> genero) ----------
wb = openpyxl.load_workbook('database/BD_ROCIO.xlsx', data_only=True, read_only=True)
ws = wb['Generos']
generos = {}
for i, row in enumerate(ws.iter_rows(values_only=True)):
    if i < 2:
        continue
    if row[0] and row[1]:
        generos[str(row[0]).strip().lower()] = row[1]
wb.close()
json.dump(generos, open('src/data/generos.json', 'w', encoding='utf-8'),
          ensure_ascii=False, indent=1)
print('src/data/generos.json ->', len(generos), 'nombres')

# ---------- PRESUPUESTO / FLUJO DE CAJA (estatico) ----------
wb = openpyxl.load_workbook('database/PRESUPUESTO_ROCIO_2026_2.xlsx', data_only=True, read_only=True)

# Flujo
fl = wb['Flujo']
fl_rows = [[d_iso(c) if isinstance(c, (datetime.datetime, datetime.date)) else c
            for c in r] for r in fl.iter_rows(values_only=True)]
meses_flujo = [c for c in fl_rows[3][1:] if c]
def flujo_line(label):
    for r in fl_rows:
        if r[0] == label:
            return [round(x, 2) if isinstance(x, float) else x for x in r[1:1+len(meses_flujo)]]
    return []
flujo = {
    'meses': meses_flujo,
    'consultorio': flujo_line('Consultorio'),
    'minsa': flujo_line('MINSA (sueldo)'),
    'unmsm': flujo_line('UNMSM (sueldo)'),
    'totalIngresos': flujo_line('TOTAL INGRESOS'),
    'comun': flujo_line('Común (servicios, comida, hogar)'),
    'lujo': flujo_line('Lujo (tarjetas, ropa, ocio)'),
    'excepcional': flujo_line('Excepcional (eventos únicos)'),
    'ahorro': flujo_line('Ahorro (metas)'),
    'sunat': flujo_line('SUNAT (fraccionamiento)'),
    'banbif': flujo_line('BANBIF (cuota préstamo)'),
    'ir': flujo_line('IR Pago a cuenta (1% consultorio)'),
    'totalEgresos': flujo_line('TOTAL EGRESOS'),
    'flujoNeto': flujo_line('FLUJO NETO MENSUAL'),
    'flujoAcumulado': flujo_line('FLUJO ACUMULADO'),
}

# Presupuesto categorias + detalle
pr = wb['Presupuesto']
pr_rows = [[d_iso(c) if isinstance(c, (datetime.datetime, datetime.date)) else c
            for c in r] for r in pr.iter_rows(values_only=True)]
categorias = []
for r in pr_rows[8:14]:
    if r[0] and r[0] != 'TOTAL':
        categorias.append({'categoria': r[0], 'diciembre': r[1], 'enero': r[2],
                            'promedio': r[3], 'pct': round((r[4] or 0), 4)})
detalle = []
for r in pr_rows[16:]:
    if r[0] and r[1]:
        detalle.append({'categoria': r[0], 'concepto': r[1],
                         'diciembre': r[2] or 0, 'enero': r[3] or 0,
                         'promedio': r[4] or 0})

# Deuda BANBIF
de = wb['Deuda']
de_rows = [[d_iso(c) if isinstance(c, (datetime.datetime, datetime.date)) else c
            for c in r] for r in de.iter_rows(values_only=True)]
deuda_param = {
    'monto': de_rows[3][3], 'plazo': de_rows[4][3], 'tcea': de_rows[5][3],
    'tem': de_rows[6][3], 'cuota': round(de_rows[7][3], 2),
    'totalPagar': round(de_rows[8][3], 2), 'totalIntereses': round(de_rows[9][3], 2),
}
cronograma = []
for r in de_rows[14:]:
    if isinstance(r[0], int):
        cronograma.append({
            'n': r[0], 'fecha': r[1],
            'saldoInicial': round(r[2], 2), 'cuota': round(r[3], 2),
            'interes': round(r[4], 2), 'amortizacion': round(r[5], 2),
            'saldoFinal': round(r[6], 2),
        })

# Inputs
inp = wb['Inputs']
inp_rows = [[d_iso(c) if isinstance(c, (datetime.datetime, datetime.date)) else c
             for c in r] for r in inp.iter_rows(values_only=True)]
wb.close()

json.dump({
    'flujo': flujo,
    'categorias': categorias,
    'detalle': detalle,
    'deuda': {'param': deuda_param, 'cronograma': cronograma},
}, open('src/data/presupuesto.json', 'w', encoding='utf-8'),
   ensure_ascii=False, indent=1)
print('src/data/presupuesto.json -> ok  (cronograma', len(cronograma), 'cuotas)')
print('LISTO')
