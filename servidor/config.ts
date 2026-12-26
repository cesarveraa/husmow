import { randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const { env } = process;
export const datos = path.resolve(env.DATOS ?? 'datos');
export const mongo = env.MONGO_URL ?? 'mongodb://127.0.0.1:27017/husmow';
export const puerto = Number(env.PUERTO ?? 3001);
export const https = env.HTTPS === '1';
export const intermedios = Number(env.INTERMEDIOS ?? 0);

/** La clave que firma las sesiones. Si nadie la define, se crea una la primera vez y queda guardada. */
export function secreto(): string {
  if (env.SECRETO) {
    if (env.SECRETO.length < 32) throw new Error('SECRETO tiene que tener al menos 32 letras.');
    return env.SECRETO;
  }
  const archivo = path.join(datos, 'secreto');
  mkdirSync(datos, { recursive: true });
  try { writeFileSync(archivo, randomBytes(48).toString('base64url'), { flag: 'wx', mode: 0o600 }); } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e;
  }
  return readFileSync(archivo, 'utf8');
}
