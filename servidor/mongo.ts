import { MongoClient, MongoServerError, type Collection, type Document, type Filter, type UpdateFilter } from 'mongodb';
import { UNICOS, vacia, type Base, type Cambio, type Coleccion, type Datos, type Filtro } from '../nucleo/base.ts';

const INDICES: Partial<Record<keyof Base, Record<string, 1 | -1>[]>> = {
  personas: [{ sigue: 1 }],
  mascotas: [{ duenoId: 1 }],
  publicaciones: [{ creado: -1 }, { autorId: 1, creado: -1 }, { 'aviso.especie': 1, 'aviso.tipo': 1 }],
  comentarios: [{ publicacionId: 1, creado: 1 }],
  conversaciones: [{ miembros: 1, ultimo: -1 }],
  mensajes: [{ conversacionId: 1, creado: -1 }],
  notificaciones: [{ para: 1, creado: -1 }],
};

function aMongo(filtro: Filtro): Filter<Document> {
  return Object.fromEntries(Object.entries(filtro).map(([campo, pide]) => {
    if (typeof pide !== 'object') return [campo, pide];
    if ('en' in pide) return [campo, { $in: pide.en }];
    if ('hay' in pide) return [campo, { $exists: pide.hay }];
    return [campo, 'antes' in pide ? { $lt: pide.antes } : { $gt: pide.despues }];
  }));
}

function cambioAMongo({ poner = {}, quitar = [], agregarA, sacarDe }: Cambio): UpdateFilter<Document> {
  const puestos = Object.entries(poner).filter(([, v]) => v !== undefined);
  const quitados = [...quitar, ...Object.keys(poner).filter((k) => poner[k] === undefined)];
  return {
    ...(puestos.length && { $set: Object.fromEntries(puestos) }),
    ...(quitados.length && { $unset: Object.fromEntries(quitados.map((k) => [k, ''])) }),
    ...(agregarA && { $addToSet: agregarA }),
    ...(sacarDe && { $pull: sacarDe }),
  } as UpdateFilter<Document>;
}

const SIN_ID = { projection: { _id: 0 } };

function coleccion<T extends { id: string }>(c: Collection<Document>): Coleccion<T> {
  return {
    async buscar(filtro = {}, { limite = 0, orden = 'creado' } = {}) {
      return await c.find(aMongo(filtro), SIN_ID).sort({ [orden]: -1, id: -1 }).limit(limite).toArray() as unknown as T[];
    },
    async uno(filtro) { return await c.findOne(aMongo(filtro), SIN_ID) as T | null; },
    contar: (filtro) => c.countDocuments(aMongo(filtro)),
    async insertar(dato) {
      try {
        await c.insertOne({ _id: dato.id as never, ...dato });
        return true;
      } catch (e) {
        if (e instanceof MongoServerError && e.code === 11000) return false;
        throw e;
      }
    },
    async cambiar(filtro, cambio) {
      return await c.findOneAndUpdate(aMongo(filtro), cambioAMongo(cambio), { ...SIN_ID, returnDocument: 'after' }) as T | null;
    },
    async cambiarTodos(filtro, cambio) { await c.updateMany(aMongo(filtro), cambioAMongo(cambio)); },
    async borrar(filtro) { return (await c.deleteMany(aMongo(filtro))).deletedCount; },
  };
}

export async function conectar(url: string) {
  const cliente = await new MongoClient(url, { ignoreUndefined: true, serverSelectionTimeoutMS: 20_000 }).connect();
  const db = cliente.db();
  const nombres = Object.keys(vacia()) as (keyof Base)[];
  for (const n of nombres) {
    const unico = UNICOS[n];
    if (unico) await db.collection(n).createIndex({ [unico]: 1 }, { unique: true });
    for (const i of INDICES[n] ?? []) await db.collection(n).createIndex(i);
  }
  return {
    base: Object.fromEntries(nombres.map((n) => [n, coleccion(db.collection(n))])) as unknown as Base,
    /** Carga datos en una base vacía. */
    async cargar(datos: Datos) {
      for (const n of nombres) {
        if (datos[n].length) await db.collection(n).insertMany(datos[n].map((d) => ({ _id: d.id as never, ...d })));
      }
    },
    cerrar: () => cliente.close(),
  };
}
