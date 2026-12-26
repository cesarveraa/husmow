import { describe, expect, it } from 'vitest';
import { buscarCoincidencias, comparar, distancia, type Comparable } from '../nucleo/coincidencias.ts';
import { crearEjemplos } from '../nucleo/ejemplos.ts';
import { diasEntre, haceCuanto, haceDias, haceRato } from '../nucleo/fechas.ts';

const datos = crearEjemplos('', new Date(2026, 11, 25, 18));
const avisos = datos.publicaciones.flatMap((p) => (p.aviso
  ? [{ ...p.aviso, id: p.id, vistas: datos.comentarios.flatMap((c) => (c.publicacionId === p.id && c.punto ? [c.punto] : [])) }] : []));
const toby = avisos.find((a) => a.id === 'aviso-toby')!;
const encontrado = avisos.find((a) => a.id === 'perrito-obrajes')!;
const puntos = (a: Comparable, b: Comparable) => comparar(a, b)?.puntos ?? null;

describe('coincidencias', () => {
  it('une a Toby con el perro que apareció en Obrajes', () => {
    const [primera] = buscarCoincidencias(toby, avisos);
    expect(primera.aviso.id).toBe('perrito-obrajes');
    expect(primera.puntos).toBeGreaterThan(85);
    expect(primera.motivos.join()).toContain('de donde la vieron');
  });

  it('da lo mismo mirarlo desde un aviso o desde el otro', () => {
    expect(comparar(toby, encontrado)).toEqual(comparar(encontrado, toby));
  });

  it('descarta lo que no puede ser la misma mascota', () => {
    expect(puntos(toby, { ...encontrado, tipo: 'perdida' })).toBeNull();
    expect(puntos(toby, { ...encontrado, especie: 'gato' })).toBeNull();
    expect(puntos(toby, { ...encontrado, fecha: '2026-12-10' })).toBeNull();
    expect(puntos({ ...toby, reunida: '2026-12-24' }, encontrado)).toBeNull();
  });

  it('acepta un día de error en la fecha', () => {
    expect(puntos(toby, { ...encontrado, fecha: '2026-12-21' })).not.toBeNull();
  });

  it('baja el puntaje con la distancia, el color y el sexo distintos', () => {
    const base = puntos(toby, encontrado)!;
    expect(puntos(toby, { ...encontrado, punto: { lat: -16.6, lng: -68.0 } })!).toBeLessThan(base);
    expect(puntos(toby, { ...encontrado, color: 'crema' })!).toBeLessThan(base);
    expect(puntos(toby, { ...encontrado, color: 'negro' })!).toBeLessThan(puntos(toby, { ...encontrado, color: 'crema' })!);
    expect(puntos(toby, { ...encontrado, sexo: 'hembra' })!).toBe(base - 20);
  });

  it('un avistamiento cercano acerca el aviso', () => {
    expect(puntos({ ...toby, vistas: [] }, encontrado)!).toBeLessThan(puntos(toby, encontrado)!);
  });

  it('no propone parecidos débiles', () => {
    expect(buscarCoincidencias(avisos.find((a) => a.id === 'aviso-luna')!, avisos)).toEqual([]);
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
    const ahora = new Date(2026, 11, 25, 18);
    expect([0, 1, 40, 60, 300, 1500].map((m) => haceRato(new Date(ahora.getTime() - m * 60_000).toISOString(), ahora)))
      .toEqual(['ahora', 'hace 1 minuto', 'hace 40 minutos', 'hace 1 hora', 'hace 5 horas', 'ayer']);
  });
});
