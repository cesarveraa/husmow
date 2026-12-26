import { randomUUID } from 'node:crypto';
import { MongoClient } from 'mongodb';
import { enMemoria, type Base, type Datos } from '../nucleo/base.ts';
import { conectar } from '../servidor/mongo.ts';

/** Con MONGO_PRUEBAS (por ejemplo mongodb://127.0.0.1:27017) las mismas pruebas corren también contra MongoDB. */
const url = process.env.MONGO_PRUEBAS;

type Crear = (datos: Datos) => Promise<{ base: Base; cerrar: () => Promise<unknown> }>;

export const BASES: [string, Crear][] = [
  ['en memoria', async (datos) => ({ base: enMemoria(datos), cerrar: async () => {} })],
  ...(url ? [['en MongoDB', async (datos: Datos) => {
    const completa = `${url}/husmow_prueba_${randomUUID().slice(0, 8)}`;
    const c = await conectar(completa);
    await c.cargar(datos);
    return {
      base: c.base,
      cerrar: async () => {
        await c.cerrar();
        const cliente = await new MongoClient(completa).connect();
        await cliente.db().dropDatabase();
        await cliente.close();
      },
    };
  }] as [string, Crear]] : []),
];
