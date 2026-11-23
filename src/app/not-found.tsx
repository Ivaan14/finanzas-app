import { BotonEnlace } from '@/components/ui/boton';
import { EstadoVacio } from '@/components/ui/estados';

export default function NoEncontrado() {
  return (
    <main className="mx-auto w-full max-w-lg px-4 py-10">
      <EstadoVacio
        titulo="Página no encontrada"
        descripcion="El enlace no existe o se ha movido."
        accion={<BotonEnlace href="/">Ir al panel</BotonEnlace>}
      />
    </main>
  );
}
