import { NavInferior } from '@/components/nav-inferior';
import { ProveedorDatos } from '@/components/proveedor-datos';

export default function LayoutApp({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-lg pb-20">
      <ProveedorDatos>{children}</ProveedorDatos>
      <NavInferior />
    </div>
  );
}
