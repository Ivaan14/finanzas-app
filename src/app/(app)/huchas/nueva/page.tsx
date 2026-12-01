'use client';

import { useRouter } from 'next/navigation';

import { Cabecera } from '@/components/cabecera';
import { useBaseDatos } from '@/lib/almacen/almacen';
import { crearHucha } from '@/lib/almacen/acciones';
import { listarCuentas } from '@/lib/almacen/consultas';

import { FormularioHucha } from '../formulario';

export default function PaginaNuevaHucha() {
  const base = useBaseDatos();
  const router = useRouter();

  return (
    <>
      <Cabecera titulo="Nueva hucha" volverA="/huchas" />
      <div className="px-4 py-4">
        <FormularioHucha
          cuentas={listarCuentas(base, { soloActivas: true }).map((c) => ({
            valor: c.id,
            etiqueta: c.nombre,
          }))}
          valores={{
            nombre: '',
            importeMeta: '',
            fechaObjetivo: '',
            cuentaId: '',
            color: '#0d9488',
            esPrincipal: base.huchas.length === 0,
            archivada: false,
          }}
          alGuardar={(datos) => {
            crearHucha(datos);
            router.push('/huchas');
          }}
        />
      </div>
    </>
  );
}
