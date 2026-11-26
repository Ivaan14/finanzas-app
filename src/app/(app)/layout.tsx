import { NavInferior } from '@/components/nav-inferior';
import { requerirSesion } from '@/lib/auth';

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  await requerirSesion();

  return (
    <div className="mx-auto w-full max-w-lg pb-20">
      {children}
      <NavInferior />
    </div>
  );
}
