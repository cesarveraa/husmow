export type Tipo = 'perdida' | 'encontrada';
export type Especie = 'perro' | 'gato' | 'conejo' | 'loro';
export type Color = 'negro' | 'blanco' | 'cafe' | 'canela' | 'gris' | 'crema' | 'naranja' | 'verde' | 'amarillo';
export type Patron = 'liso' | 'manchas' | 'pecho' | 'rayas';
export type Orejas = 'paradas' | 'caidas';
export type Tamano = 'chico' | 'mediano' | 'grande';
export type Sexo = 'macho' | 'hembra' | 'no se sabe';

export interface Punto { lat: number; lng: number }

export interface Aspecto {
  especie: Especie;
  color: Color;
  color2: Color;
  patron: Patron;
  orejas: Orejas;
}

/** Con `punto` es un avistamiento y entra al recorrido; sin él, es un mensaje de la conversación. */
export interface Respuesta {
  id: string;
  fecha: string;
  nombre: string;
  texto: string;
  zona?: string;
  punto?: Punto;
}

export interface Aviso extends Aspecto {
  id: string;
  tipo: Tipo;
  nombre: string;
  tamano: Tamano;
  sexo: Sexo;
  /** Día en que se perdió o se encontró, AAAA-MM-DD. */
  fecha: string;
  zona: string;
  punto: Punto;
  descripcion: string;
  contacto: string;
  foto?: string;
  respuestas: Respuesta[];
  reunida?: string;
  /** Cómo volvió a casa, contado por su familia. */
  historia?: string;
  /** Vecinos que están mirando por la zona, sin contar a quien usa este navegador. */
  atentos?: number;
  /** Publicado desde este navegador. */
  propio?: boolean;
}

/** Las señas de una mascota que está en casa, listas por si un día se pierde. */
export interface Ficha extends Aspecto {
  id: string;
  nombre: string;
  tamano: Tamano;
  sexo: Sexo;
  zona: string;
  descripcion: string;
  contacto: string;
  foto?: string;
}
