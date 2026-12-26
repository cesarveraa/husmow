import { createServer, type IncomingMessage } from 'node:http';
import path from 'node:path';
import * as galletas from 'cookie';
import express, { type NextFunction, type Request, type Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import { atender, type Entorno } from '../nucleo/api.ts';
import type { Base } from '../nucleo/base.ts';
import { cifrar, comparar } from './claves.ts';
import { abrirFotos } from './fotos.ts';

const GALLETA = 'husmow';
const UN_MES = 30 * 24 * 3600;
const MINUTO = 60_000;

export interface Opciones {
  base: Base;
  secreto: string;
  carpetaFotos: string;
  /** Carpeta con la página ya construida. */
  pagina?: string;
  /** Con HTTPS la sesión solo viaja cifrada. */
  https?: boolean;
  /** Cuántos servidores intermedios hay delante. */
  intermedios?: number;
}

export async function crearApp({ base, secreto, carpetaFotos, pagina, https = false, intermedios = 0 }: Opciones) {
  const app = express();
  const http = createServer(app);
  const vivo = new Server(http, { serveClient: false });
  const fotos = await abrirFotos(carpetaFotos);

  const entorno: Entorno = { bd: base, cifrar, comparar, ...fotos, avisar: (persona, evento) => { vivo.to(persona).emit('evento', evento); } };

  /** El id de quien tiene la sesión abierta, si su galleta es válida. */
  const sesionDe = (req: IncomingMessage): string | undefined => {
    const firma = galletas.parseCookie(req.headers.cookie ?? '')[GALLETA];
    if (!firma) return undefined;
    try { return jwt.verify(firma, secreto, { algorithms: ['HS256'] }).sub as string; } catch { return undefined; }
  };

  app.set('trust proxy', intermedios);
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        'img-src': ["'self'", 'data:', 'https://tile.openstreetmap.org'],
        'style-src': ["'self'", "'unsafe-inline'"],
        'upgrade-insecure-requests': https ? [] : null,
      },
    },
    strictTransportSecurity: https,
    // OpenStreetMap pide saber desde qué sitio se usan sus mapas.
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  }));

  const intentos = rateLimit({ windowMs: 15 * MINUTO, limit: 20, skipSuccessfulRequests: true, message: { error: 'Son muchos intentos seguidos. Prueba de nuevo en unos minutos.' } });
  app.use(['/api/entrar', '/api/registro', '/api/yo/clave'], intentos);
  app.use('/api', express.json({ limit: '8mb' }));

  app.get('/salud', (_req, res) => { res.json({ bien: true }); });

  app.use('/api', async (req, res) => {
    const consulta = Object.fromEntries(Object.entries(req.query).filter((x): x is [string, string] => typeof x[1] === 'string'));
    const r = await atender(entorno, { metodo: req.method, ruta: req.path, consulta, cuerpo: req.body, sesion: sesionDe(req) });
    if (r.sesion !== undefined) {
      const firma = r.sesion ? jwt.sign({}, secreto, { subject: r.sesion, expiresIn: UN_MES }) : '';
      res.cookie(GALLETA, firma, { httpOnly: true, sameSite: 'lax', secure: https, path: '/', maxAge: r.sesion ? UN_MES * 1000 : 0 });
    }
    res.set('Cache-Control', 'no-store').status(r.estado).json(r.datos ?? null);
  });

  app.use('/subidas', express.static(carpetaFotos, { immutable: true, maxAge: '1y', fallthrough: false }));
  if (pagina) app.use(express.static(path.resolve(pagina)));

  app.use((e: Error & { status?: number }, _req: Request, res: Response, _next: NextFunction) => {
    const estado = e.status && e.status < 500 ? e.status : 500;
    if (estado === 500) console.error(e);
    const error = estado === 413 ? 'La foto es muy pesada.' : estado === 500 ? 'Algo falló de nuestro lado. Prueba de nuevo.' : 'No se entendió el pedido.';
    res.status(estado).json({ error });
  });

  // Cada persona escucha solo lo suyo.
  vivo.use((s, seguir) => {
    const id = sesionDe(s.request);
    if (!id) return seguir(new Error('Sin sesión'));
    s.data.persona = id;
    seguir();
  });
  vivo.on('connection', (s) => { s.join(s.data.persona); });

  return { http, cerrar: () => vivo.close() };
}
