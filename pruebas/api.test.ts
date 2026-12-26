import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { atender, type Entorno, type Evento } from '../nucleo/api.ts';
import type { Base } from '../nucleo/base.ts';
import { crearEjemplos } from '../nucleo/ejemplos.ts';
import { haceDias } from '../nucleo/fechas.ts';
import type { Charla, Detalle, EnMuro, FichaMascota, Mensaje, NotificacionVista, Perfil, Resumen, Yo } from '../nucleo/tipos.ts';
import { BASES } from './bases.ts';

const SENAS = { especie: 'perro', color: 'canela', color2: 'blanco', patron: 'pecho', orejas: 'caidas', tamano: 'mediano', sexo: 'macho' };
const AVISO = { tipo: 'perdida', nombre: 'Rayo', ...SENAS, fecha: haceDias(1), zona: 'Obrajes', punto: { lat: -16.527, lng: -68.108 }, contacto: 'Carla' };

describe.each(BASES)('API %s', (_, crear) => {
  let base: Base;
  let cerrar: () => Promise<unknown>;
  let eventos: [string, Evento][];

  beforeEach(async () => {
    ({ base, cerrar } = await crear(crearEjemplos('cifrada:husmow2023')));
    eventos = [];
  });
  afterEach(() => cerrar());

  async function pedir<T = { error: string }>(sesion: string | undefined, que: string, cuerpo?: unknown, consulta?: Record<string, string>) {
    const [metodo, ruta] = que.split(' ');
    const entorno: Entorno = {
      bd: base, avisar: (p, e) => { eventos.push([p, e]); }, guardarFoto: async () => './subidas/a.jpg', fotoValida: (f) => f.startsWith('./'),
      cifrar: async (c) => `cifrada:${c}`, comparar: async (c, g) => g === `cifrada:${c}`,
    };
    const r = await atender(entorno, { metodo, ruta, cuerpo, consulta, sesion });
    return { ...r, datos: r.datos as T };
  }
  const muro = async (sesion?: string, consulta?: Record<string, string>) => (await pedir<{ publicaciones: EnMuro[]; hayMas: boolean }>(sesion, 'GET /publicaciones', undefined, consulta)).datos;

  describe('cuentas', () => {
    const persona = { nombre: 'Sara', apellido: 'Lima', correo: 'Sara@Example.com', clave: 'una clave larga', zona: 'Calacoto', ocupacion: '' };

    it('registra, entra y no muestra la clave', async () => {
      const r = await pedir<Yo>(undefined, 'POST /registro', persona);
      expect(r).toMatchObject({ estado: 200, datos: { nombre: 'Sara', correo: 'sara@example.com' } });
      expect(r.sesion).toBe(r.datos.id);
      expect(JSON.stringify(r)).not.toContain('cifrada');
      expect((await pedir(undefined, 'POST /entrar', { correo: 'SARA@example.com', clave: persona.clave })).sesion).toBe(r.datos.id);
    });

    it('no repite correos ni acepta datos incompletos', async () => {
      expect((await pedir(undefined, 'POST /registro', { ...persona, correo: 'ANA@example.com' })).estado).toBe(409);
      for (const mal of [{ correo: 'ana' }, { clave: 'corta' }, { nombre: ' ' }, { zona: 'toString' }, { correo: { $gt: '' } }, { nombre: 'x'.repeat(41) }]) {
        expect((await pedir(undefined, 'POST /registro', { ...persona, ...mal })).estado, JSON.stringify(mal)).toBe(400);
      }
    });

    it('da la misma respuesta si falla el correo o la clave', async () => {
      const a = await pedir(undefined, 'POST /entrar', { correo: 'ana@example.com', clave: 'otra' });
      const b = await pedir(undefined, 'POST /entrar', { correo: 'nadie@example.com', clave: 'otra' });
      expect(a).toEqual(b);
      expect(a.estado).toBe(401);
    });

    it('cambia el perfil y la clave', async () => {
      const r = await pedir<Yo>('ana', 'PUT /yo', { nombre: 'Ana', apellido: 'Q.', zona: 'Irpavi', ocupacion: '', foto: './subidas/a.jpg' });
      expect(r.datos).toMatchObject({ apellido: 'Q.', zona: 'Irpavi', foto: './subidas/a.jpg' });
      expect((await pedir<Yo>('ana', 'PUT /yo', { nombre: 'Ana', apellido: 'Q.', zona: 'Irpavi' })).datos.foto).toBeUndefined();
      expect((await pedir('ana', 'PUT /yo/clave', { actual: 'no es', nueva: 'otra clave' })).estado).toBe(400);
      expect((await pedir('ana', 'PUT /yo/clave', { actual: 'husmow2023', nueva: 'otra clave' })).estado).toBe(204);
      expect((await pedir(undefined, 'POST /entrar', { correo: 'ana@example.com', clave: 'otra clave' })).estado).toBe(200);
    });

    it('sin sesión se puede mirar, pero no participar', async () => {
      expect((await muro()).publicaciones.length).toBeGreaterThan(5);
      expect((await pedir(undefined, 'GET /publicaciones/aviso-toby')).estado).toBe(200);
      expect((await pedir<null>(undefined, 'GET /yo')).datos).toBeNull();
      for (const que of ['POST /publicaciones', 'POST /publicaciones/aviso-toby/megusta', 'POST /fotos', 'GET /conversaciones', 'GET /personas/ana', 'GET /notificaciones', 'PUT /yo']) {
        expect((await pedir(undefined, que, {})).estado, que).toBe(401);
      }
      expect((await pedir('borrado', 'GET /conversaciones')).estado).toBe(401);
      expect((await pedir('ana', 'GET /nada')).estado).toBe(404);
    });
  });

  describe('personas', () => {
    it('busca sin importar tildes ni mayúsculas', async () => {
      expect((await pedir<Resumen[]>('ana', 'GET /personas', undefined, { buscar: 'LUCIA ma' })).datos.map((p) => p.id)).toEqual(['lucia']);
      expect((await pedir<Resumen[]>('ana', 'GET /personas', undefined, { buscar: 'quiroga' })).datos).toEqual([]);
    });

    it('cuenta una visita por persona y no las propias', async () => {
      const ver = async (quien: string) => (await pedir<Perfil>(quien, 'GET /personas/ana')).datos;
      const { vistas } = await ver('ana');
      expect((await ver('elena')).vistas).toBe(vistas + 1);
      expect((await ver('elena')).vistas).toBe(vistas + 1);
      expect(await ver('elena')).not.toHaveProperty('correo');
      expect(await ver('elena')).not.toHaveProperty('visitas');
    });

    it('sigue, avisa una vez y deja de seguir', async () => {
      const seguir = () => pedir<{ seguida: boolean }>('elena', 'POST /personas/ana/seguir');
      expect((await seguir()).datos.seguida).toBe(true);
      expect((await pedir<Resumen[]>('elena', 'GET /siguiendo')).datos.map((p) => p.id)).toEqual(['ana']);
      expect((await pedir<Resumen[]>('elena', 'GET /sugeridas')).datos.map((p) => p.id)).not.toContain('ana');
      expect((await seguir()).datos.seguida).toBe(false);
      await seguir();
      const deElena = (await pedir<NotificacionVista[]>('ana', 'GET /notificaciones')).datos.filter((n) => n.de.id === 'elena');
      expect(deElena.map((n) => n.titulo)).toEqual(['Elena empezó a seguirte']);
      expect((await pedir('ana', 'POST /personas/ana/seguir')).estado).toBe(400);
    });
  });

  describe('mascotas', () => {
    const mascota = { nombre: 'Kira', raza: '', nacio: 2022, descripcion: '', ...SENAS };

    it('solo su familia la cambia o la borra', async () => {
      const { datos } = await pedir<FichaMascota>('carla', 'POST /mascotas', mascota);
      const ruta = `/mascotas/${datos.id}`;
      expect((await pedir<FichaMascota>('ana', `GET ${ruta}`)).datos).toMatchObject({ nombre: 'Kira', dueno: { id: 'carla' } });
      expect((await pedir('ana', `PUT ${ruta}`, mascota)).estado).toBe(403);
      expect((await pedir('ana', `DELETE ${ruta}`)).estado).toBe(403);
      expect((await pedir<FichaMascota>('carla', `PUT ${ruta}`, { ...mascota, nombre: 'Kiara', nacio: '' })).datos).toMatchObject({ nombre: 'Kiara' });
      expect((await pedir('carla', `DELETE ${ruta}`)).estado).toBe(204);
      expect((await pedir('carla', `GET ${ruta}`)).estado).toBe(404);
      expect((await pedir('carla', 'POST /mascotas', { ...mascota, color: 'fucsia' })).estado).toBe(400);
      expect((await pedir('carla', 'POST /mascotas', { ...mascota, foto: 'https://otro.sitio/x.jpg' })).estado).toBe(400);
    });

    it('al borrarla, sus publicaciones quedan', async () => {
      await pedir('ana', 'DELETE /mascotas/toby');
      const { datos } = await pedir<Detalle>('ana', 'GET /publicaciones/aviso-toby');
      expect(datos.publicacion.mascota).toBeUndefined();
      expect(datos.publicacion.aviso?.nombre).toBe('Toby');
    });
  });

  describe('publicaciones', () => {
    it('ordena, filtra y pagina el muro', async () => {
      const { publicaciones } = await muro('ana');
      const fechas = publicaciones.map((p) => p.creado);
      expect(fechas).toEqual([...fechas].sort().reverse());
      expect((await muro('ana', { tipo: 'perdida', especie: 'perro' })).publicaciones.map((p) => p.id)).toEqual(['aviso-toby', 'aviso-luna']);
      expect((await muro('ana', { tipo: 'reunida' })).publicaciones.map((p) => p.id)).toEqual(['canela-volvio']);
      expect((await muro('ana', { zona: 'Irpavi' })).publicaciones.map((p) => p.id)).toEqual(['aviso-paco']);
      expect((await muro('ana', { mascota: 'toby' })).publicaciones).toHaveLength(2);
      expect(new Set((await muro('elena', { siguiendo: '1' })).publicaciones.map((p) => p.autor.id))).toEqual(new Set(['elena']));
      for (let i = 0; i < 21; i++) await pedir('elena', 'POST /publicaciones', { texto: `Aviso ${i}` });
      const primera = await muro('ana', { de: 'elena' });
      const segunda = await muro('ana', { de: 'elena', antes: primera.publicaciones.at(-1)!.creado });
      expect([primera.publicaciones.length, primera.hayMas, segunda.hayMas]).toEqual([20, true, false]);
    });

    it('publica un texto y rechaza lo vacío', async () => {
      const { datos } = await pedir<EnMuro>('carla', 'POST /publicaciones', { texto: ' Hola, barrio ' });
      expect(datos).toMatchObject({ texto: 'Hola, barrio', autor: { id: 'carla' }, meGusta: 0, comentarios: 0 });
      expect((await muro('ana')).publicaciones[0].id).toBe(datos.id);
      expect((await pedir('carla', 'POST /publicaciones', { texto: '' })).estado).toBe(400);
      expect((await pedir('carla', 'POST /publicaciones', { texto: 'x', fotos: ['javascript:alert(1)'] })).estado).toBe(400);
      expect((await pedir('carla', 'POST /publicaciones', { texto: 'x', mascotaId: 'toby' })).estado).toBe(403);
      expect((await pedir('carla', 'POST /publicaciones', { texto: '', fotos: ['./subidas/a.jpg'] })).estado).toBe(200);
    });

    it('un aviso nuevo se compara y avisa a quien lo espera', async () => {
      const { datos } = await pedir<EnMuro>('elena', 'POST /publicaciones', { texto: 'Está en mi puerta.', aviso: { ...AVISO, tipo: 'encontrada', nombre: '', fecha: haceDias(0) } });
      const [primera] = (await pedir<NotificacionVista[]>('ana', 'GET /notificaciones')).datos;
      expect(primera).toMatchObject({ clase: 'parecida', publicacionId: datos.id, leida: false, titulo: 'Elena publicó un aviso que se parece al tuyo' });
      expect(eventos).toContainEqual(['ana', { clase: 'notificacion' }]);
      expect(eventos.map(([p]) => p)).not.toContain('daniela');
      const detalle = (await pedir<Detalle>('elena', `GET /publicaciones/${datos.id}`)).datos;
      expect(detalle.parecidas[0].publicacion.id).toBe('aviso-toby');
      expect(detalle.parecidas[0].puntos).toBeGreaterThanOrEqual(55);
    });

    it('revisa los datos del aviso', async () => {
      for (const mal of [{ tipo: 'otra' }, { nombre: '' }, { fecha: haceDias(-3) }, { fecha: '2026-02-31' }, { zona: 'París' }, { punto: { lat: 'x', lng: 1 } }, { contacto: '' }]) {
        expect((await pedir('carla', 'POST /publicaciones', { texto: 'x', aviso: { ...AVISO, ...mal } })).estado, JSON.stringify(mal)).toBe(400);
      }
    });

    it('«me gusta» y «atento» se ponen y se sacan', async () => {
      const gustar = () => pedir<{ conMeGusta: boolean }>('elena', 'POST /publicaciones/aviso-toby/megusta');
      const ver = async () => (await pedir<Detalle>('elena', 'GET /publicaciones/aviso-toby')).datos.publicacion;
      const antes = await ver();
      await gustar();
      expect(await ver()).toMatchObject({ meGusta: antes.meGusta + 1, conMeGusta: true });
      await gustar();
      expect(await ver()).toMatchObject({ meGusta: antes.meGusta, conMeGusta: false });
      await pedir('elena', 'POST /publicaciones/aviso-toby/atento');
      expect((await ver()).aviso).toMatchObject({ atentos: antes.aviso!.atentos + 1, conAtento: true });
      expect((await pedir('elena', 'POST /publicaciones/consejo/atento')).estado).toBe(400);
    });

    it('un avistamiento entra al recorrido y avisa a la familia', async () => {
      const punto = { lat: -16.53, lng: -68.1 };
      expect((await pedir('elena', 'POST /publicaciones/aviso-toby/comentarios', { texto: 'Está en el parque', zona: 'Obrajes', punto })).estado).toBe(200);
      const { comentarios } = (await pedir<Detalle>('ana', 'GET /publicaciones/aviso-toby')).datos;
      expect(comentarios.at(-1)).toMatchObject({ texto: 'Está en el parque', punto, autor: { id: 'elena' } });
      expect((await pedir<NotificacionVista[]>('ana', 'GET /notificaciones')).datos[0].titulo).toBe('Elena vio a Toby');
      expect((await pedir('elena', 'POST /publicaciones/consejo/comentarios', { texto: 'x', zona: 'Obrajes', punto })).estado).toBe(400);
    });

    it('un comentario lo borra quien lo escribió o quien publicó', async () => {
      expect((await pedir('carla', 'DELETE /comentarios/c1')).estado).toBe(403);
      expect((await pedir('bruno', 'DELETE /comentarios/c1')).estado).toBe(204);
      expect((await pedir('ana', 'DELETE /comentarios/c2')).estado).toBe(204);
      expect((await pedir('ana', 'DELETE /comentarios/c2')).estado).toBe(404);
    });

    it('cuando vuelve a casa se enteran quienes ayudaron', async () => {
      expect((await pedir('bruno', 'POST /publicaciones/aviso-toby/reunida', {})).estado).toBe(403);
      const { datos } = await pedir<EnMuro>('ana', 'POST /publicaciones/aviso-toby/reunida', { historia: 'Estaba con Andrea.' });
      expect(datos.aviso).toMatchObject({ reunida: haceDias(0), historia: 'Estaba con Andrea.' });
      expect((await pedir<NotificacionVista[]>('marcelo', 'GET /notificaciones')).datos.map((n) => n.titulo)).toEqual(['Toby ya está en casa']);
      expect((await pedir<EnMuro[]>(undefined, 'GET /avisos')).datos.map((p) => p.id)).not.toContain('aviso-toby');
      expect((await pedir<Detalle>('ana', 'GET /publicaciones/perrito-obrajes')).datos.parecidas).toEqual([]);
      expect((await pedir('ana', 'POST /publicaciones/aviso-toby/reunida', {})).estado).toBe(400);
    });

    it('al borrar una publicación se van sus comentarios y notificaciones', async () => {
      expect((await pedir('bruno', 'DELETE /publicaciones/aviso-toby')).estado).toBe(403);
      expect((await pedir('ana', 'DELETE /publicaciones/aviso-toby')).estado).toBe(204);
      expect((await pedir('ana', 'GET /publicaciones/aviso-toby')).estado).toBe(404);
      expect(await base.comentarios.contar({ publicacionId: 'aviso-toby' })).toBe(0);
      expect(await base.notificaciones.contar({ publicacionId: 'aviso-toby' })).toBe(0);
    });
  });

  describe('mensajes', () => {
    it('nadie lee ni escribe en conversaciones de otros', async () => {
      expect((await pedir('carla', 'GET /conversaciones/ana_bruno/mensajes')).estado).toBe(404);
      expect((await pedir('carla', 'POST /conversaciones/ana_bruno/mensajes', { texto: 'x' })).estado).toBe(404);
      expect((await pedir<Charla[]>('carla', 'GET /conversaciones')).datos).toEqual([]);
    });

    it('cuenta lo nuevo y lo marca leído al abrir', async () => {
      const yo = async (quien: string) => (await pedir<Yo>(quien, 'GET /yo')).datos.mensajesNuevos;
      expect(await yo('ana')).toBe(1);
      const abierta = (await pedir<{ con: Resumen; mensajes: Mensaje[] }>('ana', 'GET /conversaciones/ana_andrea/mensajes')).datos;
      expect([abierta.con.id, abierta.mensajes.length]).toEqual(['andrea', 2]);
      expect(await yo('ana')).toBe(0);
      expect((await pedir('ana', 'POST /conversaciones/ana_andrea/mensajes', { texto: 'Sí, es negro' })).estado).toBe(200);
      expect(eventos.map(([p]) => p).sort()).toEqual(['ana', 'andrea']);
      expect([await yo('ana'), await yo('andrea')]).toEqual([0, 1]);
      const [primera] = (await pedir<Charla[]>('andrea', 'GET /conversaciones')).datos;
      expect(primera).toMatchObject({ nuevos: 1, ultimo: { texto: 'Sí, es negro' } });
    });

    it('dos personas tienen una sola conversación', async () => {
      const [a, b] = await Promise.all([pedir<Charla>('carla', 'POST /conversaciones', { con: 'elena' }), pedir<Charla>('elena', 'POST /conversaciones', { con: 'carla' })]);
      expect(a.datos.id).toBe(b.datos.id);
      expect(await base.conversaciones.contar({ miembros: 'elena' })).toBe(1);
      expect((await pedir('carla', 'POST /conversaciones', { con: 'carla' })).estado).toBe(404);
      expect((await pedir('carla', 'POST /conversaciones', { con: { $ne: '' } })).estado).toBe(404);
    });
  });

  it('las notificaciones se marcan leídas', async () => {
    const nuevas = async () => (await pedir<Yo>('ana', 'GET /yo')).datos.notificacionesNuevas;
    expect(await nuevas()).toBe(3);
    await pedir('ana', 'POST /notificaciones/leidas');
    expect(await nuevas()).toBe(0);
  });
});
