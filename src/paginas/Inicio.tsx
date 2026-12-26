import { useState } from 'react';
import { ESPECIES } from '../../nucleo/catalogo.ts';
import { Compositor } from '../componentes/Compositor.tsx';
import { MeHasVisto, Personas, TarjetaPersona } from '../componentes/Laterales.tsx';
import { Muro } from '../componentes/Publicacion.tsx';
import { useYo, Vacio } from '../componentes/comunes.tsx';

const FILTROS: Record<string, [string, Record<string, string>]> = {
  todo: ['Todo', {}], siguiendo: ['Siguiendo', { siguiendo: '1' }], perdidas: ['Perdidas', { tipo: 'perdida' }], encontradas: ['Encontradas', { tipo: 'encontrada' }], casa: ['Ya en casa', { tipo: 'reunida' }],
};

export function Inicio() {
  const yo = useYo()!;
  const [filtro, setFiltro] = useState('todo');
  const [especie, setEspecie] = useState('');
  const deAvisos = ['perdidas', 'encontradas', 'casa'].includes(filtro);
  const consulta = { ...FILTROS[filtro][1], ...(deAvisos && especie && { especie }) };
  return (
    <div className="columnas">
      <title>Husmow</title>
      <div className="lado solo-ancho"><TarjetaPersona persona={yo} /></div>
      <div className="centro">
        <h1 className="oculto">Inicio</h1>
        <Compositor />
        <div className="filtros">
          {Object.entries(FILTROS).map(([k, [texto]]) => <button key={k} type="button" aria-pressed={k === filtro} onClick={() => setFiltro(k)}>{texto}</button>)}
          {deAvisos && (
            <select aria-label="Animal" value={especie} onChange={(e) => setEspecie(e.target.value)}>
              <option value="">Todos los animales</option>{Object.entries(ESPECIES).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
          )}
        </div>
        <Muro key={JSON.stringify(consulta)} consulta={consulta} vacio={<Vacio titulo="No hay publicaciones así"><p>Prueba con otro filtro o escribe la primera.</p></Vacio>} />
      </div>
      <div className="lado">
        <MeHasVisto />
        <Personas titulo="Siguiendo" direccion="/siguiendo" vacio="Todavía no sigues a nadie." />
        <Personas titulo="Quizás conoces a" direccion="/sugeridas" />
      </div>
    </div>
  );
}
