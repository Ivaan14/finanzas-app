# Finanzas

App web de finanzas personales, **mobile-first** y **de un solo usuario**. Registra los
gastos automáticamente desde el iPhone (Apple Pay + Atajos), los categoriza solo y
calcula cuánto puedes gastar hoy sin romper el mes.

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

## Puesta en marcha en local

```bash
npm install
cp .env.example .env     # rellena las variables
npx prisma migrate deploy
npm run seed             # opcional: 3 meses de datos de prueba
npm run dev
```

Abre `http://localhost:3000` y entra con tu `APP_PASSWORD`.

### Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Genera el cliente de Prisma y compila |
| `npm run seed` | Carga datos de prueba (marcados `esDemo`) |
| `npm run db:deploy` | Aplica las migraciones |
| `npm run typecheck` | Comprueba tipos sin compilar |

---

## Desplegar en Vercel

### 1. Crear la base de datos

**Neon** (recomendado, tiene plan gratis):

1. Entra en [neon.tech](https://neon.tech) y crea un proyecto.
2. En *Connection string* copia dos URLs:
   - la del **pooler** (el host lleva `-pooler`) → `DATABASE_URL`
   - la **directa** (sin `-pooler`) → `DIRECT_URL`
3. Añade `?sslmode=require` al final de las dos.

**Supabase**, si lo prefieres:

1. Crea el proyecto en [supabase.com](https://supabase.com).
2. *Project Settings → Database → Connection string → URI*.
3. `DATABASE_URL`: puerto **6543** con `?pgbouncer=true`.
4. `DIRECT_URL`: puerto **5432**, sin parámetros extra.

### 2. Generar los secretos

```bash
openssl rand -base64 32   # SESSION_SECRET
openssl rand -hex 24      # WEBHOOK_SECRET
```

### 3. Subir el proyecto

```bash
git push                                  # a tu repositorio
```

En Vercel: *Add New → Project*, importa el repositorio y en **Environment Variables**
añade las cinco del `.env.example` (`DATABASE_URL`, `DIRECT_URL`, `APP_PASSWORD`,
`SESSION_SECRET`, `WEBHOOK_SECRET`). Despliega.

### 4. Crear las tablas

Desde tu máquina, con el `.env` apuntando a la base de datos de producción:

```bash
npx prisma migrate deploy
```

> El `build` de Vercel ejecuta `prisma generate`, no las migraciones: así un
> despliegue nunca toca el esquema por su cuenta.

### 5. Primeros pasos en la app

1. Entra con tu `APP_PASSWORD`.
2. Crea tus cuentas en **Cuentas** y pon el **alias de la tarjeta** (p. ej. `Visa ••1234`).
3. En **Ajustes → Reglas** pulsa *Reglas por defecto*.
4. Define presupuestos y objetivo de ahorro en **Ajustes → Presupuestos**.

---

## Configurar el Atajo de iOS

Apple Pay no envía webhooks: la llamada la hace una automatización de Atajos.

1. **Atajos → Automatización → + → Crear automatización personal**.
2. Disparador: **Cartera → Al pagar con Cartera**. Elige las tarjetas.
3. Marca **Ejecutar inmediatamente** (sin preguntar).
4. Acción: **Obtener contenido de URL**.
   - URL: `https://TU-APP.vercel.app/api/webhooks/apple-pay`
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

Prueba rápida:

```bash
curl -X POST https://TU-APP.vercel.app/api/webhooks/apple-pay \
  -H "Authorization: Bearer TU_WEBHOOK_SECRET" \
  -H "Content-Type: application/json" \
  -d '{"merchant":"Mercadona","amount":"3,40 €","card":"Visa ••1234"}'
```

---

## Seguridad

- Acceso con contraseña única comparada con `crypto.timingSafeEqual`.
- Sesión en cookie **HTTP-only, Secure, SameSite=Lax**, firmada con HMAC-SHA256 (30 días).
- Middleware que protege **todas** las rutas salvo `/login` y `/api/webhooks/*`.
- **5 intentos fallidos por IP cada 15 minutos**; al acertar se limpia el historial.
- Webhook autenticado con Bearer, también en tiempo constante.
- La app no se indexa (`robots: noindex`).

> Cambia `APP_PASSWORD`, `SESSION_SECRET` y `WEBHOOK_SECRET` antes de desplegar.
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
