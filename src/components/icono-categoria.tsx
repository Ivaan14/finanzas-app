import {
  Baby,
  Bus,
  Car,
  CreditCard,
  Dumbbell,
  Gift,
  GraduationCap,
  HandCoins,
  HeartPulse,
  Home,
  HelpCircle,
  Lightbulb,
  PiggyBank,
  Plane,
  Popcorn,
  Receipt,
  Shirt,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Tag,
  Utensils,
  Wallet,
  Wifi,
} from 'lucide-react';

const ICONOS = {
  Baby,
  Bus,
  Car,
  CreditCard,
  Dumbbell,
  Gift,
  GraduationCap,
  HandCoins,
  HeartPulse,
  Home,
  HelpCircle,
  Lightbulb,
  PiggyBank,
  Plane,
  Popcorn,
  Receipt,
  Shirt,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Tag,
  Utensils,
  Wallet,
  Wifi,
} as const;

export type NombreIcono = keyof typeof ICONOS;

export const NOMBRES_ICONO = Object.keys(ICONOS) as NombreIcono[];

/** Icono de lucide por nombre, con Tag como respaldo. */
export function IconoCategoria({
  nombre,
  className = 'h-5 w-5',
}: {
  nombre: string | null | undefined;
  className?: string;
}) {
  const Componente = (nombre && nombre in ICONOS ? ICONOS[nombre as NombreIcono] : Tag);
  return <Componente className={className} aria-hidden />;
}
