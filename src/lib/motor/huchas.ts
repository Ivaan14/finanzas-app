import { repartir } from '@/lib/dinero';
import { mesesHasta } from '@/lib/fechas';
import type { BaseDatos, Hucha } from '@/lib/almacen/tipos';

export type HuchaConProgreso = Hucha & {
  saldo: number;
  restante: number;
  /** 0-1. */
  progreso: number;
  mesesRestantes: number | null;
  aportacionSugerida: number | null;
  completada: boolean;
};

/**
 * Saldo de cada hucha: los traspasos que ENTRAN en su cuenta suman y los
 * que SALEN restan. Si la hucha no tiene cuenta asignada, todo suma.
 */
export function saldosHuchas(base: BaseDatos): Map<string, number> {
  const porId = new Map(base.huchas.map((hucha) => [hucha.id, hucha]));
  const saldos = new Map<string, number>();

  for (const movimiento of base.movimientos) {
    if (!movimiento.huchaId) continue;
    const hucha = porId.get(movimiento.huchaId);
    if (!hucha) continue;

    const esRetirada = hucha.cuentaId !== null && movimiento.cuentaId === hucha.cuentaId;
    const delta = esRetirada ? -movimiento.importe : movimiento.importe;
    saldos.set(hucha.id, (saldos.get(hucha.id) ?? 0) + delta);
  }

  return saldos;
}

export function conProgreso(
  hucha: Hucha,
  saldo: number,
  referencia: Date = new Date(),
): HuchaConProgreso {
  const restante = Math.max(0, hucha.importeMeta - saldo);
  const progreso =
    hucha.importeMeta === 0 ? 1 : Math.min(1, Math.max(0, saldo / hucha.importeMeta));

  const mesesRestantes = hucha.fechaObjetivo
    ? mesesHasta(new Date(hucha.fechaObjetivo), referencia)
    : null;

  return {
    ...hucha,
    saldo,
    restante,
    progreso,
    mesesRestantes,
    aportacionSugerida:
      mesesRestantes && restante > 0 ? repartir(restante, mesesRestantes) : null,
    completada: restante === 0,
  };
}

export function listarHuchas(
  base: BaseDatos,
  opciones: { incluirArchivadas?: boolean } = {},
  referencia: Date = new Date(),
): HuchaConProgreso[] {
  const saldos = saldosHuchas(base);
  return base.huchas
    .filter((hucha) => opciones.incluirArchivadas || !hucha.archivada)
    .slice()
    .sort(
      (a, b) =>
        Number(b.esPrincipal) - Number(a.esPrincipal) || a.creadaEn.localeCompare(b.creadaEn),
    )
    .map((hucha) => conProgreso(hucha, saldos.get(hucha.id) ?? 0, referencia));
}

export function huchaPorId(
  base: BaseDatos,
  id: string,
  referencia: Date = new Date(),
): HuchaConProgreso | undefined {
  const hucha = base.huchas.find((h) => h.id === id);
  if (!hucha) return undefined;
  return conProgreso(hucha, saldosHuchas(base).get(id) ?? 0, referencia);
}
