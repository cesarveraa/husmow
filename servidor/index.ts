import path from 'node:path';
import { crearApp } from './app.ts';
import * as config from './config.ts';
import { conectar } from './mongo.ts';

const { base, cerrar } = await conectar(config.mongo);
const app = await crearApp({
  base, secreto: config.secreto(), carpetaFotos: path.join(config.datos, 'fotos'), pagina: 'dist', https: config.https, intermedios: config.intermedios,
});
app.http.listen(config.puerto, () => console.log(`Husmow en http://localhost:${config.puerto}`));

for (const senal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(senal, async () => {
    await app.cerrar();
    await cerrar();
    process.exit(0);
  });
}
