/** Genera los secretos del .env listos para pegar en Vercel. */
import { randomBytes } from 'node:crypto';

const sesion = randomBytes(32).toString('base64');
const webhook = randomBytes(24).toString('hex');
const contrasena = randomBytes(12)
  .toString('base64')
  .replace(/[+/=]/g, '')
  .slice(0, 16);

console.log(`
Copia esto en Vercel (Settings -> Environment Variables).
Guarda la contraseña: es tu única llave de entrada.

APP_PASSWORD=${contrasena}
SESSION_SECRET=${sesion}
WEBHOOK_SECRET=${webhook}

Faltan DATABASE_URL y DIRECT_URL: te las da Neon al crear el proyecto.
`);
