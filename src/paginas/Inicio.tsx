import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Cartel, nombreDe, titular } from '../componentes/Cartel';
import { Mapa } from '../componentes/Mapa';
import { Novedad } from '../componentes/Novedad';
import { useAvisos } from '../datos/almacen';
import { ESPECIES, ZONAS } from '../datos/catalogo';
import { armarNovedades } from '../datos/novedades';

export function Inicio() {
  const avisos = useAvisos();
  const navegar = useNavigate();
  const [filtros, setFiltros] = useSearchParams();
  const [enMapa, setEnMapa] = useState(false);
  const f = (k: string) => filtros.get(k) ?? '';
  const cambiar = (k: string, v: string) => setFiltros((p) => { if (v) p.set(k, v); else p.delete(k); return p; }, { replace: true });

  const visibles = avisos
    .filter((a) => (!f('tipo') || (f('tipo') === 'reunida' ? a.reunida : a.tipo === f('tipo') && !a.reunida))
      && (!f('especie') || a.especie === f('especie')) && (!f('zona') || a.zona === f('zona')))
    .sort((a, b) => Number(Boolean(a.reunida)) - Number(Boolean(b.reunida)) || b.fecha.localeCompare(a.fecha));

  return (
    <>
      <title>Husmow: mascotas perdidas y encontradas</title>
      <div className="muro">
        <section className="portada">
          <img src="./icono.svg" alt="" width="56" height="56" />
          <h1>¿La viste por tu calle?</h1>
          <p>Avisos de mascotas perdidas y encontradas en La Paz. Si viste a alguna, arranca una tirita de su cartel y cuéntalo.</p>
          <div className="acciones">
            <Link className="boton" to="/perdi">Perdí a mi mascota</Link>
            <Link className="boton menta" to="/encontre">Encontré una mascota</Link>
          </div>
        </section>

        <div className="filtros hoja">
          <label>Avisos
            <select value={f('tipo')} onChange={(e) => cambiar('tipo', e.target.value)}>
              <option value="">Todos</option><option value="perdida">Perdidas</option><option value="encontrada">Encontradas</option><option value="reunida">Ya en casa</option>
            </select>
          </label>
          <label>Animal
            <select value={f('especie')} onChange={(e) => cambiar('especie', e.target.value)}>
              <option value="">Todos</option>{Object.entries(ESPECIES).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
          </label>
          <label>Zona
            <select value={f('zona')} onChange={(e) => cambiar('zona', e.target.value)}>
              <option value="">Todas</option>{Object.keys(ZONAS).map((z) => <option key={z}>{z}</option>)}
            </select>
          </label>
          <button type="button" className="boton blanco" aria-pressed={enMapa} onClick={() => setEnMapa(!enMapa)}>{enMapa ? 'Ver carteles' : 'Ver en el mapa'}</button>
          <p role="status">{visibles.length === 1 ? '1 aviso' : `${visibles.length} avisos`}</p>
        </div>

        <section className="avisos" aria-label="Avisos">
        {visibles.length === 0 ? (
          <div className="hoja angosta">
            <h2>No hay avisos así</h2>
            <p>Prueba con otra zona u otro animal, o publica el primero.</p>
            <button type="button" className="boton" onClick={() => setFiltros({})}>Quitar los filtros</button>
          </div>
        ) : enMapa ? (
          <div className="mapa-grande">
            <Mapa nombre="Mapa de avisos" marcas={visibles.map((a) => ({
              punto: a.punto, texto: `${titular(a)}: ${nombreDe(a)}`, clase: a.reunida ? 'reunida' : a.tipo, alElegir: () => navegar(`/aviso/${a.id}`),
            }))} />
          </div>
        ) : (
          <ul className="pared">
            {visibles.map((a) => (
              <li key={a.id}><Link to={`/aviso/${a.id}`}><Cartel aviso={a} /></Link></li>
            ))}
          </ul>
        )}
        </section>

        <aside className="ultimo hoja" aria-labelledby="titulo-ultimo">
          <h2 id="titulo-ultimo">Lo último en el barrio</h2>
          <ul>{armarNovedades(avisos).slice(0, 5).map((n) => <li key={n.id}><Novedad novedad={n} /></li>)}</ul>
          <Link className="boton borde ancho" to="/novedades">Ver todas las novedades</Link>
        </aside>
      </div>
    </>
  );
}
