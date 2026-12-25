import { describe, expect, it } from 'vitest';
import { crearEjemplos } from './ejemplos';
import { armarNovedades } from './novedades';

const novedades = armarNovedades(crearEjemplos(new Date(2026, 11, 25)));

describe('novedades', () => {
  it('va de lo más nuevo a lo más viejo', () => {
    const fechas = novedades.map((n) => n.fecha);
    expect(fechas).toEqual([...fechas].sort().reverse());
  });

  it('en un mismo día, lo último que se escribió va primero', () => {
    const deToby = novedades.filter((n) => n.aviso.id === 'toby').map((n) => n.id);
    expect(deToby).toEqual(['t4', 't3', 't2', 't1', 'toby']);
  });

  it('distingue un avistamiento de un mensaje y usa su zona', () => {
    expect(novedades.find((n) => n.id === 't2')).toMatchObject({ clase: 'vista', zona: 'Obrajes', autor: 'Marcelo' });
    expect(novedades.find((n) => n.id === 't3')).toMatchObject({ clase: 'mensaje', zona: 'Sopocachi' });
  });

  it('una mascota que volvió aparece al perderse y al volver', () => {
    expect(novedades.filter((n) => n.aviso.id === 'canela').map((n) => n.clase)).toEqual(['reunida', 'perdida']);
  });
});
