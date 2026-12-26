import type { Datos } from './base.ts';
import { ZONAS } from './catalogo.ts';
import { aFecha } from './fechas.ts';
import type { Aviso, Clase, Comentario, Mascota, Mensaje, Persona, Punto, Publicacion, Senas } from './tipos.ts';

export const CLAVE_DE_EJEMPLO = 'husmow2023';

const cerca = (zona: string, lat = 0, lng = 0): Punto => ({ lat: ZONAS[zona].lat + lat, lng: ZONAS[zona].lng + lng });

const TOBY: Senas = { especie: 'perro', color: 'canela', color2: 'blanco', patron: 'pecho', orejas: 'caidas', tamano: 'mediano', sexo: 'macho' };
const LUNA: Senas = { especie: 'perro', color: 'negro', color2: 'blanco', patron: 'pecho', orejas: 'caidas', tamano: 'grande', sexo: 'hembra' };
const MISHI: Senas = { especie: 'gato', color: 'naranja', color2: 'cafe', patron: 'rayas', orejas: 'paradas', tamano: 'mediano', sexo: 'macho' };
const CANELA: Senas = { especie: 'perro', color: 'cafe', color2: 'crema', patron: 'liso', orejas: 'caidas', tamano: 'mediano', sexo: 'hembra' };
const PACO: Senas = { especie: 'loro', color: 'verde', color2: 'amarillo', patron: 'manchas', orejas: 'paradas', tamano: 'chico', sexo: 'no se sabe' };

/**
 * Personas y mascotas inventadas; las fotos son de dominio público (ver el README).
 * Las fechas se cuentan desde `hoy` para que los ejemplos no envejezcan.
 */
export function crearEjemplos(clave: string, hoy = new Date()): Datos {
  const hace = (dias: number, horas = 0) => new Date(hoy.getTime() - (dias * 24 + horas) * 3_600_000).toISOString();
  const dia = (dias: number, horas = 0) => aFecha(new Date(hace(dias, horas)));

  const persona = (nombre: string, apellido: string, zona: string, ocupacion: string, sigue: string[] = [], visitas: string[] = []): Persona => {
    const id = nombre.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    return { id, nombre, apellido, zona, ocupacion, correo: `${id}@example.com`, clave, sigue, visitas, creado: hace(60) };
  };
  const personas = [
    persona('Ana', 'Quiroga', 'Sopocachi', 'Veterinaria', ['bruno', 'carla', 'lucia'], ['bruno', 'carla', 'lucia', 'andrea', 'marcelo']),
    persona('Bruno', 'Arce', 'Miraflores', 'Estudiante', ['ana', 'carla'], ['ana', 'carla', 'rodrigo']),
    persona('Carla', 'Rivero', 'Obrajes', 'Diseñadora', ['ana', 'bruno'], ['ana']),
    persona('Andrea', 'Salinas', 'Obrajes', 'Profesora', ['carla'], ['carla']),
    persona('Daniela', 'Paz', 'Miraflores', 'Arquitecta', ['bruno'], ['bruno']),
    persona('Elena', 'Vargas', 'Irpavi', 'Jubilada', [], ['carla']),
    persona('Marcelo', 'Rojas', 'Obrajes', 'Taxista', ['ana'], []),
    persona('Lucía', 'Mamani', 'Obrajes', 'Entrenadora', ['ana', 'bruno'], ['ana']),
    persona('Julio', 'Quispe', 'Villa Fátima', 'Comerciante', ['bruno'], ['bruno']),
  ];

  const mascota = (id: string, duenoId: string, nombre: string, senas: Senas, resto: Pick<Mascota, 'raza' | 'descripcion'> & { edad: number; foto?: string }): Mascota => ({
    id, duenoId, nombre, ...senas, raza: resto.raza, descripcion: resto.descripcion, foto: resto.foto, nacio: hoy.getFullYear() - resto.edad, creado: hace(50),
  });
  const mascotas = [
    mascota('toby', 'ana', 'Toby', TOBY, { raza: 'Mestizo', edad: 4, foto: './fotos/toby.jpg', descripcion: 'Tranquilo y comelón. Responde a su nombre y a la palabra «galleta».' }),
    mascota('nube', 'ana', 'Nube', { especie: 'conejo', color: 'gris', color2: 'blanco', patron: 'pecho', orejas: 'caidas', tamano: 'chico', sexo: 'hembra' }, { raza: 'Belier', edad: 2, descripcion: 'Vive en la terraza y se come las macetas.' }),
    mascota('luna', 'bruno', 'Luna', LUNA, { raza: 'Mestiza', edad: 6, foto: './fotos/luna.jpg', descripcion: 'Grande, pero miedosa.' }),
    mascota('mishi', 'daniela', 'Mishi', MISHI, { raza: 'Común', edad: 3, foto: './fotos/mishi.jpg', descripcion: 'Le gustan los techos.' }),
    mascota('canela', 'julio', 'Canela', CANELA, { raza: 'Labrador', edad: 11, foto: './fotos/canela.jpg', descripcion: 'No escucha bien.' }),
    mascota('paco', 'elena', 'Paco', PACO, { raza: 'Amazona', edad: 8, foto: './fotos/paco.jpg', descripcion: 'Silba y dice «buen día» a cualquier hora.' }),
  ];

  const comentarios: Comentario[] = [];
  const publicaciones: Publicacion[] = [];
  const publicar = (id: string, autorId: string, creado: string, texto: string, resto: { fotos?: string[]; meGusta?: string[]; mascotaId?: string; aviso?: Aviso } = {}) =>
    publicaciones.push({ id, autorId, texto, creado, fotos: resto.fotos ?? [], meGusta: resto.meGusta ?? [], mascotaId: resto.mascotaId, aviso: resto.aviso });
  const comentar = (publicacionId: string, autorId: string, creado: string, texto: string, zona?: string, punto?: Punto) =>
    comentarios.push({ id: `c${comentarios.length + 1}`, publicacionId, autorId, texto, creado, ...(zona && { zona, punto }) });

  publicar('aviso-toby', 'ana', hace(3), 'Se soltó de la correa en la plaza. Tiene la cara blanca con orejas canela muy peludas, y ese día llevaba un arnés negro. Es tranquilo, responde a su nombre.', {
    fotos: ['./fotos/toby.jpg'], meGusta: ['bruno', 'carla', 'lucia'], mascotaId: 'toby',
    aviso: { tipo: 'perdida', nombre: 'Toby', ...TOBY, fecha: dia(3), zona: 'Sopocachi', punto: cerca('Sopocachi', 0.001, 0.001), contacto: 'Ana Quiroga', atentos: ['bruno', 'carla', 'lucia', 'marcelo'] },
  });
  comentar('aviso-toby', 'bruno', hace(2, 5), 'Pasó por la avenida en la noche, iba hacia abajo.', 'Sopocachi', cerca('Sopocachi', -0.004, 0.005));
  comentar('aviso-toby', 'marcelo', hace(1, 6), 'Vi uno igual tomando agua en la puerta de una tienda. No se dejó agarrar.', 'Obrajes', cerca('Obrajes', 0.004, -0.004));
  comentar('aviso-toby', 'lucia', hace(1, 1), 'Mañana salgo a trotar por Obrajes a las siete. Llevo una correa por si lo veo.');
  comentar('aviso-toby', 'ana', hace(0, 9), 'Gracias, Lucía. Si lo ves, dile «Toby, galleta» y se sienta.');

  publicar('perrito-obrajes', 'andrea', hace(0, 3), 'Entró a nuestro patio esta mañana. Tiene un arnés negro. Está cansado, pero come bien. Lo tenemos hasta que aparezca su familia.', {
    fotos: ['./fotos/perrito-obrajes.jpg'], meGusta: ['carla'],
    aviso: { tipo: 'encontrada', nombre: '', ...TOBY, fecha: dia(0, 3), zona: 'Obrajes', punto: cerca('Obrajes', 0.001, -0.002), contacto: 'Andrea Salinas', atentos: [] },
  });

  publicar('consejo', 'carla', hace(0, 8), 'Se escuchan petardos toda la semana. Si su mascota se asusta, déjenle un cuarto cerrado con su cama y algo con su olor. Y revisen que la placa tenga su teléfono actual.', { meGusta: ['ana', 'bruno', 'lucia', 'andrea', 'daniela'] });
  comentar('consejo', 'bruno', hace(0, 7), 'A Luna le ayuda que le ponga música.');

  publicar('aviso-paco', 'elena', hace(1), 'Voló mientras limpiábamos su jaula. Tiene la frente anaranjada. Silba y dice «buen día» a cualquier hora. Baja si le muestran pan.', {
    fotos: ['./fotos/paco.jpg'], meGusta: ['carla'], mascotaId: 'paco',
    aviso: { tipo: 'perdida', nombre: 'Paco', ...PACO, fecha: dia(1), zona: 'Irpavi', punto: cerca('Irpavi', 0.002, 0), contacto: 'Elena Vargas', atentos: ['carla'] },
  });

  publicar('gatita-gris', 'lucia', hace(2), 'Gatita joven, muy cariñosa, con la nariz rosada. Se nota que es de casa. Apareció en las gradas del edificio donde trabajo.', {
    fotos: ['./fotos/gatita-gris.jpg'], meGusta: ['ana', 'daniela'],
    aviso: { tipo: 'encontrada', nombre: '', especie: 'gato', color: 'gris', color2: 'blanco', patron: 'pecho', orejas: 'paradas', tamano: 'chico', sexo: 'hembra', fecha: dia(2), zona: 'San Pedro', punto: cerca('San Pedro', 0.001, -0.001), contacto: 'Lucía Mamani', atentos: [] },
  });

  publicar('canela-volvio', 'julio', hace(14), 'No escucha bien, así que no viene si la llaman. Llevaba un collar rosado.', {
    fotos: ['./fotos/canela.jpg'], meGusta: ['ana', 'bruno', 'carla', 'elena'], mascotaId: 'canela',
    aviso: {
      tipo: 'perdida', nombre: 'Canela', ...CANELA, fecha: dia(14), zona: 'Villa Fátima', punto: cerca('Villa Fátima', -0.001, 0.001), contacto: 'Julio Quispe', atentos: ['bruno', 'ana'],
      reunida: dia(4), historia: 'La encontró la señora del kiosco, durmiendo detrás de las cajas. Volvió con hambre y con la nariz llena de nieve.',
    },
  });
  comentar('canela-volvio', 'bruno', hace(4), '¡Qué alegría, don Julio!');

  publicar('copito', 'marcelo', hace(5), 'Estaba comiendo flores en la jardinera del condominio. Tiene los ojos azules. Es manso, se deja cargar.', {
    fotos: ['./fotos/copito.jpg'], meGusta: ['ana'],
    aviso: { tipo: 'encontrada', nombre: '', especie: 'conejo', color: 'blanco', color2: 'gris', patron: 'liso', orejas: 'paradas', tamano: 'chico', sexo: 'no se sabe', fecha: dia(5), zona: 'Los Pinos', punto: cerca('Los Pinos', 0, 0.001), contacto: 'Marcelo Rojas', atentos: [] },
  });

  publicar('aviso-mishi', 'daniela', hace(6), 'Salió por la ventana y no volvió. Tiene los ojos color ámbar. Se asusta con los perros, seguro está en un techo o debajo de un auto.', {
    fotos: ['./fotos/mishi.jpg'], meGusta: ['bruno'], mascotaId: 'mishi',
    aviso: { tipo: 'perdida', nombre: 'Mishi', ...MISHI, fecha: dia(6), zona: 'Miraflores', punto: cerca('Miraflores', 0.002, 0.001), contacto: 'Daniela Paz', atentos: ['bruno', 'ana'] },
  });
  comentar('aviso-mishi', 'julio', hace(4), 'Duerme en el techo del garaje, a la vuelta del mercado.', 'Miraflores', cerca('Miraflores', -0.002, 0.003));

  publicar('aviso-luna', 'bruno', hace(9), 'Se asustó con los petardos y corrió. Lleva un collar negro. Es grande pero miedosa: por favor no la persigan, avisen y vamos.', {
    fotos: ['./fotos/luna.jpg'], meGusta: ['ana', 'carla'], mascotaId: 'luna',
    aviso: { tipo: 'perdida', nombre: 'Luna', ...LUNA, fecha: dia(9), zona: 'Calacoto', punto: cerca('Calacoto'), contacto: 'Bruno Arce', atentos: ['ana', 'carla'] },
  });
  comentar('aviso-luna', 'ana', hace(6), 'Pegamos su cartel en la puerta de la veterinaria y avisamos a los paseadores.');

  publicar('paseo-toby', 'ana', hace(20), 'Primer paseo con el arnés nuevo.', { fotos: ['./fotos/toby.jpg'], meGusta: ['bruno'], mascotaId: 'toby' });

  const conversaciones: Datos['conversaciones'] = [];
  const mensajes: Mensaje[] = [];
  const charlar = (a: string, b: string, leido: string[], lineas: [string, string, string][]) => {
    const miembros = [a, b].sort();
    const id = miembros.join('_');
    lineas.forEach(([autorId, creado, texto], i) => mensajes.push({ id: `${id}-${i}`, conversacionId: id, autorId, texto, creado }));
    const ultimo = lineas.at(-1)![1];
    conversaciones.push({ id, miembros, ultimo, leido: Object.fromEntries(leido.map((p) => [p, ultimo])) });
  };
  charlar('ana', 'bruno', ['ana', 'bruno'], [
    ['bruno', hace(2, 5.2), 'Hola, creo que vi a Toby.'],
    ['ana', hace(2, 5.1), '¿En serio? ¿Dónde?'],
    ['bruno', hace(2, 5), 'En la avenida, iba hacia abajo. Ya lo marqué en tu aviso.'],
    ['ana', hace(2, 4.8), 'Gracias. Salgo ahora mismo.'],
  ]);
  charlar('ana', 'andrea', ['andrea'], [
    ['andrea', hace(0, 2.5), 'Hola, Ana. Esta mañana entró un perrito a mi patio y se parece mucho a Toby.'],
    ['andrea', hace(0, 2.4), '¿El arnés de Toby es negro?'],
  ]);

  const notificacion = (de: string, clase: Clase, creado: string, publicacionId: string | undefined, leida: boolean, i: number) => ({ id: `n${i}`, para: 'ana', de, clase, publicacionId, leida, creado });
  return {
    personas, mascotas, publicaciones, comentarios, conversaciones, mensajes,
    notificaciones: [
      notificacion('andrea', 'parecida', hace(0, 3), 'perrito-obrajes', false, 1),
      notificacion('lucia', 'comentario', hace(1, 1), 'aviso-toby', false, 2),
      notificacion('marcelo', 'vista', hace(1, 6), 'aviso-toby', false, 3),
      notificacion('bruno', 'vista', hace(2, 5), 'aviso-toby', true, 4),
      notificacion('julio', 'reunida', hace(4), 'canela-volvio', true, 5),
      notificacion('lucia', 'sigue', hace(8), undefined, true, 6),
    ],
  };
}
