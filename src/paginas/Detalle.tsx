import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { fechaLarga, haceCuanto, aFecha } from '../../nucleo/fechas.ts';
import type { Charla, Detalle as Datos, EnMuro } from '../../nucleo/tipos.ts';
import { Cartel, nombreDe, resumenDe, titular } from '../componentes/Cartel.tsx';
import { ElegirLugar } from '../componentes/ElegirLugar.tsx';
import { Icono } from '../componentes/Icono.tsx';
import { Mapa, type Marca } from '../componentes/Mapa.tsx';
import { Borrar, Comentarios, compartir, MeGusta, Publicacion } from '../componentes/Publicacion.tsx';
import { Retrato } from '../componentes/Retrato.tsx';
import { BotonSeguir, decir, Dialogo, Espera, Formulario, intentar, nombreCompleto, Persona, Tarjeta, useYo } from '../componentes/comunes.tsx';
import { hacer, useDatos } from '../datos/pedir.ts';

export function Detalle() {
  const { id } = useParams();
  const navegar = useNavigate();
  const { datos, error } = useDatos<Datos>(`/publicaciones/${id}`);
  if (error || !datos) return <div className="columnas una"><Espera error={error} alto={24} /></div>;
  if (datos.publicacion.aviso) return <DetalleAviso {...datos} />;
  return (
    <div className="columnas una">
      <title>{`${nombreCompleto(datos.publicacion.autor)} | Husmow`}</title>
      <Publicacion publicacion={datos.publicacion} abierta alBorrar={() => navegar('/')} />
    </div>
  );
}

const cuandoLaVieron = (creado: string) => haceCuanto(aFecha(new Date(creado)));

function DetalleAviso({ publicacion: p, comentarios, parecidas }: Datos) {
  const yo = useYo();
  const navegar = useNavigate();
  const [dialogo, setDialogo] = useState<'vi' | 'volvio' | null>(null);
  const a = p.aviso!;
  const mio = yo?.id === p.autor.id;
  const perdida = a.tipo === 'perdida';
  const vistas = comentarios.filter((c) => c.punto);
  const marcas: Marca[] = [
    { punto: a.punto, texto: perdida ? 'Aquí se perdió' : 'Aquí la encontraron', clase: a.reunida ? 'reunida' : a.tipo },
    ...vistas.map((c) => ({ punto: c.punto!, texto: `La vieron ${cuandoLaVieron(c.creado)}`, clase: 'visto' })),
  ];
  const escribir = () => (yo ? intentar(async () => navegar(`/mensajes/${(await hacer<Charla>('POST', '/conversaciones', { con: p.autor.id })).id}`)) : navegar('/entrar'));
  const responder = () => { if (!yo) navegar('/entrar'); else if (perdida) setDialogo('vi'); else escribir(); };

  return (
    <div className="aviso">
      <title>{`${titular(a)}: ${nombreDe(a)} | Husmow`}</title>
      <div className="columna-cartel">
        <Cartel aviso={a} foto={p.fotos[0]} descripcion={p.texto} respuestas={vistas.length} alArrancar={mio ? undefined : responder} />
        <button type="button" className="boton claro no-imprimir" onClick={() => window.print()}><Icono nombre="imprimir" lado={20} />Imprimir cartel</button>
      </div>

      <div className="columna-datos no-imprimir">
        <Tarjeta>
          <Persona persona={p.autor} detalle={p.autor.zona}>
            <BotonSeguir persona={p.autor} />
            {mio && <Borrar publicacion={p} alBorrar={() => navegar('/')} />}
          </Persona>
          {!a.reunida && (
            <div className="acciones">
              {mio ? <button type="button" className="boton" onClick={() => setDialogo('volvio')}>Ya está en casa</button> : (
                <>
                  {perdida && <button type="button" className="boton" onClick={responder}>La vi</button>}
                  <button type="button" className={`boton ${perdida ? 'claro' : ''}`} onClick={escribir}>{perdida ? `Escribir a ${p.autor.nombre}` : 'Creo que es mía'}</button>
                  <button type="button" className="boton claro" aria-pressed={a.conAtento} onClick={() => intentar(() => hacer('POST', `/publicaciones/${p.id}/atento`))}><Icono nombre="atento" lado={20} />{a.conAtento ? 'Estás atento' : 'Estar atento'}</button>
                </>
              )}
            </div>
          )}
          {!a.reunida && <p>{a.atentos === 0 ? 'Nadie está mirando por la zona todavía.' : a.atentos === 1 ? '1 persona está mirando por la zona.' : `${a.atentos} personas están mirando por la zona.`}</p>}
          <div className="entre"><div><MeGusta publicacion={p} /></div><button type="button" className="cuenta-icono" onClick={() => compartir(p.id, resumenDe(a))}><Icono nombre="compartir" />Compartir</button></div>
        </Tarjeta>

        {a.historia && <Tarjeta titulo="Cómo volvió"><p>{a.historia}</p><small>{fechaLarga(a.reunida!)}</small></Tarjeta>}

        {parecidas.length > 0 && (
          <Tarjeta titulo={perdida ? 'Encontraron una mascota parecida' : 'Buscan a una mascota parecida'}>
            <ul className="parecidas">
              {parecidas.map(({ publicacion: q, puntos, motivos }) => (
                <li key={q.id}>
                  <Miniatura publicacion={q} />
                  <div>
                    <p><strong className="puntos">{puntos}</strong> de 100 en parecido</p>
                    <p>Coincide en: {motivos.join(', ')}.</p>
                    <Link className="boton" to={`/publicacion/${q.id}`}>Comparar aviso</Link>
                  </div>
                </li>
              ))}
            </ul>
          </Tarjeta>
        )}

        <Tarjeta titulo={perdida ? 'Dónde la vieron' : 'Dónde apareció'}>
          <Mapa nombre="Mapa del aviso" marcas={marcas} ruta />
          <ol className="recorrido">
            <li><strong>{perdida ? 'Se perdió' : 'La encontraron'} en {a.zona}</strong><small>{fechaLarga(a.fecha)}</small></li>
            {vistas.map((c) => <li key={c.id}><strong>Vista en {c.zona}, {cuandoLaVieron(c.creado)}</strong><p>{c.texto}</p><small>{nombreCompleto(c.autor)}</small></li>)}
          </ol>
        </Tarjeta>

        <Tarjeta titulo="Comentarios"><Comentarios publicacion={p} comentarios={comentarios.filter((c) => !c.punto)} /></Tarjeta>
      </div>

      <Dialogo abierto={dialogo === 'vi'} alCerrar={() => setDialogo(null)} titulo={`¿Dónde viste a ${a.nombre}?`}><LaVi publicacion={p} alTerminar={() => setDialogo(null)} /></Dialogo>
      <Dialogo abierto={dialogo === 'volvio'} alCerrar={() => setDialogo(null)} titulo="¡Volvió a casa!">
        <Formulario clase="campos" boton="Marcar que volvió" alEnviar={async ({ historia }) => {
          await hacer('POST', `/publicaciones/${p.id}/reunida`, { historia });
          setDialogo(null);
          decir('Qué alegría. Avisamos a quienes ayudaron a buscar.');
        }}>
          <label>¿Cómo fue? (opcional)<textarea name="historia" rows={3} maxLength={600} placeholder="Dónde estaba y quién ayudó. Le sirve a quien todavía busca" /></label>
        </Formulario>
      </Dialogo>
    </div>
  );
}

function Miniatura({ publicacion: q }: { publicacion: EnMuro }) {
  return (
    <Link to={`/publicacion/${q.id}`} className="miniatura" aria-label={resumenDe(q.aviso!)}>
      {q.fotos[0] ? <img src={q.fotos[0]} alt="" /> : <Retrato {...q.aviso!} titulo="" />}
      <span>{nombreDe(q.aviso!)}<small>{q.aviso!.zona}</small></span>
    </Link>
  );
}

function LaVi({ publicacion: p, alTerminar }: { publicacion: EnMuro; alTerminar: () => void }) {
  const [lugar, setLugar] = useState({ zona: p.aviso!.zona, punto: p.aviso!.punto });
  return (
    <Formulario clase="campos" boton="Avisar que la vi" alEnviar={async ({ texto }) => {
      await hacer('POST', `/publicaciones/${p.id}/comentarios`, { texto, ...lugar });
      alTerminar();
      decir(`Gracias. ${p.autor.nombre} ya recibió el aviso.`);
    }}>
      <ElegirLugar {...lugar} alCambiar={(zona, punto) => setLugar({ zona, punto })} ayuda="Toca el mapa para marcar el lugar exacto." />
      <label>¿Qué viste?<textarea name="texto" required rows={3} maxLength={600} placeholder="Hacia dónde iba, si estaba bien, si se dejó acercar" /></label>
    </Formulario>
  );
}
