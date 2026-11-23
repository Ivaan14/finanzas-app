/**
 * Datos de prueba: 3 meses de vida financiera normal en España.
 * Todo lo que crea queda marcado con esDemo: true y se puede borrar
 * desde Ajustes.
 */
import { Prisma, PrismaClient, type Categoria, type Cuenta } from '@prisma/client';

import { asegurarReglasBase } from '../src/lib/datos/reglas';
import { normalizarComercio, normalizarTexto } from '../src/lib/texto';
import { anioMes, diaDelMesSeguro, enMadrid, rangoMes, ultimosMeses } from '../src/lib/fechas';

const prisma = new PrismaClient();

/** PRNG con semilla: el seed genera siempre lo mismo. */
function generador(semilla: number) {
  let estado = semilla;
  return () => {
    estado = (estado * 1664525 + 1013904223) % 4294967296;
    return estado / 4294967296;
  };
}

const azar = generador(20260101);

function entre(min: number, max: number, decimales = 2): string {
  const valor = min + azar() * (max - min);
  return valor.toFixed(decimales);
}

function elegir<T>(opciones: readonly T[]): T {
  return opciones[Math.floor(azar() * opciones.length)]!;
}

const SUPERMERCADOS = [
  'Mercadona',
  'Mercadona',
  'Mercadona',
  'Lidl',
  'Carrefour Express',
  'Dia Market',
  'Alcampo',
] as const;

const TRANSPORTE = [
  'Metro de Valencia',
  'EMT Valencia',
  'Renfe Cercanías',
  'Repsol',
  'Cepsa',
  'Cabify',
] as const;

const OCIO = [
  'Bar La Esquina',
  'Restaurante Casa Pepe',
  'Telepizza',
  'Burger King',
  'Cines Lys',
  'Bar Manolo',
] as const;

const VARIOS = [
  { concepto: 'Zara', categoria: 'Ropa', min: 19, max: 65 },
  { concepto: 'Decathlon', categoria: 'Ropa', min: 15, max: 55 },
  { concepto: 'Farmacia Blasco', categoria: 'Salud', min: 6, max: 24 },
  { concepto: 'Amazon', categoria: 'Ocio', min: 12, max: 48 },
  { concepto: 'Librería Soriano', categoria: 'Formación', min: 9, max: 30 },
] as const;

type DatosMovimiento = {
  fecha: Date;
  importe: string;
  concepto: string;
  categoria: string | null;
  cuenta: Cuenta;
  tipo?: 'GASTO' | 'INGRESO';
};

async function principal() {
  console.log('Sembrando datos de prueba…');

  // 1. Borra lo que hubiera de una siembra anterior
  await prisma.movimiento.deleteMany({ where: { esDemo: true } });
  await prisma.gastoRecurrente.deleteMany({ where: { esDemo: true } });
  await prisma.hucha.deleteMany({ where: { esDemo: true } });
  await prisma.objetivoAhorroMensual.deleteMany({ where: { esDemo: true } });
  await prisma.cuenta.deleteMany({ where: { esDemo: true } });

  // 2. Categorías y reglas por defecto
  await asegurarReglasBase();
  const categorias = await prisma.categoria.findMany();
  const porNombre = new Map<string, Categoria>(categorias.map((c) => [c.nombreNorm, c]));
  const categoria = (nombre: string) => porNombre.get(normalizarTexto(nombre)) ?? null;

  // 3. Cuentas
  const nomina = await prisma.cuenta.create({
    data: {
      nombre: 'Cuenta nómina',
      tipo: 'CORRIENTE',
      saldoInicial: '850.00',
      aliasTarjeta: 'Visa ••4321',
      color: '#0284c7',
      orden: 0,
      esDefectoPago: true,
      esDemo: true,
    },
  });

  const ahorro = await prisma.cuenta.create({
    data: {
      nombre: 'Ahorro online',
      tipo: 'AHORRO',
      saldoInicial: '1200.00',
      color: '#0d9488',
      orden: 1,
      esDemo: true,
    },
  });

  // 4. Huchas
  const hoy = new Date();
  const { anio, mes } = anioMes(hoy);

  const colchon = await prisma.hucha.create({
    data: {
      nombre: 'Colchón de emergencia',
      importeMeta: '3000.00',
      esPrincipal: true,
      color: '#0d9488',
      cuentaId: ahorro.id,
      esDemo: true,
    },
  });

  await prisma.hucha.create({
    data: {
      nombre: 'Portátil nuevo',
      importeMeta: '1100.00',
      fechaObjetivo: new Date(Date.UTC(anio, mes + 7, 15, 12)),
      color: '#7c3aed',
      cuentaId: ahorro.id,
      esDemo: true,
    },
  });

  // 5. Ajustes: redondeo activo hacia la hucha principal
  await prisma.ajustes.upsert({
    where: { id: 1 },
    create: {
      id: 1,
      redondeoActivo: true,
      cuentaDefectoPagoId: nomina.id,
      huchaPrincipalId: colchon.id,
    },
    update: {
      redondeoActivo: true,
      cuentaDefectoPagoId: nomina.id,
      huchaPrincipalId: colchon.id,
    },
  });

  // 6. Presupuestos
  const presupuestos: [string, string][] = [
    ['Supermercado', '330.00'],
    ['Transporte', '90.00'],
    ['Ocio', '160.00'],
    ['Suscripciones', '45.00'],
    ['Ropa', '70.00'],
    ['Salud', '40.00'],
  ];

  for (const [nombre, importe] of presupuestos) {
    const cat = categoria(nombre);
    if (!cat) continue;
    await prisma.presupuesto.upsert({
      where: { categoriaId: cat.id },
      create: { categoriaId: cat.id, importeMensual: importe },
      update: { importeMensual: importe },
    });
  }

  // 7. Objetivo de ahorro de los 3 meses
  for (const m of ultimosMeses(3, hoy)) {
    await prisma.objetivoAhorroMensual.upsert({
      where: { anio_mes: { anio: m.anio, mes: m.mes } },
      create: { anio: m.anio, mes: m.mes, importe: '250.00', esDemo: true },
      update: { importe: '250.00', esDemo: true },
    });
  }

  // 8. Gastos recurrentes
  const recurrentes: {
    nombre: string;
    importe: string;
    dia: number;
    categoria: string;
    tipo: 'GASTO' | 'INGRESO';
  }[] = [
    { nombre: 'Nómina', importe: '1450.00', dia: 1, categoria: 'Nómina', tipo: 'INGRESO' },
    { nombre: 'Alquiler', importe: '650.00', dia: 1, categoria: 'Vivienda', tipo: 'GASTO' },
    { nombre: 'Iberdrola luz', importe: '58.40', dia: 8, categoria: 'Suministros', tipo: 'GASTO' },
    { nombre: 'Movistar fibra', importe: '49.90', dia: 10, categoria: 'Suministros', tipo: 'GASTO' },
    { nombre: 'Netflix', importe: '12.99', dia: 7, categoria: 'Suscripciones', tipo: 'GASTO' },
    { nombre: 'Spotify', importe: '11.99', dia: 12, categoria: 'Suscripciones', tipo: 'GASTO' },
    { nombre: 'iCloud', importe: '2.99', dia: 3, categoria: 'Suscripciones', tipo: 'GASTO' },
    { nombre: 'Gimnasio', importe: '32.00', dia: 5, categoria: 'Salud', tipo: 'GASTO' },
  ];

  for (const recurrente of recurrentes) {
    await prisma.gastoRecurrente.create({
      data: {
        nombre: recurrente.nombre,
        importe: recurrente.importe,
        diaDelMes: recurrente.dia,
        tipo: recurrente.tipo,
        cuentaId: nomina.id,
        categoriaId: categoria(recurrente.categoria)?.id ?? null,
        esDemo: true,
      },
    });
  }

  // 9. Movimientos de los 3 últimos meses
  const pendientes: DatosMovimiento[] = [];
  const meses = ultimosMeses(3, hoy);

  for (const m of meses) {
    const { desde } = rangoMes(m.anio, m.mes);
    const esMesActual = m.anio === anio && m.mes === mes;
    const diaTope = esMesActual ? enMadrid(hoy).getDate() : enMadrid(rangoMes(m.anio, m.mes).hasta).getDate() + 31;

    const enFecha = (dia: number) => diaDelMesSeguro(dia, desde);
    const cabe = (dia: number) => !esMesActual || dia <= diaTope;

    // Recurrentes del mes
    for (const recurrente of recurrentes) {
      if (!cabe(recurrente.dia)) continue;
      pendientes.push({
        fecha: enFecha(recurrente.dia),
        importe: recurrente.importe,
        concepto: recurrente.nombre === 'Nómina' ? 'Nómina mensual' : recurrente.nombre,
        categoria: recurrente.categoria,
        cuenta: nomina,
        tipo: recurrente.tipo,
      });
    }

    // Compra del súper: 9 veces al mes
    for (let i = 0; i < 9; i++) {
      const dia = 2 + i * 3 + Math.floor(azar() * 2);
      if (!cabe(dia)) continue;
      pendientes.push({
        fecha: enFecha(dia),
        importe: entre(14, 72),
        concepto: elegir(SUPERMERCADOS),
        categoria: 'Supermercado',
        cuenta: nomina,
      });
    }

    // Transporte: 6 veces al mes
    for (let i = 0; i < 6; i++) {
      const dia = 3 + i * 4 + Math.floor(azar() * 3);
      if (!cabe(dia)) continue;
      const concepto = elegir(TRANSPORTE);
      const esGasolina = concepto === 'Repsol' || concepto === 'Cepsa';
      pendientes.push({
        fecha: enFecha(dia),
        importe: esGasolina ? entre(35, 62) : entre(1.5, 9),
        concepto,
        categoria: 'Transporte',
        cuenta: nomina,
      });
    }

    // Ocio: 7 veces al mes
    for (let i = 0; i < 7; i++) {
      const dia = 4 + i * 4 + Math.floor(azar() * 2);
      if (!cabe(dia)) continue;
      pendientes.push({
        fecha: enFecha(dia),
        importe: entre(6, 38),
        concepto: elegir(OCIO),
        categoria: 'Ocio',
        cuenta: nomina,
      });
    }

    // Café de media mañana: el gasto hormiga de manual
    for (let dia = 2; dia <= 28; dia += 2) {
      if (!cabe(dia)) continue;
      if (azar() > 0.75) continue;
      pendientes.push({
        fecha: enFecha(dia),
        importe: entre(1.4, 2.2),
        concepto: 'Cafetería Central',
        categoria: 'Ocio',
        cuenta: nomina,
      });
    }

    // Compras sueltas
    for (let i = 0; i < 3; i++) {
      const dia = 6 + i * 8 + Math.floor(azar() * 4);
      if (!cabe(dia)) continue;
      const compra = elegir(VARIOS);
      pendientes.push({
        fecha: enFecha(dia),
        importe: entre(compra.min, compra.max),
        concepto: compra.concepto,
        categoria: compra.categoria,
        cuenta: nomina,
      });
    }

    // Traspaso mensual a la hucha, justo después de cobrar
    if (cabe(2)) {
      await prisma.movimiento.create({
        data: {
          fecha: enFecha(2),
          importe: '250.00',
          tipo: 'TRANSFERENCIA',
          concepto: 'Aportación a Colchón de emergencia',
          origen: 'SEED',
          esDemo: true,
          cuentaId: nomina.id,
          cuentaDestinoId: ahorro.id,
          huchaId: colchon.id,
        },
      });
    }
  }

  // 10. Inserta los movimientos con su categoría por reglas
  for (const movimiento of pendientes) {
    const nombreCategoria = movimiento.categoria;
    const cat = nombreCategoria ? categoria(nombreCategoria) : null;

    await prisma.movimiento.create({
      data: {
        fecha: movimiento.fecha,
        importe: new Prisma.Decimal(movimiento.importe),
        tipo: movimiento.tipo ?? 'GASTO',
        concepto: movimiento.concepto,
        comercioNorm: normalizarComercio(movimiento.concepto) || null,
        origen: 'SEED',
        esDemo: true,
        cuentaId: movimiento.cuenta.id,
        categoriaId: cat?.id ?? null,
      },
    });
  }

  const total = await prisma.movimiento.count({ where: { esDemo: true } });
  console.log(`Listo: ${total} movimientos de prueba, 2 cuentas, 2 huchas y ${presupuestos.length} presupuestos.`);
}

principal()
  .catch((error) => {
    console.error('El seed ha fallado:', error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
