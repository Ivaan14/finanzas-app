-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "TipoCuenta" AS ENUM ('CORRIENTE', 'AHORRO', 'TARJETA', 'EFECTIVO');

-- CreateEnum
CREATE TYPE "TipoMovimiento" AS ENUM ('GASTO', 'INGRESO', 'TRANSFERENCIA');

-- CreateEnum
CREATE TYPE "TipoCategoria" AS ENUM ('GASTO', 'INGRESO');

-- CreateEnum
CREATE TYPE "OrigenMovimiento" AS ENUM ('MANUAL', 'WEBHOOK', 'CSV', 'RECURRENTE', 'REDONDEO', 'SEED');

-- CreateTable
CREATE TABLE "Cuenta" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "tipo" "TipoCuenta" NOT NULL DEFAULT 'CORRIENTE',
    "saldoInicial" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "aliasTarjeta" TEXT,
    "color" TEXT NOT NULL DEFAULT '#6366f1',
    "activa" BOOLEAN NOT NULL DEFAULT true,
    "orden" INTEGER NOT NULL DEFAULT 0,
    "esDefectoPago" BOOLEAN NOT NULL DEFAULT false,
    "esDemo" BOOLEAN NOT NULL DEFAULT false,
    "creadaEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Cuenta_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Categoria" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "nombreNorm" TEXT NOT NULL,
    "tipo" "TipoCategoria" NOT NULL DEFAULT 'GASTO',
    "icono" TEXT NOT NULL DEFAULT 'Tag',
    "color" TEXT NOT NULL DEFAULT '#64748b',
    "esSinCategoria" BOOLEAN NOT NULL DEFAULT false,
    "orden" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Categoria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Movimiento" (
    "id" TEXT NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL,
    "importe" DECIMAL(12,2) NOT NULL,
    "tipo" "TipoMovimiento" NOT NULL,
    "concepto" TEXT NOT NULL,
    "comercioNorm" TEXT,
    "notas" TEXT,
    "origen" "OrigenMovimiento" NOT NULL DEFAULT 'MANUAL',
    "esDemo" BOOLEAN NOT NULL DEFAULT false,
    "cuentaId" TEXT NOT NULL,
    "cuentaDestinoId" TEXT,
    "categoriaId" TEXT,
    "huchaId" TEXT,
    "hashDedupe" TEXT,
    "redondeoDeId" TEXT,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Movimiento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReglaCategoria" (
    "id" TEXT NOT NULL,
    "palabraClave" TEXT NOT NULL,
    "palabraClaveNorm" TEXT NOT NULL,
    "prioridad" INTEGER NOT NULL DEFAULT 100,
    "activa" BOOLEAN NOT NULL DEFAULT true,
    "categoriaId" TEXT NOT NULL,

    CONSTRAINT "ReglaCategoria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Presupuesto" (
    "id" TEXT NOT NULL,
    "categoriaId" TEXT NOT NULL,
    "importeMensual" DECIMAL(12,2) NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Presupuesto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GastoRecurrente" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "importe" DECIMAL(12,2) NOT NULL,
    "diaDelMes" INTEGER NOT NULL,
    "tipo" "TipoMovimiento" NOT NULL DEFAULT 'GASTO',
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "esDemo" BOOLEAN NOT NULL DEFAULT false,
    "cuentaId" TEXT NOT NULL,
    "categoriaId" TEXT,

    CONSTRAINT "GastoRecurrente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Hucha" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "importeMeta" DECIMAL(12,2) NOT NULL,
    "fechaObjetivo" TIMESTAMP(3),
    "esPrincipal" BOOLEAN NOT NULL DEFAULT false,
    "color" TEXT NOT NULL DEFAULT '#10b981',
    "archivada" BOOLEAN NOT NULL DEFAULT false,
    "esDemo" BOOLEAN NOT NULL DEFAULT false,
    "cuentaId" TEXT,
    "creadaEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Hucha_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ObjetivoAhorroMensual" (
    "id" TEXT NOT NULL,
    "anio" INTEGER NOT NULL,
    "mes" INTEGER NOT NULL,
    "importe" DECIMAL(12,2) NOT NULL,
    "esDemo" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "ObjetivoAhorroMensual_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Ajustes" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "redondeoActivo" BOOLEAN NOT NULL DEFAULT false,
    "cuentaDefectoPagoId" TEXT,
    "huchaPrincipalId" TEXT,
    "umbralHormiga" DECIMAL(12,2) NOT NULL DEFAULT 10,
    "minRepeticionesHormiga" INTEGER NOT NULL DEFAULT 4,
    "margenAlertaRitmo" INTEGER NOT NULL DEFAULT 20,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Ajustes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IntentoLogin" (
    "id" TEXT NOT NULL,
    "ip" TEXT NOT NULL,
    "exito" BOOLEAN NOT NULL DEFAULT false,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "IntentoLogin_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Cuenta_activa_idx" ON "Cuenta"("activa");

-- CreateIndex
CREATE UNIQUE INDEX "Categoria_nombre_key" ON "Categoria"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "Categoria_nombreNorm_key" ON "Categoria"("nombreNorm");

-- CreateIndex
CREATE UNIQUE INDEX "Movimiento_redondeoDeId_key" ON "Movimiento"("redondeoDeId");

-- CreateIndex
CREATE INDEX "Movimiento_fecha_idx" ON "Movimiento"("fecha");

-- CreateIndex
CREATE INDEX "Movimiento_cuentaId_fecha_idx" ON "Movimiento"("cuentaId", "fecha");

-- CreateIndex
CREATE INDEX "Movimiento_categoriaId_fecha_idx" ON "Movimiento"("categoriaId", "fecha");

-- CreateIndex
CREATE INDEX "Movimiento_comercioNorm_fecha_idx" ON "Movimiento"("comercioNorm", "fecha");

-- CreateIndex
CREATE INDEX "Movimiento_hashDedupe_idx" ON "Movimiento"("hashDedupe");

-- CreateIndex
CREATE INDEX "Movimiento_esDemo_idx" ON "Movimiento"("esDemo");

-- CreateIndex
CREATE INDEX "ReglaCategoria_activa_prioridad_idx" ON "ReglaCategoria"("activa", "prioridad");

-- CreateIndex
CREATE UNIQUE INDEX "ReglaCategoria_palabraClaveNorm_categoriaId_key" ON "ReglaCategoria"("palabraClaveNorm", "categoriaId");

-- CreateIndex
CREATE UNIQUE INDEX "Presupuesto_categoriaId_key" ON "Presupuesto"("categoriaId");

-- CreateIndex
CREATE INDEX "GastoRecurrente_activo_diaDelMes_idx" ON "GastoRecurrente"("activo", "diaDelMes");

-- CreateIndex
CREATE UNIQUE INDEX "ObjetivoAhorroMensual_anio_mes_key" ON "ObjetivoAhorroMensual"("anio", "mes");

-- CreateIndex
CREATE INDEX "IntentoLogin_ip_creadoEn_idx" ON "IntentoLogin"("ip", "creadoEn");

-- AddForeignKey
ALTER TABLE "Movimiento" ADD CONSTRAINT "Movimiento_cuentaId_fkey" FOREIGN KEY ("cuentaId") REFERENCES "Cuenta"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Movimiento" ADD CONSTRAINT "Movimiento_cuentaDestinoId_fkey" FOREIGN KEY ("cuentaDestinoId") REFERENCES "Cuenta"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Movimiento" ADD CONSTRAINT "Movimiento_categoriaId_fkey" FOREIGN KEY ("categoriaId") REFERENCES "Categoria"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Movimiento" ADD CONSTRAINT "Movimiento_huchaId_fkey" FOREIGN KEY ("huchaId") REFERENCES "Hucha"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Movimiento" ADD CONSTRAINT "Movimiento_redondeoDeId_fkey" FOREIGN KEY ("redondeoDeId") REFERENCES "Movimiento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReglaCategoria" ADD CONSTRAINT "ReglaCategoria_categoriaId_fkey" FOREIGN KEY ("categoriaId") REFERENCES "Categoria"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Presupuesto" ADD CONSTRAINT "Presupuesto_categoriaId_fkey" FOREIGN KEY ("categoriaId") REFERENCES "Categoria"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GastoRecurrente" ADD CONSTRAINT "GastoRecurrente_cuentaId_fkey" FOREIGN KEY ("cuentaId") REFERENCES "Cuenta"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GastoRecurrente" ADD CONSTRAINT "GastoRecurrente_categoriaId_fkey" FOREIGN KEY ("categoriaId") REFERENCES "Categoria"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Hucha" ADD CONSTRAINT "Hucha_cuentaId_fkey" FOREIGN KEY ("cuentaId") REFERENCES "Cuenta"("id") ON DELETE SET NULL ON UPDATE CASCADE;

