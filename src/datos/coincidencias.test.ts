import { describe, expect, it } from 'vitest';
import { buscarCoincidencias, comparar, distancia } from './coincidencias';
import { crearEjemplos } from './ejemplos';
import { diasEntre, haceCuanto, haceDias } from './fechas';
import type { Aviso } from './tipos';

const ejemplos = crearEjemplos(new Date(2026, 11, 25));
const toby = ejemplos.find((a) => a.id === 'toby')!;
const encontrado = ejemplos.find((a) => a.id === 'perrito-obrajes')!;
const con = (a: Aviso, cambio: Partial<Aviso>): Aviso => ({ ...a, ...cambio });
const puntos = (a: Aviso, b: Aviso) => comparar(a, b)?.puntos ?? null;

describe('coincidencias', () => {
  it('une a Toby con el perro que apareció en Obrajes', () => {
    const [primera] = buscarCoincidencias(toby, ejemplos);
    expect(primera.aviso.id).toBe('perrito-obrajes');
    expect(primera.puntos).toBeGreaterThan(85);
    expect(primera.motivos.join()).toContain('de donde la vieron');
  });

  it('da lo mismo mirarlo desde un aviso o desde el otro', () => {
    expect(comparar(toby, encontrado)).toEqual(comparar(encontrado, toby));
  });

  it('descarta lo que no puede ser la misma mascota', () => {
    expect(puntos(toby, con(encontrado, { tipo: 'perdida' }))).toBeNull();
    expect(puntos(toby, con(encontrado, { especie: 'gato' }))).toBeNull();
    expect(puntos(toby, con(encontrado, { fecha: '2026-12-10' }))).toBeNull();
    expect(puntos(con(toby, { reunida: '2026-12-24' }), encontrado)).toBeNull();
  });

  it('acepta un día de error en la fecha', () => {
    expect(puntos(toby, con(encontrado, { fecha: '2026-12-21' }))).not.toBeNull();
  });

  it('baja el puntaje con la distancia, el color y el sexo distintos', () => {
    const base = puntos(toby, encontrado)!;
    expect(puntos(toby, con(encontrado, { punto: { lat: -16.6, lng: -68.0 } }))!).toBeLessThan(base);
    expect(puntos(toby, con(encontrado, { color: 'crema' }))!).toBeLessThan(base);
    expect(puntos(toby, con(encontrado, { color: 'negro' }))!).toBeLessThan(puntos(toby, con(encontrado, { color: 'crema' }))!);
    expect(puntos(toby, con(encontrado, { sexo: 'hembra' }))!).toBe(base - 20);
  });

  it('un avistamiento cercano acerca el aviso', () => {
    expect(puntos(con(toby, { respuestas: [] }), encontrado)!).toBeLessThan(puntos(toby, encontrado)!);
  });

  it('no propone parecidos débiles', () => {
    expect(buscarCoincidencias(ejemplos.find((a) => a.id === 'luna')!, ejemplos)).toEqual([]);
  });

  it('mide distancias en kilómetros', () => {
    expect(distancia({ lat: 0, lng: 0 }, { lat: 1, lng: 0 })).toBeCloseTo(111.19, 1);
  });
});

describe('fechas', () => {
  it('cuenta los días aunque cambie el mes o el año', () => {
    expect(haceDias(3, new Date(2027, 0, 2))).toBe('2026-12-30');
    expect(diasEntre('2026-12-30', '2027-01-02')).toBe(3);
  });
  it('las dice en palabras', () => {
    expect(['2026-12-25', '2026-12-24', '2026-12-20'].map((f) => haceCuanto(f, '2026-12-25'))).toEqual(['hoy', 'ayer', 'hace 5 días']);
  });
});
