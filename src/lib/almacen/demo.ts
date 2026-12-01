'use client';

/** Tres meses de vida financiera normal en España, para probar la app. */

import { aCentimos } from '@/lib/dinero';
import { anioMes, diaDelMesSeguro, enMadrid, rangoMes, ultimosMeses } from '@/lib/fechas';
import { normalizarComercio, normalizarTexto } from '@/lib/texto';

import { actualizar } from './almacen';
import { nuevoId } from './base';
import type { BaseDatos, Hucha, Movimiento } from './tipos';

/** PRNG con semilla: los datos de prueba salen siempre iguales. */
function generador(semilla: number) {
  let estado = semilla;
  return () => {
    estado = (estado * 1664525 + 1013904223) % 4294967296;
    return estado / 4294967296;
  };
}

const SUPERMERCADOS = ['Mercadona', 'Mercadona', 'Mercadona', 'Lidl', 'Carrefour Express', 'Dia Market', 'Alcampo'];
const TRANSPORTE = ['Metro de Valencia', 'EMT Valencia', 'Renfe Cercanías', 'Repsol', 'Cepsa', 'Cabify'];
const OCIO = ['Bar La Esquina', 'Restaurante Casa Pepe', 'Telepizza', 'Burger King', 'Cines Lys', 'Bar Manolo'];
const VARIOS = [
  { concepto: 'Zara', categoria: 'Ropa', min: 19, max: 65 },
  { concepto: 'Decathlon', categoria: 'Ropa', min: 15, max: 55 },
  { concepto: 'Farmacia Blasco', categoria: 'Salud', min: 6, max: 24 },
  { concepto: 'Amazon', categoria: 'Ocio', min: 12, max: 48 },
  { concepto: 'Librería Soriano', categoria: 'Formación', min: 9, max: 30 },
];

const RECURRENTES: { nombre: string; euros: number; dia: number; categoria: string; tipo: 'GASTO' | 'INGRESO' }[] = [
  { nombre: 'Nómina', euros: 1450, dia: 1, categoria: 'Nómina', tipo: 'INGRESO' },
  { nombre: 'Alquiler', euros: 650, dia: 1, categoria: 'Vivienda', tipo: 'GASTO' },
  { nombre: 'Iberdrola luz', euros: 58.4, dia: 8, categoria: 'Suministros', tipo: 'GASTO' },
  { nombre: 'Movistar fibra', euros: 49.9, dia: 10, categoria: 'Suministros', tipo: 'GASTO' },
  { nombre: 'Netflix', euros: 12.99, dia: 7, categoria: 'Suscripciones', tipo: 'GASTO' },
  { nombre: 'Spotify', euros: 11.99, dia: 12, categoria: 'Suscripciones', tipo: 'GASTO' },
  { nombre: 'iCloud', euros: 2.99, dia: 3, categoria: 'Suscripciones', tipo: 'GASTO' },
  { nombre: 'Gimnasio', euros: 32, dia: 5, categoria: 'Salud', tipo: 'GASTO' },
];

const PRESUPUESTOS: [string, number][] = [
  ['Supermercado', 330],
  ['Transporte', 90],
  ['Ocio', 160],
  ['Suscripciones', 45],
  ['Ropa', 70],
  ['Salud', 40],
];

/** Carga los datos de prueba encima de lo que ya haya. */
export function cargarDatosDemo(): number {
  const azar = generador(20260101);
  const entre = (min: number, max: number) => aCentimos(min + azar() * (max - min));
  const elegir = <T,>(opciones: T[]): T => opciones[Math.floor(azar() * opciones.length)]!;

  actualizar((base): BaseDatos => {
    // Fuera lo de una carga anterior
    const limpia: BaseDatos = {
      ...base,
      movimientos: base.movimientos.filter((m) => !m.esDemo),
      cuentas: base.cuentas.filter((c) => !c.esDemo),
      huchas: base.huchas.filter((h) => !h.esDemo),
      recurrentes: base.recurrentes.filter((r) => !r.esDemo),
      objetivos: base.objetivos.filter((o) => !o.esDemo),
    };

    const categoriaId = (nombre: string) =>
      limpia.categorias.find((c) => c.nombreNorm === normalizarTexto(nombre))?.id ?? null;

    const ahora = new Date().toISOString();
    const nomina = {
      id: nuevoId(),
      nombre: 'Cuenta nómina',
      tipo: 'CORRIENTE' as const,
      saldoInicial: aCentimos(850),
      color: '#0284c7',
      activa: true,
      orden: limpia.cuentas.length,
      esDemo: true,
      creadaEn: ahora,
    };
    const ahorro = {
      id: nuevoId(),
      nombre: 'Ahorro online',
      tipo: 'AHORRO' as const,
      saldoInicial: aCentimos(1200),
      color: '#0d9488',
      activa: true,
      orden: limpia.cuentas.length + 1,
      esDemo: true,
      creadaEn: ahora,
    };

    const hoy = new Date();
    const { anio, mes } = anioMes(hoy);

    const colchon: Hucha = {
      id: nuevoId(),
      nombre: 'Colchón de emergencia',
      importeMeta: aCentimos(3000),
      fechaObjetivo: null,
      esPrincipal: true,
      color: '#0d9488',
      archivada: false,
      esDemo: true,
      cuentaId: ahorro.id,
      creadaEn: ahora,
    };
    const portatil: Hucha = {
      id: nuevoId(),
      nombre: 'Portátil nuevo',
      importeMeta: aCentimos(1100),
      fechaObjetivo: new Date(Date.UTC(anio, mes + 7, 15, 12)).toISOString(),
      esPrincipal: false,
      color: '#7c3aed',
      archivada: false,
      esDemo: true,
      cuentaId: ahorro.id,
      creadaEn: ahora,
    };

    const movimientos: Movimiento[] = [];
    const anotar = (
      fecha: Date,
      importe: number,
      concepto: string,
      categoria: string | null,
      tipo: 'GASTO' | 'INGRESO' = 'GASTO',
    ) => {
      movimientos.push({
        id: nuevoId(),
        fecha: fecha.toISOString(),
        importe,
        tipo,
        concepto,
        comercioNorm: normalizarComercio(concepto) || null,
        notas: null,
        origen: 'DEMO',
        esDemo: true,
        cuentaId: nomina.id,
        cuentaDestinoId: null,
        categoriaId: categoria ? categoriaId(categoria) : null,
        huchaId: null,
        hashDedupe: null,
        creadoEn: ahora,
      });
    };

    for (const m of ultimosMeses(3, hoy)) {
      const { desde } = rangoMes(m.anio, m.mes);
      const esMesActual = m.anio === anio && m.mes === mes;
      const diaTope = esMesActual ? enMadrid(hoy).getDate() : 31;
      const cabe = (dia: number) => dia <= diaTope;
      const enFecha = (dia: number) => diaDelMesSeguro(dia, desde);

      for (const recurrente of RECURRENTES) {
        if (!cabe(recurrente.dia)) continue;
        anotar(
          enFecha(recurrente.dia),
          aCentimos(recurrente.euros),
          recurrente.nombre === 'Nómina' ? 'Nómina mensual' : recurrente.nombre,
          recurrente.categoria,
          recurrente.tipo,
        );
      }

      for (let i = 0; i < 9; i++) {
        const dia = 2 + i * 3 + Math.floor(azar() * 2);
        if (cabe(dia)) anotar(enFecha(dia), entre(14, 72), elegir(SUPERMERCADOS), 'Supermercado');
      }

      for (let i = 0; i < 6; i++) {
        const dia = 3 + i * 4 + Math.floor(azar() * 3);
        if (!cabe(dia)) continue;
        const concepto = elegir(TRANSPORTE);
        const esGasolina = concepto === 'Repsol' || concepto === 'Cepsa';
        anotar(enFecha(dia), esGasolina ? entre(35, 62) : entre(1.5, 9), concepto, 'Transporte');
      }

      for (let i = 0; i < 7; i++) {
        const dia = 4 + i * 4 + Math.floor(azar() * 2);
        if (cabe(dia)) anotar(enFecha(dia), entre(6, 38), elegir(OCIO), 'Ocio');
      }

      // El cafe de media mañana: el gasto hormiga de manual
      for (let dia = 2; dia <= 28; dia += 2) {
        if (!cabe(dia) || azar() > 0.75) continue;
        anotar(enFecha(dia), entre(1.4, 2.2), 'Cafetería Central', 'Ocio');
      }

      for (let i = 0; i < 3; i++) {
        const dia = 6 + i * 8 + Math.floor(azar() * 4);
        if (!cabe(dia)) continue;
        const compra = elegir(VARIOS);
        anotar(enFecha(dia), entre(compra.min, compra.max), compra.concepto, compra.categoria);
      }

      // Traspaso mensual a la hucha, justo después de cobrar
      if (cabe(2)) {
        movimientos.push({
          id: nuevoId(),
          fecha: enFecha(2).toISOString(),
          importe: aCentimos(250),
          tipo: 'TRANSFERENCIA',
          concepto: 'Aportación a Colchón de emergencia',
          comercioNorm: null,
          notas: null,
          origen: 'DEMO',
          esDemo: true,
          cuentaId: nomina.id,
          cuentaDestinoId: ahorro.id,
          categoriaId: null,
          huchaId: colchon.id,
          hashDedupe: null,
          creadoEn: ahora,
        });
      }
    }

    const presupuestos = limpia.presupuestos.slice();
    for (const [nombre, euros] of PRESUPUESTOS) {
      const id = categoriaId(nombre);
      if (!id || presupuestos.some((p) => p.categoriaId === id)) continue;
      presupuestos.push({ id: nuevoId(), categoriaId: id, importeMensual: aCentimos(euros), activo: true });
    }

    return {
      ...limpia,
      cuentas: [...limpia.cuentas, nomina, ahorro],
      huchas: [...limpia.huchas, colchon, portatil],
      movimientos: [...limpia.movimientos, ...movimientos],
      presupuestos,
      recurrentes: [
        ...limpia.recurrentes,
        ...RECURRENTES.map((r) => ({
          id: nuevoId(),
          nombre: r.nombre,
          importe: aCentimos(r.euros),
          diaDelMes: r.dia,
          tipo: r.tipo,
          activo: true,
          esDemo: true,
          cuentaId: nomina.id,
          categoriaId: categoriaId(r.categoria),
        })),
      ],
      objetivos: [
        ...limpia.objetivos,
        ...ultimosMeses(3, hoy).map((m) => ({
          id: nuevoId(),
          anio: m.anio,
          mes: m.mes,
          importe: aCentimos(250),
          esDemo: true,
        })),
      ],
      ajustes: { ...limpia.ajustes, redondeoActivo: true, huchaPrincipalId: colchon.id },
    };
  });

  return 1;
}
