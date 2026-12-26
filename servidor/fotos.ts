import { randomUUID } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { Falla } from '../nucleo/validar.ts';

const LADO = 1200;

export async function abrirFotos(carpeta: string) {
  await mkdir(carpeta, { recursive: true });
  return {
    /** Vuelve a dibujar la imagen: así se guarda chica, siempre como JPG y sin datos ocultos como la ubicación. */
    async guardarFoto(imagen: string): Promise<string> {
      const base64 = /^data:image\/[a-z+]+;base64,([A-Za-z0-9+/=]+)$/.exec(imagen)?.[1];
      if (!base64) throw new Falla(400, 'Eso no es una foto.');
      const nombre = `${randomUUID()}.jpg`;
      try {
        await sharp(Buffer.from(base64, 'base64'), { limitInputPixels: 40_000_000 })
          .rotate().resize(LADO, LADO, { fit: 'inside', withoutEnlargement: true }).flatten({ background: '#fff' }).jpeg({ quality: 82 })
          .toFile(path.join(carpeta, nombre));
      } catch {
        throw new Falla(400, 'No se pudo abrir esa foto. Prueba con un JPG o un PNG.');
      }
      return `./subidas/${nombre}`;
    },
    fotoValida: (direccion: string) => /^\.\/(subidas\/[0-9a-f-]{36}|fotos\/[a-z-]+)\.jpg$/.test(direccion),
  };
}
