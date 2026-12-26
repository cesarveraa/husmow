import { haceDias } from './fechas';
import { ZONAS } from './catalogo';
import type { Aviso, Punto } from './tipos';

const cerca = (zona: string, lat = 0, lng = 0): Punto => ({ lat: ZONAS[zona].lat + lat, lng: ZONAS[zona].lng + lng });

/** Avisos y personas inventados; las fotos son de dominio público (ver el README). Las fechas se calculan desde hoy para que la demostración no envejezca. */
export function crearEjemplos(hoy = new Date()): Aviso[] {
  const dia = (n: number) => haceDias(n, hoy);
  return [
    {
      id: 'toby', foto: './fotos/toby.jpg', tipo: 'perdida', nombre: 'Toby', especie: 'perro', color: 'canela', color2: 'blanco', patron: 'pecho', orejas: 'caidas',
      tamano: 'mediano', sexo: 'macho', fecha: dia(3), zona: 'Sopocachi', punto: cerca('Sopocachi', 0.001, 0.001),
      descripcion: 'Se soltó de la correa en la plaza. Tiene la cara blanca con orejas canela muy peludas, y ese día llevaba un arnés negro. Es tranquilo, responde a su nombre.',
      contacto: 'Familia Rojas',
      respuestas: [
        { id: 't1', fecha: dia(2), nombre: 'Vecina de la farmacia', texto: 'Pasó por la avenida en la noche, iba hacia abajo.', zona: 'Sopocachi', punto: cerca('Sopocachi', -0.004, 0.005) },
        { id: 't2', fecha: dia(1), nombre: 'Marcelo', texto: 'Vi uno igual tomando agua en la puerta de una tienda. No se dejó agarrar.', zona: 'Obrajes', punto: cerca('Obrajes', 0.004, -0.004) },
        { id: 't3', fecha: dia(1), nombre: 'Lucía', texto: 'Mañana salgo a trotar por Obrajes a las siete. Llevo una correa por si lo veo.' },
        { id: 't4', fecha: dia(0), nombre: 'Familia Rojas', texto: 'Gracias, Lucía. Si lo ves, dile «Toby, galleta» y se sienta.' },
      ],
      atentos: 14,
    },
    {
      id: 'perrito-obrajes', foto: './fotos/perrito-obrajes.jpg', tipo: 'encontrada', nombre: '', especie: 'perro', color: 'canela', color2: 'blanco', patron: 'pecho', orejas: 'caidas',
      tamano: 'mediano', sexo: 'macho', fecha: dia(0), zona: 'Obrajes', punto: cerca('Obrajes', 0.001, -0.002),
      descripcion: 'Entró a nuestro patio esta mañana. Tiene un arnés negro. Está cansado, pero come bien. Lo tenemos hasta que aparezca su familia.',
      contacto: 'Andrea', respuestas: [],
    },
    {
      id: 'mishi', foto: './fotos/mishi.jpg', tipo: 'perdida', nombre: 'Mishi', especie: 'gato', color: 'naranja', color2: 'cafe', patron: 'rayas', orejas: 'paradas',
      tamano: 'mediano', sexo: 'macho', fecha: dia(6), zona: 'Miraflores', punto: cerca('Miraflores', 0.002, 0.001),
      descripcion: 'Salió por la ventana y no volvió. Tiene los ojos color ámbar. Se asusta con los perros, seguro está en un techo o debajo de un auto.',
      contacto: 'Daniela', atentos: 6,
      respuestas: [{ id: 'm1', fecha: dia(4), nombre: 'Don Julio', texto: 'Duerme en el techo del garaje, a la vuelta del mercado.', zona: 'Miraflores', punto: cerca('Miraflores', -0.002, 0.003) }],
    },
    {
      id: 'luna', foto: './fotos/luna.jpg', tipo: 'perdida', nombre: 'Luna', especie: 'perro', color: 'negro', color2: 'blanco', patron: 'pecho', orejas: 'caidas',
      tamano: 'grande', sexo: 'hembra', fecha: dia(9), zona: 'Calacoto', punto: cerca('Calacoto'),
      descripcion: 'Se asustó con los petardos y corrió. Lleva un collar negro. Es grande pero miedosa: por favor no la persigan, avisen y vamos.',
      contacto: 'Rodrigo', atentos: 9,
      respuestas: [{ id: 'l1', fecha: dia(6), nombre: 'Veterinaria del parque', texto: 'Pegamos su cartel en la puerta y avisamos a los paseadores.' }],
    },
    {
      id: 'gatita-gris', foto: './fotos/gatita-gris.jpg', tipo: 'encontrada', nombre: '', especie: 'gato', color: 'gris', color2: 'blanco', patron: 'pecho', orejas: 'paradas',
      tamano: 'chico', sexo: 'hembra', fecha: dia(2), zona: 'San Pedro', punto: cerca('San Pedro', 0.001, -0.001),
      descripcion: 'Gatita joven, muy cariñosa, con la nariz rosada. Se nota que es de casa. Apareció en las gradas del edificio.',
      contacto: 'Portería', respuestas: [],
    },
    {
      id: 'paco', foto: './fotos/paco.jpg', tipo: 'perdida', nombre: 'Paco', especie: 'loro', color: 'verde', color2: 'amarillo', patron: 'manchas', orejas: 'paradas',
      tamano: 'chico', sexo: 'no se sabe', fecha: dia(1), zona: 'Irpavi', punto: cerca('Irpavi', 0.002, 0),
      descripcion: 'Voló mientras limpiábamos su jaula. Tiene la frente anaranjada. Silba y dice «buen día» a cualquier hora. Baja si le muestran pan.',
      contacto: 'Señora Elena', respuestas: [], atentos: 3,
    },
    {
      id: 'copito', foto: './fotos/copito.jpg', tipo: 'encontrada', nombre: '', especie: 'conejo', color: 'blanco', color2: 'gris', patron: 'liso', orejas: 'paradas',
      tamano: 'chico', sexo: 'no se sabe', fecha: dia(5), zona: 'Los Pinos', punto: cerca('Los Pinos', 0, 0.001),
      descripcion: 'Estaba comiendo flores en la jardinera del condominio. Tiene los ojos azules. Es manso, se deja cargar.',
      contacto: 'Administración', respuestas: [],
    },
    {
      id: 'canela', foto: './fotos/canela.jpg', tipo: 'perdida', nombre: 'Canela', especie: 'perro', color: 'cafe', color2: 'crema', patron: 'liso', orejas: 'caidas',
      tamano: 'mediano', sexo: 'hembra', fecha: dia(14), zona: 'Villa Fátima', punto: cerca('Villa Fátima', -0.001, 0.001),
      descripcion: 'No escucha bien, así que no viene si la llaman. Llevaba un collar rosado.',
      contacto: 'Familia Quispe', respuestas: [], reunida: dia(4),
      historia: 'La encontró la señora del kiosco, durmiendo detrás de las cajas. Volvió con hambre y con la nariz llena de nieve.', atentos: 21,
    },
  ];
}
