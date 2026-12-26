export type Tipo = 'perdida' | 'encontrada';
export type Especie = 'perro' | 'gato' | 'conejo' | 'loro';
export type Color = 'negro' | 'blanco' | 'cafe' | 'canela' | 'gris' | 'crema' | 'naranja' | 'verde' | 'amarillo';
export type Patron = 'liso' | 'manchas' | 'pecho' | 'rayas';
export type Orejas = 'paradas' | 'caidas';
export type Tamano = 'chico' | 'mediano' | 'grande';
export type Sexo = 'macho' | 'hembra' | 'no se sabe';

export interface Punto { lat: number; lng: number }

export interface Aspecto { especie: Especie; color: Color; color2: Color; patron: Patron; orejas: Orejas }

export interface Senas extends Aspecto { tamano: Tamano; sexo: Sexo }

/** Lo que tiene de más una publicación cuando es de una mascota perdida o encontrada. */
export interface Aviso extends Senas {
  tipo: Tipo;
  nombre: string;
  /** Día en que se perdió o se encontró, AAAA-MM-DD. */
  fecha: string;
  zona: string;
  punto: Punto;
  contacto: string;
  /** Vecinos que están mirando por la zona. */
  atentos: string[];
  reunida?: string;
  /** Cómo volvió a casa, contado por su familia. */
  historia?: string;
}

// Lo que se guarda en la base. Las fechas de creación son ISO en UTC.

export interface Persona {
  id: string;
  nombre: string;
  apellido: string;
  correo: string;
  clave: string;
  zona: string;
  ocupacion: string;
  foto?: string;
  sigue: string[];
  /** Quiénes vieron su perfil. Solo se muestra cuántos son. */
  visitas: string[];
  creado: string;
}

export interface Mascota extends Senas {
  id: string;
  duenoId: string;
  nombre: string;
  raza: string;
  /** Año en que nació, si se sabe. */
  nacio?: number;
  descripcion: string;
  foto?: string;
  creado: string;
}

export interface Publicacion {
  id: string;
  autorId: string;
  mascotaId?: string;
  texto: string;
  fotos: string[];
  meGusta: string[];
  aviso?: Aviso;
  creado: string;
}

export interface Comentario {
  id: string;
  publicacionId: string;
  autorId: string;
  texto: string;
  creado: string;
  /** Con lugar es un avistamiento y entra al recorrido. */
  zona?: string;
  punto?: Punto;
}

export interface Conversacion {
  /** Los dos miembros en orden: así una pareja no puede tener dos conversaciones. */
  id: string;
  miembros: string[];
  ultimo: string;
  /** Hasta cuándo leyó cada uno. */
  leido: Record<string, string>;
}

export interface Mensaje { id: string; conversacionId: string; autorId: string; texto: string; creado: string }

export type Clase = 'me gusta' | 'comentario' | 'vista' | 'sigue' | 'parecida' | 'reunida';

export interface Notificacion {
  id: string;
  para: string;
  de: string;
  clase: Clase;
  publicacionId?: string;
  leida: boolean;
  creado: string;
}

// Lo que responde la API.

export type Resumen = Pick<Persona, 'id' | 'nombre' | 'apellido' | 'zona' | 'ocupacion' | 'foto'> & { seguida: boolean };

export interface Yo extends Resumen {
  correo: string;
  siguiendo: number;
  seguidores: number;
  vistas: number;
  reacciones: number;
  mensajesNuevos: number;
  notificacionesNuevas: number;
}

export interface Perfil extends Resumen {
  siguiendo: number;
  seguidores: number;
  vistas: number;
  reacciones: number;
  mascotas: Mascota[];
}

export type FichaMascota = Mascota & { dueno: Resumen };

export interface EnMuro extends Omit<Publicacion, 'autorId' | 'meGusta' | 'aviso' | 'mascotaId'> {
  autor: Resumen;
  mascota?: Pick<Mascota, 'id' | 'nombre' | 'foto' | 'especie'>;
  meGusta: number;
  conMeGusta: boolean;
  comentarios: number;
  aviso?: Omit<Aviso, 'atentos'> & { atentos: number; conAtento: boolean };
}

export interface ComentarioVisto extends Omit<Comentario, 'autorId' | 'publicacionId'> { autor: Resumen }

export interface Parecida { publicacion: EnMuro; puntos: number; motivos: string[] }

export interface Detalle { publicacion: EnMuro; comentarios: ComentarioVisto[]; parecidas: Parecida[] }

export interface Charla { id: string; con: Resumen; ultimo?: Pick<Mensaje, 'texto' | 'creado' | 'autorId'>; nuevos: number }

export interface NotificacionVista extends Omit<Notificacion, 'de' | 'para'> { de: Resumen; titulo: string }
