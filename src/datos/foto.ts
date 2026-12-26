import { hacer } from './pedir.ts';

const LADO = 900;

/** Achica la foto y le quita los datos ocultos (como la ubicación) al volver a dibujarla. */
async function prepararFoto(archivo: File): Promise<string> {
  let imagen: ImageBitmap;
  try {
    imagen = await createImageBitmap(archivo);
  } catch {
    throw new Error('No se pudo abrir esa foto. Prueba con un JPG o un PNG.');
  }
  // En el proyecto original, aquí entraba la IA: un modelo revisaba si en la foto había
  // una mascota y marcaba la publicación como verificada. Ese modelo ya no está disponible,
  // así que esta versión acepta cualquier imagen. Si se entrena otro, este es su lugar:
  //
  //   if (!(await hayMascota(imagen))) throw new Error('No vemos una mascota en esta foto.');
  //
  const escala = Math.min(1, LADO / Math.max(imagen.width, imagen.height));
  const lienzo = document.createElement('canvas');
  lienzo.width = Math.round(imagen.width * escala);
  lienzo.height = Math.round(imagen.height * escala);
  const ctx = lienzo.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, lienzo.width, lienzo.height);
  ctx.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  return lienzo.toDataURL('image/jpeg', 0.8);
}

/** Prepara la foto, la sube y devuelve su dirección. */
export async function subirFoto(archivo: File): Promise<string> {
  const { foto } = await hacer<{ foto: string }>('POST', '/fotos', { imagen: await prepararFoto(archivo) });
  return foto;
}
