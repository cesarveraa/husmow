import type { Color, Especie, Orejas, Patron, Punto, Sexo, Tamano } from './tipos.ts';

export const ESPECIES: Record<Especie, string> = { perro: 'Perro', gato: 'Gato', conejo: 'Conejo', loro: 'Loro' };
export const PATRONES: Record<Patron, string> = { liso: 'Un solo color', manchas: 'Con manchas', pecho: 'Cara y pecho de otro color', rayas: 'Con rayas' };
export const OREJAS: Record<Orejas, string> = { paradas: 'Paradas', caidas: 'Caídas' };
export const TAMANOS: Record<Tamano, string> = { chico: 'Chico', mediano: 'Mediano', grande: 'Grande' };
export const SEXOS: Record<Sexo, string> = { macho: 'Macho', hembra: 'Hembra', 'no se sabe': 'No se sabe' };

export const COLORES: Record<Color, { nombre: string; hex: string }> = {
  negro: { nombre: 'Negro', hex: '#38333f' },
  gris: { nombre: 'Gris', hex: '#9698a6' },
  blanco: { nombre: 'Blanco', hex: '#fffdf8' },
  crema: { nombre: 'Crema', hex: '#f0d9ad' },
  canela: { nombre: 'Canela', hex: '#cf8f4e' },
  naranja: { nombre: 'Naranja', hex: '#ee8f3c' },
  cafe: { nombre: 'Café', hex: '#84532f' },
  verde: { nombre: 'Verde', hex: '#47a857' },
  amarillo: { nombre: 'Amarillo', hex: '#f6ca35' },
};

export const COLORES_DE: Record<Especie, Color[]> = {
  perro: ['negro', 'gris', 'blanco', 'crema', 'canela', 'cafe'],
  gato: ['negro', 'gris', 'blanco', 'crema', 'naranja', 'cafe'],
  conejo: ['negro', 'gris', 'blanco', 'crema', 'canela', 'cafe'],
  loro: ['verde', 'amarillo', 'gris', 'blanco'],
};

/** Centro aproximado de cada zona de La Paz. */
export const ZONAS: Record<string, Punto> = {
  Sopocachi: { lat: -16.5118, lng: -68.1287 },
  Miraflores: { lat: -16.5015, lng: -68.1215 },
  'San Pedro': { lat: -16.5015, lng: -68.1375 },
  'Villa Fátima': { lat: -16.4796, lng: -68.1213 },
  Tembladerani: { lat: -16.5125, lng: -68.1425 },
  Obrajes: { lat: -16.5271, lng: -68.1083 },
  Irpavi: { lat: -16.5215, lng: -68.0873 },
  Calacoto: { lat: -16.5395, lng: -68.084 },
  'Los Pinos': { lat: -16.543, lng: -68.0741 },
};
