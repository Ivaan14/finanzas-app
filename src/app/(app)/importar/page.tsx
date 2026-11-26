import { Cabecera } from '@/components/cabecera';
import { BotonEnlace } from '@/components/ui/boton';
import { EstadoVacio } from '@/components/ui/estados';
import { listarCuentas } from '@/lib/datos/cuentas';

import { ImportadorCsv } from './cliente';

export const metadata = { title: 'Importar CSV · Finanzas' };
export const dynamic = 'force-dynamic';

export default async function PaginaImportar() {
  const cuentas = await listarCuentas({ soloActivas: true });

  return (
    <>
      <Cabecera titulo="Importar CSV" subtitulo="Extracto del banco" volverA="/ajustes" />
      <div className="px-4 py-4">
        {cuentas.length === 0 ? (
          <EstadoVacio
            titulo="Necesitas una cuenta"
            descripcion="Crea la cuenta donde quieres cargar el extracto."
            accion={<BotonEnlace href="/cuentas/nueva">Crear cuenta</BotonEnlace>}
          />
        ) : (
          <ImportadorCsv cuentas={cuentas.map((c) => ({ valor: c.id, etiqueta: c.nombre }))} />
        )}
      </div>
    </>
  );
}
