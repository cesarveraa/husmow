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

/** Un avistamiento (mascota perdida) o el mensaje de quien cree ser su familia (encontrada). */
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
  /** Publicado desde este navegador. */
  propio?: boolean;
}
