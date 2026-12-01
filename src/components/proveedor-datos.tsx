'use client';

import { useEffect } from 'react';

import { inicializar, useCargado } from '@/lib/almacen/almacen';
import { Cargando } from '@/components/ui/estados';

/**
 * Lee el navegador al montar. Hasta entonces las pantallas no pueden
 * pintar datos: el HTML de la exportacion estatica no sabe nada de
 * localStorage.
 */
export function ProveedorDatos({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    inicializar();
  }, []);

  const cargado = useCargado();

  if (!cargado) return <Cargando texto="Abriendo tus datos…" />;
  return <>{children}</>;
}
