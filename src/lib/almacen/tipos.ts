/**
 * Modelo de datos de la app. Todo vive en el navegador, asi que son
 * objetos planos serializables a JSON.
 *
 * REGLA: los importes son SIEMPRE enteros en centimos y SIEMPRE positivos.
 * El signo lo da el tipo del movimiento. Asi no hay errores de coma
 * flotante: 0,1 + 0,2 en centimos es 10 + 20 = 30, exacto.
 */

export type TipoCuenta = 'CORRIENTE' | 'AHORRO' | 'TARJETA' | 'EFECTIVO';
export type TipoMovimiento = 'GASTO' | 'INGRESO' | 'TRANSFERENCIA';
export type TipoCategoria = 'GASTO' | 'INGRESO';
export type OrigenMovimiento = 'MANUAL' | 'CSV' | 'RECURRENTE' | 'REDONDEO' | 'DEMO';

export type Cuenta = {
  id: string;
  nombre: string;
  tipo: TipoCuenta;
  /** Centimos. Punto de partida sobre el que se suman los movimientos. */
  saldoInicial: number;
  color: string;
  activa: boolean;
  orden: number;
  esDemo: boolean;
  creadaEn: string;
};

export type Categoria = {
  id: string;
  nombre: string;
  nombreNorm: string;
  tipo: TipoCategoria;
  /** Nombre de icono de lucide-react. */
  icono: string;
  color: string;
  esSinCategoria: boolean;
  orden: number;
};

export type Movimiento = {
  id: string;
  /** ISO 8601. Se presenta siempre en Europe/Madrid. */
  fecha: string;
  /** Centimos, positivo. */
  importe: number;
  tipo: TipoMovimiento;
  concepto: string;
  comercioNorm: string | null;
  notas: string | null;
  origen: OrigenMovimiento;
  esDemo: boolean;
  cuentaId: string;
  /** Solo en TRANSFERENCIA. */
  cuentaDestinoId: string | null;
  categoriaId: string | null;
  huchaId: string | null;
  /** fecha|importe|concepto normalizado, para avisar de duplicados. */
  hashDedupe: string | null;
  creadoEn: string;
};

export type ReglaCategoria = {
  id: string;
  palabraClave: string;
  palabraClaveNorm: string;
  /** Menor numero = se evalua antes. */
  prioridad: number;
  activa: boolean;
  categoriaId: string;
};

export type Presupuesto = {
  id: string;
  categoriaId: string;
  /** Centimos al mes. */
  importeMensual: number;
  activo: boolean;
};

export type GastoRecurrente = {
  id: string;
  nombre: string;
  importe: number;
  /** 1-31; se recorta al ultimo dia del mes cuando no existe. */
  diaDelMes: number;
  tipo: 'GASTO' | 'INGRESO';
  activo: boolean;
  esDemo: boolean;
  cuentaId: string;
  categoriaId: string | null;
};

export type Hucha = {
  id: string;
  nombre: string;
  importeMeta: number;
  /** ISO 8601 o null. */
  fechaObjetivo: string | null;
  esPrincipal: boolean;
  color: string;
  archivada: boolean;
  esDemo: boolean;
  cuentaId: string | null;
  creadaEn: string;
};

export type ObjetivoAhorroMensual = {
  id: string;
  anio: number;
  /** 1-12. */
  mes: number;
  importe: number;
  esDemo: boolean;
};

/** Boton del "gasto en 1 toque": un gasto habitual con importe fijo. */
export type AccesoRapido = {
  id: string;
  emoji: string;
  nombre: string;
  /** Centimos. */
  importe: number;
  categoriaId: string | null;
  orden: number;
};

export type Ajustes = {
  redondeoActivo: boolean;
  huchaPrincipalId: string | null;
  /** Cuenta a la que van los pagos que llegan desde el Atajo del iPhone. */
  cuentaPagosId: string | null;
  /** Centimos: por debajo de esto, un gasto cuenta como hormiga. */
  umbralHormiga: number;
  minRepeticionesHormiga: number;
  /** Puntos porcentuales de margen para la alerta de ritmo. */
  margenAlertaRitmo: number;
};

/** Documento completo que se guarda en el navegador. */
export type BaseDatos = {
  version: number;
  cuentas: Cuenta[];
  categorias: Categoria[];
  movimientos: Movimiento[];
  reglas: ReglaCategoria[];
  presupuestos: Presupuesto[];
  recurrentes: GastoRecurrente[];
  huchas: Hucha[];
  objetivos: ObjetivoAhorroMensual[];
  accesosRapidos: AccesoRapido[];
  ajustes: Ajustes;
  actualizadoEn: string;
};

export const VERSION_DATOS = 1;

export const AJUSTES_POR_DEFECTO: Ajustes = {
  redondeoActivo: false,
  huchaPrincipalId: null,
  cuentaPagosId: null,
  umbralHormiga: 1000,
  minRepeticionesHormiga: 4,
  margenAlertaRitmo: 20,
};
