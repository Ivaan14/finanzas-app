# Finanzas

App web de finanzas personales, **mobile-first** y **privada**: todo ocurre en tu
navegador y los datos no salen de tu móvil. Sin servidor, sin cuentas, sin base de
datos en la nube.

👉 **[ivaan14.github.io/finanzas-app](https://ivaan14.github.io/finanzas-app/)**

![Next.js 15](https://img.shields.io/badge/Next.js-15-black) ![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue) ![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-estático-222)

## Qué hace

- **Gasto diario seguro**: `(saldo líquido − recibos pendientes − ahorro pendiente) ÷ días que quedan de mes`.
- **Autocategorización**: escribes «Mercadona» y lo clasifica solo, sin distinguir mayúsculas ni tildes.
- **Redondeo al euro superior** hacia la hucha principal (3,40 € → 0,60 € a la hucha).
- **Huchas** con meta, fecha objetivo y aportación mensual sugerida.
- **Alertas de ritmo**: avisa si consumes el presupuesto más rápido que el mes.
- **Gasto en 1 toque**: botones con tus gastos de siempre (café, menú, metro). Un toque y queda apuntado.
- **Proyección de fin de mes**: a tu ritmo actual, cuánto habrás gastado el día 31.
- **Mapa de calor** del mes: qué días se te va la mano.
- **Dónde gastas más**: total, visitas y ticket medio por comercio.
- **Racha** de días seguidos sin pasarte del margen diario.
- **Gastos hormiga y suscripciones** con el impacto anualizado.
- **Importar CSV** del banco con mapeo de columnas y detección de duplicados.
- **Instalable** en la pantalla de inicio del iPhone.

Todo en euros con formato español (`1.250,50 €`), fechas `DD/MM/YYYY` y cálculos
anclados a `Europe/Madrid`.

## Cómo usarla

1. Abre [el enlace](https://ivaan14.github.io/finanzas-app/) en Safari.
2. **Ajustes → Cargar prueba** para ver cómo funciona con datos de ejemplo.
   Cuando te hagas una idea, **Borrar prueba** y empieza con los tuyos.
3. **Compartir → Añadir a pantalla de inicio** y la tienes como una app más.

## Dónde están tus datos

En el almacenamiento del navegador de tu dispositivo. **En ningún otro sitio**: ni en
GitHub, ni en un servidor, ni en mi ordenador. Eso tiene dos consecuencias:

- Si abres la app en otro dispositivo, está vacía. No se sincroniza.
- Si borras los datos de navegación de Safari, se pierden.

Por eso **Ajustes → Descargar copia** guarda un fichero `.json` con todo. Hazlo de vez
en cuando. Para recuperarlo, **Restaurar**.

## Apuntar los pagos del móvil solos

Una automatización de **Atajos** abre la app con los datos del pago y el gasto queda
registrado, categorizado y con su redondeo. Los pasos están en **Ajustes → Pagos
automáticos**, con el enlace listo para copiar:

```
https://ivaan14.github.io/finanzas-app/anadir/?comercio=COMERCIO&importe=IMPORTE&id=PAGO
```

En Atajos, `COMERCIO`, `IMPORTE` y `PAGO` se sustituyen por las variables mágicas del
disparador «Al pagar con Cartera». El parámetro `id` evita duplicados si la página se
recarga.

Dos límites, por no haber servidor:

- **Safari se abre un segundo** en cada pago. No puede ocurrir en segundo plano.
- **Úsala desde Safari, no desde el icono de la pantalla de inicio.** iOS le da a una
  app instalada un almacén separado del de Safari, y el Atajo abre Safari: los datos
  acabarían en dos sitios distintos.

También puedes cargar el extracto del banco en **Ajustes → Importar CSV**.

## Stack

| Pieza | Elección |
|---|---|
| Framework | Next.js 15 (App Router, `output: export`) + React 19 |
| Lenguaje | TypeScript estricto |
| Estilos | Tailwind CSS 4 |
| Datos | `localStorage` del navegador |
| Gráficos | Recharts 3 |
| Iconos | Lucide React |
| Alojamiento | GitHub Pages |

## Desarrollo

```bash
npm install
npm run dev          # http://localhost:3000
npm run build        # genera out/ listo para publicar
npm run typecheck
```

Cada push a `main` publica automáticamente a través de
`.github/workflows/pages.yml`.

## Decisiones de diseño

- **El dinero son céntimos enteros**, nunca decimales en coma flotante. `0,1 + 0,2`
  es `10 + 20 = 30`, exacto. Solo se divide entre 100 al formatear.
- **Importes siempre positivos**; el signo lo da el tipo (`GASTO` / `INGRESO` / `TRANSFERENCIA`).
- **Un traspaso es una sola fila** con cuenta de origen y destino. No cuenta como
  ingreso ni gasto en los KPIs.
- **Los saldos se calculan**, no se guardan: `saldoInicial + ingresos − gastos ± traspasos`.
- **Colores de gráficos validados para daltonismo**: las series usan azul/rojo, no
  verde/rojo (indistinguibles con deuteranopia), y la identidad nunca depende solo del
  color: siempre hay leyenda, nombre e importe al lado.
