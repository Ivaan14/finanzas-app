# Finanzas

App web de finanzas personales, **mobile-first** y **de un solo usuario**. Registra los
gastos automáticamente desde el iPhone (Apple Pay + Atajos), los categoriza solo y
calcula cuánto puedes gastar hoy sin romper el mes.

Funciona **en tu propia casa**: la app corre en tu ordenador y el iPhone entra por
Wi-Fi. No hace falta subirla a ningún sitio.

![Next.js 15](https://img.shields.io/badge/Next.js-15-black) ![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue) ![Prisma 6](https://img.shields.io/badge/Prisma-6-2D3748)

## Qué hace

- **Gasto diario seguro**: `(saldo líquido − recibos pendientes − ahorro pendiente) ÷ días que quedan de mes`.
- **Webhook de Apple Pay**: una automatización de Atajos manda cada pago y entra solo.
- **Autocategorización** por palabras clave, sin distinguir mayúsculas ni tildes.
- **Redondeo al euro superior** hacia la hucha principal (3,40 € → 0,60 € a la hucha).
- **Huchas** con meta, fecha objetivo y aportación mensual sugerida.
- **Alertas de ritmo**: avisa si consumes el presupuesto más rápido que el mes.
- **Gastos hormiga y suscripciones** con el impacto anualizado.
- **Importación de CSV** del banco con mapeo de columnas y detección de duplicados.
- **Instalable en el iPhone** (PWA): se abre a pantalla completa, sin barra del navegador.

Todo en euros con formato español (`1.250,50 €`), fechas `DD/MM/YYYY` y cálculos
anclados a `Europe/Madrid`.

## Stack

| Pieza | Elección |
|---|---|
| Framework | Next.js 15 (App Router) + React 19 |
| Lenguaje | TypeScript estricto |
| Estilos | Tailwind CSS 4 |
| Base de datos | PostgreSQL + Prisma 6 (`Decimal(12,2)`, nunca `float`) |
| Gráficos | Recharts 3 |
| Iconos | Lucide React |
| Validación | Zod |

---

## Ponerla en marcha en casa

La app vive en tu ordenador y el iPhone entra por Wi-Fi. Nada sale de tu red.

### 1. Base de datos (1 min)

Necesitas [Docker Desktop](https://www.docker.com/products/docker-desktop/) instalado.

```bash
npm run db:up        # levanta PostgreSQL 16 en el puerto 5432
```

Los datos se quedan en un volumen de Docker: apagar el ordenador no los borra.

### 2. Configuración (2 min)

```bash
npm install
cp .env.example .env
npm run secretos     # genera las claves y las imprime
```

Pega en el `.env` los tres valores que te imprime. Las dos `*_URL` ya vienen puestas
para la base de datos de Docker: no las toques.

### 3. Crear las tablas y arrancar

```bash
npm run db:deploy    # crea las tablas
npm run build:local
npm run casa
```

`npm run casa` te imprime dos direcciones:

```
  En este ordenador:  http://localhost:3000
  En el iPhone:       http://192.168.1.42:3000
```

Abre la segunda en el iPhone (mismo Wi-Fi) y entra con tu contraseña. Desde Safari,
**Compartir → Añadir a pantalla de inicio** y te queda como una app.

### Lo que hay que saber

| | |
|---|---|
| **El ordenador tiene que estar encendido** | Si está apagado o dormido, el iPhone no ve nada |
| **Mismo Wi-Fi** | Con datos móviles, fuera de casa, no entra |
| **El webhook solo funciona en casa** | Un pago en el súper con el móvil en 4G no se registra: ese gasto lo metes a mano |
| **La IP puede cambiar** | Si tu router reparte IPs dinámicas, reserva una fija para el ordenador o mira la que te diga `npm run casa` |

> Si quieres que el webhook funcione también fuera de casa sin publicar nada en
> internet, mira [Tailscale](https://tailscale.com): monta una red privada entre tus
> dispositivos. Instalas la app en el ordenador y en el iPhone, y usas la dirección
> que te dé Tailscale en vez de la IP del Wi-Fi. Sigue haciendo falta el ordenador
> encendido.

### Scripts

| Comando | Qué hace |
|---|---|
| `npm run casa` | Arranca la app accesible desde el móvil y te dice la dirección |
| `npm run dev` | Servidor de desarrollo (solo este ordenador) |
| `npm run db:up` / `db:down` | Levanta / para PostgreSQL en Docker |
| `npm run db:deploy` | Crea o actualiza las tablas |
| `npm run secretos` | Genera `APP_PASSWORD`, `SESSION_SECRET` y `WEBHOOK_SECRET` |
| `npm run seed` | Carga 3 meses de datos de prueba (marcados `esDemo`) |
| `npm run build:local` | Compila sin tocar la base de datos |
| `npm run typecheck` | Comprueba tipos |

---

<details>
<summary><strong>Si algún día quieres desplegarla en internet (opcional)</strong></summary>

### Desplegar en Vercel

Son tres pasos. Las tablas se crean solas: el `build` de Vercel ejecuta
`prisma migrate deploy` antes de compilar.

#### 1. La base de datos (5 min)

**Neon** (plan gratis de sobra para esto):

1. Entra en [neon.tech](https://neon.tech) y crea un proyecto llamado `finanzas`.
2. En *Connection string* copia dos URLs:
   - la del **pooler** (el host lleva `-pooler`) → `DATABASE_URL`
   - la **directa** (el mismo host sin `-pooler`) → `DIRECT_URL`
3. Comprueba que las dos acaban en `?sslmode=require`.

<details>
<summary>Si prefieres Supabase</summary>

1. Crea el proyecto en [supabase.com](https://supabase.com).
2. *Project Settings → Database → Connection string → URI*.
3. `DATABASE_URL`: puerto **6543** con `?pgbouncer=true`.
4. `DIRECT_URL`: puerto **5432**, sin parámetros extra.
</details>

#### 2. Los secretos (1 min)

```bash
npm run secretos
```

Te imprime las tres variables listas para pegar. Guarda la `APP_PASSWORD`:
es tu única llave de entrada.

#### 3. Vercel (5 min)

1. [vercel.com/new](https://vercel.com/new) → importa `finanzas-app`.
2. En **Environment Variables** pega las cinco: `DATABASE_URL`, `DIRECT_URL`,
   `APP_PASSWORD`, `SESSION_SECRET`, `WEBHOOK_SECRET`.
3. **Deploy**.

Al terminar, entra con tu contraseña. Ya está funcionando.

#### Primeros pasos dentro de la app

1. **Cuentas** → crea las tuyas con el saldo de hoy y el **alias de la tarjeta**
   (p. ej. `Visa ••1234`): es lo que usa el webhook para saber de qué cuenta sale el pago.
2. **Ajustes → Reglas** → *Reglas por defecto*.
3. **Ajustes → Presupuestos** → pon tus límites y el objetivo de ahorro del mes.
4. **Ajustes → Comportamiento** → activa el redondeo si lo quieres.

> No ejecutes `npm run seed` contra la base de producción: son datos inventados y te
> ensucian las estadísticas desde el primer día.

</details>

---

## Instalarla en el iPhone

1. Abre la app en **Safari** (tiene que ser Safari).
2. Botón **Compartir** → **Añadir a pantalla de inicio** → **Añadir**.

Queda como una app más, a pantalla completa. La sesión dura 30 días. Los mismos pasos
están dentro de **Ajustes**.

---

## Configurar el Atajo de iOS

Apple Pay no envía webhooks: la llamada la hace una automatización de Atajos.

1. **Atajos → Automatización → + → Crear automatización personal**.
2. Disparador: **Cartera → Al pagar con Cartera**. Elige las tarjetas.
3. Marca **Ejecutar inmediatamente** (sin preguntar).
4. Acción: **Obtener contenido de URL**.
   - URL: la que te imprime `npm run casa`, p. ej. `http://192.168.1.42:3000/api/webhooks/apple-pay`
     (o `https://TU-APP.vercel.app/api/webhooks/apple-pay` si la despliegas)
   - Método: **POST**
   - Cabeceras: `Authorization` = `Bearer TU_WEBHOOK_SECRET`
   - Cuerpo de la petición: **JSON**
5. En el JSON crea tres campos de texto y asígnales las variables mágicas del disparador:

```json
{
  "merchant": "Comercio",
  "amount": "Importe",
  "card": "Tarjeta"
}
```

6. Guarda y haz un pago pequeño para comprobarlo.

La URL exacta, el token y un botón **«Simular pago de Apple Pay»** están en
**Ajustes**, junto con esta misma guía.

### Contrato del webhook

`POST /api/webhooks/apple-pay`

```http
Authorization: Bearer <WEBHOOK_SECRET>
Content-Type: application/json

{ "merchant": "Mercadona", "amount": "3,40 €", "card": "Visa ••1234", "date": "2026-11-23" }
```

| Campo | Obligatorio | Notas |
|---|---|---|
| `merchant` | sí | Se usa también para autocategorizar |
| `amount` | sí | Acepta `3.4`, `"3,40 €"`, `"-3,40"`, `"1.250,50"` → siempre positivo |
| `card` | no | Se compara con el alias de tus cuentas; si no encaja, va a la cuenta por defecto |
| `date` | no | ISO o `DD/MM/YYYY`; sin ella, el instante actual |

| Código | Cuándo |
|---|---|
| `201` | Movimiento creado (devuelve cuenta, categoría y redondeo) |
| `400` | JSON mal formado o importe/comercio inválidos |
| `401` | Falta el token o no es correcto |
| `409` | No hay ninguna cuenta activa a la que asignar el pago |

Prueba rápida (cambia la dirección por la tuya):

```bash
curl -X POST http://192.168.1.42:3000/api/webhooks/apple-pay \
  -H "Authorization: Bearer TU_WEBHOOK_SECRET" \
  -H "Content-Type: application/json" \
  -d '{"merchant":"Mercadona","amount":"3,40 €","card":"Visa ••1234"}'
```

---

## Seguridad

- Acceso con contraseña única comparada con `crypto.timingSafeEqual`.
- Sesión en cookie **HTTP-only, SameSite=Lax**, firmada con HMAC-SHA256 (30 días).
  Lleva `Secure` cuando la conexión es HTTPS; en la red de casa, por HTTP, no puede.
- Middleware que protege **todas** las rutas salvo `/login` y `/api/webhooks/*`.
- **5 intentos fallidos por IP cada 15 minutos**; al acertar se limpia el historial.
- Webhook autenticado con Bearer, también en tiempo constante.
- La app no se indexa (`robots: noindex`).

> En casa el tráfico va por HTTP dentro de tu Wi-Fi: quien esté en tu red podría leerlo.
> Para una red doméstica con contraseña es asumible; en un Wi-Fi compartido, no.
>
> Cambia `APP_PASSWORD`, `SESSION_SECRET` y `WEBHOOK_SECRET` antes de nada.
> Si filtras el `WEBHOOK_SECRET`, cualquiera puede crearte movimientos: rótalo en
> Vercel y actualiza el Atajo.

## Datos de prueba

`npm run seed` crea 3 meses de movimientos realistas (nómina, alquiler, súper,
transporte, ocio, suscripciones), 2 cuentas, 2 huchas y presupuestos. Todo queda
marcado con `esDemo: true` y se borra desde **Ajustes → Borrar datos de prueba**,
escribiendo `BORRAR` para confirmar. Lo que crees tú no se toca.

## Decisiones de diseño

- **Importes siempre positivos**; el signo lo da `tipo` (`GASTO` / `INGRESO` / `TRANSFERENCIA`).
- **Una transferencia es una sola fila** con cuenta de origen y de destino. No cuenta
  como ingreso ni como gasto en los KPIs.
- **Los saldos se calculan**, no se guardan: `saldoInicial + ingresos − gastos ± traspasos`.
- **Decimal en todo**: ni un `float` en el camino del dinero.
- **Colores de los gráficos validados para daltonismo**: las series usan azul/rojo, no
  verde/rojo (indistinguibles con deuteranopia), y la identidad nunca depende solo del
  color: siempre hay leyenda, nombre e importe al lado.
