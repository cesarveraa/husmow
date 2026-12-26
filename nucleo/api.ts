import type { Base, Filtro } from './base.ts';
import { ESPECIES } from './catalogo.ts';
import { buscarCoincidencias, comparar, MINIMO, type Comparable } from './coincidencias.ts';
import { aFecha } from './fechas.ts';
import type {
  Aviso, Charla, Clase, Comentario, ComentarioVisto, Conversacion, Detalle, EnMuro, FichaMascota, Mascota, Mensaje,
  Notificacion, NotificacionVista, Parecida, Perfil, Persona, Publicacion, Punto, Resumen, Yo,
} from './tipos.ts';
import * as v from './validar.ts';
import { Falla, type Cuerpo } from './validar.ts';

/**
 * Las reglas de Husmow. No saben dónde corren: en el servidor usan MongoDB, y en la
 * demostración en línea corren dentro del navegador con los datos en memoria.
 */
export interface Entorno {
  bd: Base;
  /** Avisa a una persona conectada que algo suyo cambió. */
  avisar(persona: string, evento: Evento): void;
  /** Recibe una imagen y devuelve la dirección con la que queda guardada. */
  guardarFoto(imagen: string): Promise<string>;
  /** Solo se aceptan direcciones que dio `guardarFoto`. */
  fotoValida(direccion: string): boolean;
  cifrar(clave: string): Promise<string>;
  comparar(clave: string, cifrada: string): Promise<boolean>;
}

export type Evento = { clase: 'mensaje'; charla: string } | { clase: 'notificacion' };

export interface Pedido {
  metodo: string;
  /** Sin el prefijo `/api`. */
  ruta: string;
  consulta?: Record<string, string>;
  cuerpo?: unknown;
  /** Quién lo pide, si tiene la sesión abierta. */
  sesion?: string;
}

export interface Respuesta {
  estado: number;
  datos?: unknown;
  /** Con un id se abre la sesión de esa persona; con `null` se cierra. */
  sesion?: string | null;
}

interface Contexto extends Entorno {
  p: string[];
  consulta: Record<string, string>;
  cuerpo: Cuerpo;
  yo: Persona;
}
/** Igual, pero sin garantía de que haya alguien con la sesión abierta. */
type Abierto = Omit<Contexto, 'yo'> & { yo: Persona | null };

const PAGINA = 20;
const nuevo = () => crypto.randomUUID();
const ahora = () => new Date().toISOString();
const noEsta = (que: string) => new Falla(404, `No encontramos ${que}. Puede que se haya borrado.`);
const abre = (sesion: string | null, datos?: unknown) => ({ __sesion: sesion, datos });

// ---------- Lo que se muestra ----------

const resumir = (p: Persona, yo: Persona | null): Resumen => ({
  id: p.id, nombre: p.nombre, apellido: p.apellido, zona: p.zona, ocupacion: p.ocupacion, foto: p.foto, seguida: yo?.sigue.includes(p.id) ?? false,
});

async function personasDe(bd: Base, ids: string[], yo: Persona | null) {
  const lista = await bd.personas.buscar({ id: { en: [...new Set(ids)] } });
  return new Map(lista.map((p) => [p.id, resumir(p, yo)]));
}

async function cuentas(bd: Base, p: Persona) {
  const suyas = await bd.publicaciones.buscar({ autorId: p.id });
  return {
    siguiendo: p.sigue.length,
    seguidores: await bd.personas.contar({ sigue: p.id }),
    vistas: p.visitas.length,
    reacciones: suyas.reduce((n, x) => n + x.meGusta.length, 0),
  };
}

const sinLeer = (bd: Base, c: Conversacion, yo: string) =>
  bd.mensajes.buscar({ conversacionId: c.id, creado: { despues: c.leido[yo] ?? '' } }).then((l) => l.filter((m) => m.autorId !== yo).length);

async function verme(bd: Base, yo: Persona): Promise<Yo> {
  const charlas = await bd.conversaciones.buscar({ miembros: yo.id }, { orden: 'ultimo' });
  const nuevos = await Promise.all(charlas.map((c) => sinLeer(bd, c, yo.id)));
  return {
    ...resumir(yo, null), correo: yo.correo, ...await cuentas(bd, yo),
    mensajesNuevos: nuevos.filter(Boolean).length,
    notificacionesNuevas: await bd.notificaciones.contar({ para: yo.id, leida: false }),
  };
}

async function enMuro(bd: Base, lista: Publicacion[], yo: Persona | null): Promise<EnMuro[]> {
  const ids = lista.map((x) => x.id);
  const [autores, mascotas, comentarios] = await Promise.all([
    personasDe(bd, lista.map((x) => x.autorId), yo),
    bd.mascotas.buscar({ id: { en: lista.flatMap((x) => x.mascotaId ?? []) } }),
    bd.comentarios.buscar({ publicacionId: { en: ids } }),
  ]);
  return lista.flatMap(({ autorId, meGusta, aviso, mascotaId, ...resto }) => {
    const autor = autores.get(autorId);
    if (!autor) return [];
    const m = mascotas.find((x) => x.id === mascotaId);
    return [{
      ...resto, autor,
      mascota: m && { id: m.id, nombre: m.nombre, foto: m.foto, especie: m.especie },
      meGusta: meGusta.length,
      conMeGusta: Boolean(yo && meGusta.includes(yo.id)),
      comentarios: comentarios.filter((c) => c.publicacionId === resto.id).length,
      aviso: aviso && { ...aviso, atentos: aviso.atentos.length, conAtento: Boolean(yo && aviso.atentos.includes(yo.id)) },
    }];
  });
}

// ---------- Parecidos ----------

type ParaComparar = Comparable & { publicacion: Publicacion };

async function comparables(bd: Base, lista: Publicacion[]): Promise<ParaComparar[]> {
  const comentarios = await bd.comentarios.buscar({ publicacionId: { en: lista.map((x) => x.id) }, punto: { hay: true } });
  return lista.map((publicacion) => ({
    ...publicacion.aviso!, publicacion,
    vistas: comentarios.filter((c) => c.publicacionId === publicacion.id).map((c) => c.punto as Punto),
  }));
}

/** Los avisos del otro tipo y de la misma especie que siguen abiertos. */
async function contrarios(bd: Base, a: Aviso): Promise<ParaComparar[]> {
  const lista = await bd.publicaciones.buscar({
    'aviso.tipo': a.tipo === 'perdida' ? 'encontrada' : 'perdida', 'aviso.especie': a.especie, 'aviso.reunida': { hay: false },
  });
  return comparables(bd, lista);
}

// ---------- Avisos a las personas ----------

async function notificar(c: Contexto, para: string, clase: Clase, publicacionId?: string) {
  if (para === c.yo.id) return;
  // Un «me gusta» que se quita y se vuelve a poner no avisa dos veces.
  if (clase === 'me gusta' || clase === 'sigue') {
    await c.bd.notificaciones.borrar({ para, de: c.yo.id, clase, ...(publicacionId && { publicacionId }) });
  }
  await c.bd.notificaciones.insertar({ id: nuevo(), para, de: c.yo.id, clase, publicacionId, leida: false, creado: ahora() });
  c.avisar(para, { clase: 'notificacion' });
}

const TITULOS: Record<Clase, (quien: string, mascota: string) => string> = {
  'me gusta': (q) => `A ${q} le gusta tu publicación`,
  comentario: (q, m) => (m ? `${q} comentó en el aviso de ${m}` : `${q} comentó tu publicación`),
  vista: (q, m) => `${q} vio a ${m}`,
  sigue: (q) => `${q} empezó a seguirte`,
  parecida: (q) => `${q} publicó un aviso que se parece al tuyo`,
  reunida: (_, m) => `${m[0].toUpperCase()}${m.slice(1)} ya está en casa`,
};

// ---------- Lo que se pide seguido ----------

async function laPublicacion(c: Abierto, id = c.p[0]) {
  const x = await c.bd.publicaciones.uno({ id });
  if (!x) throw noEsta('esa publicación');
  return x;
}

async function mia(c: Contexto) {
  const x = await laPublicacion(c);
  if (x.autorId !== c.yo.id) throw new Falla(403, 'Solo puede hacerlo quien la publicó.');
  return x;
}

async function miMascota(c: Contexto, id = c.p[0]) {
  const m = await c.bd.mascotas.uno({ id });
  if (!m) throw noEsta('esa mascota');
  if (m.duenoId !== c.yo.id) throw new Falla(403, 'Solo puede hacerlo su familia.');
  return m;
}

function foto(c: Contexto, campo = 'foto'): string | undefined {
  const f = c.cuerpo[campo];
  if (f === undefined || f === null || f === '') return undefined;
  if (typeof f !== 'string' || !c.fotoValida(f)) throw new Falla(400, 'Vuelve a subir la foto.');
  return f;
}

function leerMascota(c: Contexto) {
  const { cuerpo } = c;
  return {
    nombre: v.texto(cuerpo, 'nombre', 'el nombre', { max: 40 }), raza: v.texto(cuerpo, 'raza', 'la raza', { max: 40, falta: false }),
    nacio: v.nacio(cuerpo), descripcion: v.texto(cuerpo, 'descripcion', 'la descripción', { max: 600, falta: false }), foto: foto(c), ...v.senas(cuerpo),
  };
}

function leerPersona(cuerpo: Cuerpo) {
  return {
    nombre: v.texto(cuerpo, 'nombre', 'tu nombre', { max: 40 }), apellido: v.texto(cuerpo, 'apellido', 'tu apellido', { max: 40 }),
    zona: v.zona(cuerpo), ocupacion: v.texto(cuerpo, 'ocupacion', 'tu ocupación', { max: 60, falta: false }),
  };
}

function leerAviso(cuerpo: Cuerpo): Aviso {
  const { tipo } = cuerpo;
  if (tipo !== 'perdida' && tipo !== 'encontrada') throw new Falla(400, 'Di si se perdió o si la encontraste.');
  return {
    tipo, ...v.senas(cuerpo), fecha: v.fecha(cuerpo), zona: v.zona(cuerpo), punto: v.punto(cuerpo.punto), atentos: [],
    nombre: v.texto(cuerpo, 'nombre', 'el nombre', { max: 40, falta: tipo === 'perdida' }),
    contacto: v.texto(cuerpo, 'contacto', 'un contacto', { max: 60 }),
  };
}

/** Pone o saca a quien pide de una lista de la publicación. */
async function alternar(c: Contexto, id: string, campo: string, esta: boolean) {
  await c.bd.publicaciones.cambiar({ id }, { [esta ? 'sacarDe' : 'agregarA']: { [campo]: c.yo.id } });
  return !esta;
}

async function miCharla(c: Contexto) {
  const x = await c.bd.conversaciones.uno({ id: c.p[0], miembros: c.yo.id });
  if (!x) throw noEsta('esa conversación');
  return x;
}

async function verCharla(c: Contexto, x: Conversacion): Promise<Charla | null> {
  const otro = x.miembros.find((m) => m !== c.yo.id)!;
  const [con, [ultimo], nuevos] = await Promise.all([
    c.bd.personas.uno({ id: otro }), c.bd.mensajes.buscar({ conversacionId: x.id }, { limite: 1 }), sinLeer(c.bd, x, c.yo.id),
  ]);
  return con && { id: x.id, con: resumir(con, c.yo), ultimo: ultimo && { texto: ultimo.texto, creado: ultimo.creado, autorId: ultimo.autorId }, nuevos };
}

const simple = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

// ---------- Las rutas ----------

type Accion<C> = (c: C) => Promise<unknown>;
interface Ruta { metodo: string; patron: RegExp; abierta: boolean; accion: Accion<Contexto> }
const rutas: Ruta[] = [];

function agregar(donde: string, abierta: boolean, accion: Accion<Contexto>) {
  const [metodo, ruta] = donde.split(' ');
  rutas.push({ metodo, patron: new RegExp(`^${ruta.replaceAll(':id', '([^/]+)')}$`), abierta, accion });
}
/** Hace falta tener la sesión abierta. */
const ruta = (donde: string, accion: Accion<Contexto>) => agregar(donde, false, accion);
/** Se puede pedir sin cuenta. */
const publica = (donde: string, accion: Accion<Abierto>) => agregar(donde, true, accion as Accion<Contexto>);

publica('POST /registro', async ({ bd, cuerpo, cifrar }) => {
  const persona: Persona = {
    id: nuevo(), ...leerPersona(cuerpo), correo: v.correo(cuerpo), clave: await cifrar(v.clave(cuerpo)), sigue: [], visitas: [], creado: ahora(),
  };
  if (!await bd.personas.insertar(persona)) throw new Falla(409, 'Ya hay una cuenta con ese correo.');
  return abre(persona.id, await verme(bd, persona));
});

publica('POST /entrar', async ({ bd, cuerpo, comparar: coincide }) => {
  const persona = await bd.personas.uno({ correo: v.correo(cuerpo) });
  const clave = typeof cuerpo.clave === 'string' ? cuerpo.clave.slice(0, 200) : '';
  // Se compara aunque no exista la cuenta, para que tarde lo mismo en los dos casos.
  const bien = await coincide(clave, persona?.clave ?? '');
  if (!persona || !bien) throw new Falla(401, 'El correo o la contraseña no coinciden.');
  return abre(persona.id, await verme(bd, persona));
});

publica('POST /salir', async () => abre(null));
publica('GET /yo', async ({ bd, yo }) => (yo ? verme(bd, yo) : null));

ruta('PUT /yo', async (c) => {
  const persona = await c.bd.personas.cambiar({ id: c.yo.id }, { poner: { ...leerPersona(c.cuerpo), foto: foto(c) } });
  return verme(c.bd, persona!);
});

ruta('PUT /yo/clave', async ({ bd, yo, cuerpo, cifrar, comparar: coincide }) => {
  if (!await coincide(String(cuerpo.actual ?? ''), yo.clave)) throw new Falla(400, 'La contraseña actual no es esa.');
  await bd.personas.cambiar({ id: yo.id }, { poner: { clave: await cifrar(v.clave(cuerpo, 'nueva')) } });
});

ruta('POST /fotos', async ({ cuerpo, guardarFoto }) => {
  if (typeof cuerpo.imagen !== 'string') throw new Falla(400, 'Falta la foto.');
  return { foto: await guardarFoto(cuerpo.imagen) };
});

// Personas

ruta('GET /personas', async ({ bd, yo, consulta }) => {
  const busca = simple(consulta.buscar ?? '').trim();
  if (!busca) return [];
  return (await bd.personas.buscar()).filter((p) => p.id !== yo.id && simple(`${p.nombre} ${p.apellido}`).includes(busca)).slice(0, 8).map((p) => resumir(p, yo));
});

ruta('GET /sugeridas', async ({ bd, yo }) => (await bd.personas.buscar())
  .filter((p) => p.id !== yo.id && !yo.sigue.includes(p.id))
  .sort((a, b) => Number(b.zona === yo.zona) - Number(a.zona === yo.zona)).slice(0, 5).map((p) => resumir(p, yo)));

ruta('GET /siguiendo', async ({ bd, yo }) => (await bd.personas.buscar({ id: { en: yo.sigue } })).map((p) => resumir(p, yo)));

ruta('GET /personas/:id', async ({ bd, yo, p }): Promise<Perfil> => {
  let persona = await bd.personas.uno({ id: p[0] });
  if (!persona) throw noEsta('a esa persona');
  if (persona.id !== yo.id && !persona.visitas.includes(yo.id)) {
    persona = (await bd.personas.cambiar({ id: persona.id }, { agregarA: { visitas: yo.id } }))!;
  }
  return { ...resumir(persona, yo), ...await cuentas(bd, persona), mascotas: await bd.mascotas.buscar({ duenoId: persona.id }) };
});

ruta('POST /personas/:id/seguir', async (c) => {
  const [id] = c.p;
  if (id === c.yo.id) throw new Falla(400, 'No puedes seguirte.');
  if (!await c.bd.personas.uno({ id })) throw noEsta('a esa persona');
  const seguia = c.yo.sigue.includes(id);
  await c.bd.personas.cambiar({ id: c.yo.id }, { [seguia ? 'sacarDe' : 'agregarA']: { sigue: id } });
  if (!seguia) await notificar(c, id, 'sigue');
  return { seguida: !seguia };
});

// Mascotas

ruta('GET /mascotas', async ({ bd, yo }) => bd.mascotas.buscar({ duenoId: yo.id }));

ruta('GET /mascotas/:id', async ({ bd, yo, p }): Promise<FichaMascota> => {
  const m = await bd.mascotas.uno({ id: p[0] });
  const dueno = m && await bd.personas.uno({ id: m.duenoId });
  if (!m || !dueno) throw noEsta('esa mascota');
  return { ...m, dueno: resumir(dueno, yo) };
});

ruta('POST /mascotas', async (c) => {
  const mascota: Mascota = { id: nuevo(), duenoId: c.yo.id, ...leerMascota(c), creado: ahora() };
  await c.bd.mascotas.insertar(mascota);
  return mascota;
});

ruta('PUT /mascotas/:id', async (c) => {
  const { id } = await miMascota(c);
  return c.bd.mascotas.cambiar({ id }, { poner: leerMascota(c) });
});

ruta('DELETE /mascotas/:id', async (c) => {
  const { id } = await miMascota(c);
  await c.bd.mascotas.borrar({ id });
  await c.bd.publicaciones.cambiarTodos({ mascotaId: id }, { quitar: ['mascotaId'] });
});

// Publicaciones

publica('GET /publicaciones', async ({ bd, yo, consulta: q }) => {
  const filtro: Filtro = {};
  if (q.de) filtro.autorId = q.de;
  if (q.mascota) filtro.mascotaId = q.mascota;
  if (q.siguiendo && yo) filtro.autorId = { en: [yo.id, ...yo.sigue] };
  if (q.antes) filtro.creado = { antes: q.antes };
  if (q.tipo === 'reunida') filtro['aviso.reunida'] = { hay: true };
  else if (q.tipo) Object.assign(filtro, { 'aviso.tipo': q.tipo, 'aviso.reunida': { hay: false } });
  if (q.especie) filtro['aviso.especie'] = q.especie;
  if (q.zona) filtro['aviso.zona'] = q.zona;
  const lista = await bd.publicaciones.buscar(filtro, { limite: PAGINA + 1 });
  return { publicaciones: await enMuro(bd, lista.slice(0, PAGINA), yo), hayMas: lista.length > PAGINA };
});

/** Todos los avisos abiertos, para el mapa. */
publica('GET /avisos', async ({ bd, yo }) => enMuro(bd, await bd.publicaciones.buscar({ 'aviso.tipo': { en: ['perdida', 'encontrada'] }, 'aviso.reunida': { hay: false } }), yo));

ruta('POST /publicaciones', async (c) => {
  const { bd, yo, cuerpo } = c;
  const aviso = cuerpo.aviso ? leerAviso(cuerpo.aviso as Cuerpo) : undefined;
  const fotos = Array.isArray(cuerpo.fotos) ? cuerpo.fotos : [];
  if (fotos.length > 4 || !fotos.every((f) => typeof f === 'string' && c.fotoValida(f))) throw new Falla(400, 'Son hasta cuatro fotos.');
  const texto = v.texto(cuerpo, 'texto', aviso ? 'la descripción' : 'el texto', { max: 2000, falta: fotos.length === 0 || Boolean(aviso) });
  const mascotaId = cuerpo.mascotaId ? (await miMascota(c, String(cuerpo.mascotaId))).id : undefined;
  const publicacion: Publicacion = { id: nuevo(), autorId: yo.id, mascotaId, texto, fotos: fotos as string[], meGusta: [], aviso, creado: ahora() };
  await bd.publicaciones.insertar(publicacion);
  if (aviso) {
    // Si alguien espera a una mascota así, se entera ahora y no cuando vuelva a entrar.
    for (const otro of await contrarios(bd, aviso)) {
      const r = comparar({ ...aviso, vistas: [] }, otro);
      if (r && r.puntos >= MINIMO && otro.publicacion.autorId !== yo.id) await notificar(c, otro.publicacion.autorId, 'parecida', publicacion.id);
    }
  }
  return (await enMuro(bd, [publicacion], yo))[0];
});

publica('GET /publicaciones/:id', async (c): Promise<Detalle> => {
  const { bd, yo } = c;
  const x = await laPublicacion(c);
  const comentarios = (await bd.comentarios.buscar({ publicacionId: x.id })).reverse();
  const autores = await personasDe(bd, comentarios.map((k) => k.autorId), yo);
  let parecidas: Parecida[] = [];
  if (x.aviso && !x.aviso.reunida) {
    const [propio] = await comparables(bd, [x]);
    const lista = buscarCoincidencias(propio, await contrarios(bd, x.aviso));
    const vistas = await enMuro(bd, lista.map((p) => p.aviso.publicacion), yo);
    parecidas = lista.flatMap(({ aviso, puntos, motivos }) => {
      const publicacion = vistas.find((e) => e.id === aviso.publicacion.id);
      return publicacion ? [{ publicacion, puntos, motivos }] : [];
    });
  }
  return {
    publicacion: (await enMuro(bd, [x], yo))[0],
    comentarios: comentarios.flatMap(({ autorId, publicacionId: _, ...k }): ComentarioVisto[] => {
      const autor = autores.get(autorId);
      return autor ? [{ ...k, autor }] : [];
    }),
    parecidas,
  };
});

ruta('DELETE /publicaciones/:id', async (c) => {
  const { id } = await mia(c);
  await c.bd.publicaciones.borrar({ id });
  await c.bd.comentarios.borrar({ publicacionId: id });
  await c.bd.notificaciones.borrar({ publicacionId: id });
});

ruta('POST /publicaciones/:id/megusta', async (c) => {
  const x = await laPublicacion(c);
  const puesto = await alternar(c, x.id, 'meGusta', x.meGusta.includes(c.yo.id));
  if (puesto) await notificar(c, x.autorId, 'me gusta', x.id);
  return { conMeGusta: puesto };
});

ruta('POST /publicaciones/:id/atento', async (c) => {
  const x = await laPublicacion(c);
  if (!x.aviso || x.aviso.reunida) throw new Falla(400, 'Ese aviso ya no está abierto.');
  return { conAtento: await alternar(c, x.id, 'aviso.atentos', x.aviso.atentos.includes(c.yo.id)) };
});

ruta('POST /publicaciones/:id/reunida', async (c) => {
  const x = await mia(c);
  if (!x.aviso || x.aviso.reunida) throw new Falla(400, 'Ese aviso ya no está abierto.');
  const historia = v.texto(c.cuerpo, 'historia', 'la historia', { max: 600, falta: false });
  const nueva = await c.bd.publicaciones.cambiar({ id: x.id }, { poner: { 'aviso.reunida': aFecha(new Date()), ...(historia && { 'aviso.historia': historia }) } });
  const ayudaron = (await c.bd.comentarios.buscar({ publicacionId: x.id })).map((k) => k.autorId);
  for (const id of new Set([...x.aviso.atentos, ...ayudaron])) await notificar(c, id, 'reunida', x.id);
  return (await enMuro(c.bd, [nueva!], c.yo))[0];
});

ruta('POST /publicaciones/:id/comentarios', async (c) => {
  const x = await laPublicacion(c);
  const { cuerpo } = c;
  const vista = cuerpo.punto !== undefined;
  if (vista && (x.aviso?.tipo !== 'perdida' || x.aviso.reunida)) throw new Falla(400, 'Solo se marca el lugar en los avisos de mascotas que se siguen buscando.');
  const comentario: Comentario = {
    id: nuevo(), publicacionId: x.id, autorId: c.yo.id, texto: v.texto(cuerpo, 'texto', 'el comentario', { max: 600 }), creado: ahora(),
    ...(vista && { zona: v.zona(cuerpo), punto: v.punto(cuerpo.punto) }),
  };
  await c.bd.comentarios.insertar(comentario);
  await notificar(c, x.autorId, vista ? 'vista' : 'comentario', x.id);
  return { id: comentario.id };
});

ruta('DELETE /comentarios/:id', async (c) => {
  const k = await c.bd.comentarios.uno({ id: c.p[0] });
  if (!k) throw noEsta('ese comentario');
  if (k.autorId !== c.yo.id && (await c.bd.publicaciones.uno({ id: k.publicacionId }))?.autorId !== c.yo.id) throw new Falla(403, 'Solo puede borrarlo quien lo escribió.');
  await c.bd.comentarios.borrar({ id: k.id });
});

// Mensajes

ruta('GET /conversaciones', async (c) => {
  const lista = await c.bd.conversaciones.buscar({ miembros: c.yo.id }, { orden: 'ultimo' });
  return (await Promise.all(lista.map((x) => verCharla(c, x)))).filter(Boolean);
});

ruta('POST /conversaciones', async (c) => {
  const con = String(c.cuerpo.con ?? '');
  if (con === c.yo.id || !await c.bd.personas.uno({ id: con })) throw noEsta('a esa persona');
  const miembros = [c.yo.id, con].sort();
  const id = miembros.join('_');
  // Si ya existía, `insertar` no hace nada y se sigue en la misma.
  await c.bd.conversaciones.insertar({ id, miembros, ultimo: ahora(), leido: {} });
  return verCharla(c, (await c.bd.conversaciones.uno({ id }))!);
});

ruta('GET /conversaciones/:id/mensajes', async (c) => {
  const x = await miCharla(c);
  const mensajes = (await c.bd.mensajes.buscar({ conversacionId: x.id }, { limite: 200 })).reverse();
  const ultimo = mensajes.at(-1);
  if (ultimo && ultimo.creado > (x.leido[c.yo.id] ?? '')) await c.bd.conversaciones.cambiar({ id: x.id }, { poner: { [`leido.${c.yo.id}`]: ultimo.creado } });
  const con = await c.bd.personas.uno({ id: x.miembros.find((m) => m !== c.yo.id)! });
  if (!con) throw noEsta('a esa persona');
  return { con: resumir(con, c.yo), mensajes };
});

ruta('POST /conversaciones/:id/mensajes', async (c): Promise<Mensaje> => {
  const x = await miCharla(c);
  const mensaje = { id: nuevo(), conversacionId: x.id, autorId: c.yo.id, texto: v.texto(c.cuerpo, 'texto', 'el mensaje', { max: 2000 }), creado: ahora() };
  await c.bd.mensajes.insertar(mensaje);
  await c.bd.conversaciones.cambiar({ id: x.id }, { poner: { ultimo: mensaje.creado } });
  for (const m of x.miembros) c.avisar(m, { clase: 'mensaje', charla: x.id });
  return mensaje;
});

// Notificaciones

ruta('GET /notificaciones', async ({ bd, yo }): Promise<NotificacionVista[]> => {
  const lista: Notificacion[] = await bd.notificaciones.buscar({ para: yo.id }, { limite: 30 });
  const personas = await personasDe(bd, lista.map((n) => n.de), yo);
  const publicaciones = await bd.publicaciones.buscar({ id: { en: lista.flatMap((n) => n.publicacionId ?? []) } });
  return lista.flatMap(({ de, para: _, ...n }) => {
    const persona = personas.get(de);
    const x = publicaciones.find((k) => k.id === n.publicacionId);
    if (!persona) return [];
    const mascota = x?.aviso ? x.aviso.nombre || `un ${ESPECIES[x.aviso.especie].toLowerCase()}` : '';
    return [{ ...n, de: persona, titulo: TITULOS[n.clase](persona.nombre, mascota) }];
  });
});

ruta('POST /notificaciones/leidas', async ({ bd, yo }) => bd.notificaciones.cambiarTodos({ para: yo.id, leida: false }, { poner: { leida: true } }));

// ---------- Entrada ----------

export async function atender(entorno: Entorno, pedido: Pedido): Promise<Respuesta> {
  try {
    const encontrada = rutas.flatMap((r) => {
      const m = r.metodo === pedido.metodo && r.patron.exec(pedido.ruta);
      return m ? [{ r, p: m.slice(1) }] : [];
    })[0];
    if (!encontrada) throw new Falla(404, 'Esa dirección no existe.');
    const yo = pedido.sesion ? await entorno.bd.personas.uno({ id: pedido.sesion }) : null;
    if (!yo && !encontrada.r.abierta) throw new Falla(401, 'Entra con tu cuenta para seguir.');
    const { cuerpo } = pedido;
    const datos = await encontrada.r.accion({
      ...entorno, p: encontrada.p, consulta: pedido.consulta ?? {}, yo: yo as Persona,
      cuerpo: cuerpo && typeof cuerpo === 'object' && !Array.isArray(cuerpo) ? cuerpo as Cuerpo : {},
    });
    if (datos && typeof datos === 'object' && '__sesion' in datos) {
      const { __sesion, datos: d } = datos as ReturnType<typeof abre>;
      return { estado: d ? 200 : 204, datos: d, sesion: __sesion };
    }
    return datos === undefined ? { estado: 204 } : { estado: 200, datos };
  } catch (e) {
    if (e instanceof Falla) return { estado: e.estado, datos: { error: e.message } };
    throw e;
  }
}
