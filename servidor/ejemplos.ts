// Carga personas y mascotas inventadas. Solo en una base vacía: nunca borra nada.
import { CLAVE_DE_EJEMPLO, crearEjemplos } from '../nucleo/ejemplos.ts';
import { cifrar } from './claves.ts';
import * as config from './config.ts';
import { conectar } from './mongo.ts';

const { base, cargar, cerrar } = await conectar(config.mongo);
try {
  if (await base.personas.contar({})) console.log('La base ya tiene personas; no se cargó nada.');
  else {
    await cargar(crearEjemplos(await cifrar(CLAVE_DE_EJEMPLO)));
    console.log(`Listo. Entra con ana@example.com, bruno@example.com o andrea@example.com; la contraseña es ${CLAVE_DE_EJEMPLO}.`);
  }
} finally {
  await cerrar();
}
