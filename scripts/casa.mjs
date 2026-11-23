/**
 * Arranca la app para usarla desde el móvil en la red de casa.
 * Imprime la dirección exacta que hay que abrir en el iPhone.
 */
import { spawn } from 'node:child_process';
import { networkInterfaces } from 'node:os';

const PUERTO = process.env.PORT ?? '3000';

/** Primera IPv4 privada que no sea la del propio ordenador. */
function direccionLocal() {
  const privadas = [];
  const otras = [];

  for (const [nombre, interfaces] of Object.entries(networkInterfaces())) {
    for (const red of interfaces ?? []) {
      if (red.family !== 'IPv4' || red.internal) continue;
      const esPrivada =
        red.address.startsWith('192.168.') ||
        red.address.startsWith('10.') ||
        /^172\.(1[6-9]|2\d|3[01])\./.test(red.address);
      (esPrivada ? privadas : otras).push({ nombre, ip: red.address });
    }
  }

  // El Wi-Fi primero; si no hay red privada, vale cualquier IPv4 externa.
  const candidatas = privadas.length > 0 ? privadas : otras;
  const wifi = candidatas.find((c) => /wi-?fi|wlan|en0/i.test(c.nombre));
  return (wifi ?? candidatas[0])?.ip ?? null;
}

const ip = direccionLocal();

console.log('\n  Finanzas · modo casa\n');
console.log(`  En este ordenador:  http://localhost:${PUERTO}`);
if (ip) {
  console.log(`  En el iPhone:       http://${ip}:${PUERTO}`);
  console.log('\n  El móvil tiene que estar en el mismo Wi-Fi.');
  console.log('  Esa es también la URL del webhook para el Atajo:');
  console.log(`  http://${ip}:${PUERTO}/api/webhooks/apple-pay`);
} else {
  console.log('\n  No he encontrado ninguna IP de red local.');
  console.log('  ¿Estás conectado al Wi-Fi?');
}
console.log('\n  Para parar: Ctrl+C\n');

const hijo = spawn(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  ['next', 'start', '--hostname', '0.0.0.0', '--port', PUERTO],
  { stdio: 'inherit' },
);

hijo.on('exit', (codigo) => process.exit(codigo ?? 0));
