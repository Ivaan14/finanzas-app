import { Esqueleto } from '@/components/ui/estados';

export default function Cargando() {
  return (
    <div className="px-4 py-6">
      <Esqueleto className="mb-4 h-8 w-36" />
      <Esqueleto className="mb-4 h-28 w-full" />
      <div className="mb-4 grid grid-cols-2 gap-2.5">
        <Esqueleto className="h-20" />
        <Esqueleto className="h-20" />
        <Esqueleto className="h-20" />
        <Esqueleto className="h-20" />
      </div>
      <Esqueleto className="h-56 w-full" />
    </div>
  );
}
