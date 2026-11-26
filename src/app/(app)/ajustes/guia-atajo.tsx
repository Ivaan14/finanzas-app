import { Smartphone } from 'lucide-react';

const PASOS = [
  'Abre la app Atajos en el iPhone y entra en la pestaña «Automatización».',
  'Toca «+» y elige «Crear automatización personal».',
  'Busca el disparador «Cartera» (Wallet) y selecciona «Al pagar con Cartera».',
  'Elige las tarjetas que quieras seguir y marca «Ejecutar inmediatamente» (sin preguntar).',
  'Añade la acción «Obtener contenido de URL» y pega la URL del webhook de arriba.',
  'Cambia el método a POST y el cuerpo de la petición a JSON.',
  'En Cabeceras añade: Authorization con el valor «Bearer <tu token>».',
  'En el cuerpo JSON crea tres campos de texto: merchant, amount y card.',
  'Asigna a cada campo la variable mágica del disparador: Comercio, Importe y Tarjeta.',
  'Guarda la automatización y haz un pago pequeño para comprobar que llega.',
];

export function GuiaAtajo() {
  return (
    <div className="tarjeta p-4">
      <p className="mb-3 flex items-center gap-2 text-[15px] font-semibold">
        <Smartphone className="h-4 w-4 text-[var(--color-marca)]" aria-hidden />
        Crear el Atajo en el iPhone
      </p>

      <ol className="flex flex-col gap-2.5">
        {PASOS.map((paso, indice) => (
          <li key={paso} className="flex gap-2.5 text-[13px] leading-relaxed">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-marca-suave)] text-[11px] font-bold text-[var(--color-marca)]">
              {indice + 1}
            </span>
            <span>{paso}</span>
          </li>
        ))}
      </ol>

      <div className="mt-4 rounded-xl bg-[var(--color-panel-suave)] p-3">
        <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--color-texto-suave)]">
          Cuerpo JSON de ejemplo
        </p>
        <pre className="overflow-x-auto text-[11px] leading-relaxed">
{`{
  "merchant": "Mercadona",
  "amount": "3,40 €",
  "card": "Visa ••1234"
}`}
        </pre>
      </div>

      <p className="mt-3 text-xs text-[var(--color-texto-suave)]">
        Apple Pay no manda webhooks por su cuenta: quien hace la llamada es esta automatización de
        Atajos. El campo <code>amount</code> puede llegar como «3,40 €» o «-3,40»; la app lo
        normaliza.
      </p>
    </div>
  );
}
