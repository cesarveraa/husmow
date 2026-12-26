import { mkdtemp, readFile, rm } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import jwt from 'jsonwebtoken';
import sharp from 'sharp';
import { io } from 'socket.io-client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CLAVE_DE_EJEMPLO, crearEjemplos } from '../nucleo/ejemplos.ts';
import { crearApp } from '../servidor/app.ts';
import { cifrar } from '../servidor/claves.ts';
import { BASES } from './bases.ts';

const SECRETO = 'solo-para-las-pruebas-0123456789abcdef';

describe.each(BASES)('servidor %s', (_, crear) => {
  let url: string;
  let carpeta: string;
  let cerrar: () => Promise<void>;

  beforeAll(async () => {
    carpeta = await mkdtemp(path.join(tmpdir(), 'husmow-'));
    const { base, cerrar: cerrarBase } = await crear(crearEjemplos(await cifrar(CLAVE_DE_EJEMPLO)));
    const app = await crearApp({ base, secreto: SECRETO, carpetaFotos: carpeta });
    await new Promise<void>((listo) => { app.http.listen(0, '127.0.0.1', listo); });
    url = `http://127.0.0.1:${(app.http.address() as AddressInfo).port}`;
    cerrar = async () => { await app.cerrar(); await cerrarBase(); await rm(carpeta, { recursive: true }); };
  });
  afterAll(() => cerrar());

  const pedir = (metodo: string, ruta: string, cuerpo?: unknown, cookie = '') => fetch(`${url}/api${ruta}`, {
    method: metodo, headers: { 'Content-Type': 'application/json', cookie }, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  });
  async function entrar(quien: string) {
    const r = await pedir('POST', '/entrar', { correo: `${quien}@example.com`, clave: CLAVE_DE_EJEMPLO });
    expect(r.status).toBe(200);
    return r.headers.get('set-cookie')!;
  }
  const corta = (galleta: string) => galleta.split(';')[0];

  it('abre la sesión en una galleta que la página no puede leer, y la cierra', async () => {
    const galleta = await entrar('ana');
    expect(galleta).toMatch(/HttpOnly/);
    expect(galleta).toMatch(/SameSite=Lax/);
    expect(await (await pedir('GET', '/yo', undefined, corta(galleta))).json()).toMatchObject({ id: 'ana', correo: 'ana@example.com' });
    expect((await pedir('POST', '/salir')).headers.get('set-cookie')).toMatch(/husmow=;.*Max-Age=0/);
  });

  it('no acepta sesiones firmadas por otro', async () => {
    const otra = `husmow=${jwt.sign({}, 'otra clave', { subject: 'ana' })}`;
    const sinFirma = `husmow=${jwt.sign({}, '', { subject: 'ana', algorithm: 'none' })}`;
    for (const cookie of [otra, sinFirma, 'husmow=nada', '']) expect((await pedir('GET', '/conversaciones', undefined, cookie)).status).toBe(401);
  });

  it('guarda la foto como JPG, sin datos ocultos', async () => {
    const cookie = corta(await entrar('ana'));
    const conUbicacion = await sharp({ create: { width: 1600, height: 800, channels: 3, background: '#7b12b0' } })
      .withExif({ IFD0: { Copyright: 'dato oculto' } }).png().toBuffer();
    const { foto } = await (await pedir('POST', '/fotos', { imagen: `data:image/png;base64,${conUbicacion.toString('base64')}` }, cookie)).json() as { foto: string };
    const guardada = await readFile(path.join(carpeta, path.basename(foto)));
    expect((await sharp(conUbicacion).metadata()).exif).toBeDefined();
    const datos = await sharp(guardada).metadata();
    expect([datos.format, datos.width, datos.height, datos.exif]).toEqual(['jpeg', 1200, 600, undefined]);
    const servida = await fetch(`${url}/${foto}`);
    expect([servida.status, servida.headers.get('content-type')]).toEqual([200, 'image/jpeg']);
    for (const imagen of ['data:image/png;base64,AAAA', 'data:text/html;base64,AAAA', '../../secreto', 5]) {
      expect((await pedir('POST', '/fotos', { imagen }, cookie)).status).toBe(400);
    }
    for (const mala of ['./subidas/../secreto.jpg', 'https://otro.sitio/a.jpg']) {
      expect((await pedir('POST', '/publicaciones', { texto: 'x', fotos: [mala] }, cookie)).status).toBe(400);
    }
    expect((await fetch(`${url}/subidas/%2e%2e%2fsecreto`)).status).toBeGreaterThanOrEqual(400);
  });

  it('un mensaje llega en vivo solo a sus dos personas', async () => {
    const conectar = async (quien: string) => {
      const recibidos: unknown[] = [];
      const s = io(url, { transports: ['websocket'], extraHeaders: { cookie: corta(await entrar(quien)) } });
      s.on('evento', (e) => recibidos.push(e));
      await new Promise<void>((listo) => { s.on('connect', () => listo()); });
      return { s, recibidos };
    };
    const [bruno, carla] = await Promise.all([conectar('bruno'), conectar('carla')]);
    const llega = new Promise((listo) => { bruno.s.once('evento', listo); });
    await pedir('POST', '/conversaciones/ana_bruno/mensajes', { texto: 'Hola' }, corta(await entrar('ana')));
    expect(await llega).toEqual({ clase: 'mensaje', charla: 'ana_bruno' });
    await new Promise((listo) => { setTimeout(listo, 100); });
    expect(carla.recibidos).toEqual([]);
    bruno.s.close();
    carla.s.close();
    const sinSesion = io(url, { transports: ['websocket'], reconnection: false });
    expect(await new Promise<Error>((falla) => { sinSesion.on('connect_error', falla); })).toMatchObject({ message: 'Sin sesión' });
  });

  it('contesta en palabras cuando el pedido viene mal', async () => {
    const r = await fetch(`${url}/api/entrar`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{mal' });
    expect([r.status, await r.json()]).toEqual([400, { error: 'No se entendió el pedido.' }]);
    expect((await pedir('GET', '/publicaciones?de[$ne]=x')).status).toBe(200);
  });

  // Al final: agota los intentos de esta dirección.
  it('frena a quien prueba claves', async () => {
    let r: Response;
    let n = 0;
    do { r = await pedir('POST', '/entrar', { correo: 'ana@example.com', clave: `mala${n}` }); } while (r.status === 401 && ++n < 40);
    expect(r.status).toBe(429);
    expect(n).toBeLessThanOrEqual(20);
  });
});
