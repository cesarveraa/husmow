import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derivar = promisify<string, Buffer, number, Buffer>(scrypt);

export async function cifrar(clave: string): Promise<string> {
  const sal = randomBytes(16);
  return `${sal.toString('base64')}.${(await derivar(clave, sal, 32)).toString('base64')}`;
}

/** Sin una clave guardada igual hace la cuenta, para no delatar por el tiempo qué correos existen. */
export async function comparar(clave: string, cifrada: string): Promise<boolean> {
  const [sal, esperado] = cifrada ? cifrada.split('.').map((x) => Buffer.from(x, 'base64')) : [Buffer.alloc(16), Buffer.alloc(32)];
  return timingSafeEqual(await derivar(clave, sal, 32), esperado) && cifrada !== '';
}
