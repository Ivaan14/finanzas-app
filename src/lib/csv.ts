/** Lectura de CSV bancarios españoles: separador ; o , y comillas dobles. */

export type FilaCsv = string[];

/** Detecta el separador contando apariciones fuera de comillas. */
export function detectarSeparador(texto: string): ';' | ',' | '\t' {
  const muestra = texto.split(/\r?\n/).slice(0, 10).join('\n');
  const cuenta = (caracter: string) => {
    let total = 0;
    let dentroComillas = false;
    for (const letra of muestra) {
      if (letra === '"') dentroComillas = !dentroComillas;
      else if (letra === caracter && !dentroComillas) total++;
    }
    return total;
  };

  const puntoYComa = cuenta(';');
  const coma = cuenta(',');
  const tabulador = cuenta('\t');

  if (puntoYComa >= coma && puntoYComa >= tabulador && puntoYComa > 0) return ';';
  if (tabulador > coma && tabulador > 0) return '\t';
  return ',';
}

/** Parte el CSV respetando comillas y saltos de línea dentro de campo. */
export function parsearCsv(texto: string, separador: string): FilaCsv[] {
  const limpio = texto.replace(/^﻿/, '');
  const filas: FilaCsv[] = [];
  let fila: string[] = [];
  let campo = '';
  let dentroComillas = false;

  for (let i = 0; i < limpio.length; i++) {
    const letra = limpio[i]!;

    if (dentroComillas) {
      if (letra === '"') {
        if (limpio[i + 1] === '"') {
          campo += '"';
          i++;
        } else {
          dentroComillas = false;
        }
      } else {
        campo += letra;
      }
      continue;
    }

    if (letra === '"') {
      dentroComillas = true;
    } else if (letra === separador) {
      fila.push(campo.trim());
      campo = '';
    } else if (letra === '\n') {
      fila.push(campo.trim());
      if (fila.some((c) => c.length > 0)) filas.push(fila);
      fila = [];
      campo = '';
    } else if (letra !== '\r') {
      campo += letra;
    }
  }

  fila.push(campo.trim());
  if (fila.some((c) => c.length > 0)) filas.push(fila);

  return filas;
}

/** Adivina qué columna es la fecha, el concepto y el importe. */
export function adivinarColumnas(cabeceras: string[]): {
  fecha: number;
  concepto: number;
  importe: number;
} {
  const normal = cabeceras.map((c) =>
    c
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .trim(),
  );

  const buscar = (claves: string[], porDefecto: number) => {
    for (const clave of claves) {
      const indice = normal.findIndex((c) => c.includes(clave));
      if (indice >= 0) return indice;
    }
    return porDefecto;
  };

  return {
    fecha: buscar(['fecha valor', 'fecha operacion', 'fecha', 'date'], 0),
    concepto: buscar(['concepto', 'descripcion', 'detalle', 'comercio', 'description'], 1),
    importe: buscar(['importe', 'cantidad', 'amount', 'cargo'], 2),
  };
}
