import { useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { NoExiste } from '../App';
import { Cartel, nombreDe, titular } from '../componentes/Cartel';
import { ElegirLugar } from '../componentes/ElegirLugar';
import { Mapa, type Marca } from '../componentes/Mapa';
import { borrar, cambiarAtento, marcarReunida, responder, useAtento, useAvisos } from '../datos/almacen';
import { buscarCoincidencias } from '../datos/coincidencias';
import { fechaLarga, haceCuanto } from '../datos/fechas';
import type { Aviso } from '../datos/tipos';

export function Detalle() {
  const { id } = useParams();
  const avisos = useAvisos();
  const aviso = avisos.find((a) => a.id === id);
  return aviso ? <Contenido aviso={aviso} avisos={avisos} /> : <NoExiste />;
}

function Contenido({ aviso: a, avisos }: { aviso: Aviso; avisos: Aviso[] }) {
  const navegar = useNavigate();
  const formulario = useRef<HTMLDialogElement>(null);
  const confirmar = useRef<HTMLDialogElement>(null);
  const volvio = useRef<HTMLDialogElement>(null);
  const [estado, setEstado] = useState('');
  const atento = useAtento().includes(a.id);
  const atentos = (a.atentos ?? 0) + Number(atento);
  const vistas = a.respuestas.filter((r) => r.punto);
  const mensajes = a.respuestas.filter((r) => !r.punto);
  const perdida = a.tipo === 'perdida';
  const coincidencias = buscarCoincidencias(a, avisos);
  const marcas: Marca[] = [
    { punto: a.punto, texto: perdida ? 'Aquí se perdió' : 'Aquí la encontraron', clase: a.reunida ? 'reunida' : a.tipo },
    ...a.respuestas.flatMap((r) => (r.punto ? [{ punto: r.punto, texto: `La vieron ${haceCuanto(r.fecha)}`, clase: 'visto' }] : [])),
  ];

  async function copiarEnlace() {
    try {
      await navigator.clipboard.writeText(location.href);
      setEstado(a.propio ? 'Enlace copiado. En esta demostración solo abre en este navegador.' : 'Enlace copiado.');
    } catch {
      setEstado(`Copia esta dirección: ${location.href}`);
    }
  }

  return (
    <article className="detalle">
      <title>{`${titular(a)}: ${nombreDe(a)} | Husmow`}</title>
      <div className="columna-cartel">
        <Cartel aviso={a} grande alArrancar={() => formulario.current?.showModal()} />
        {!a.reunida && (
          <div className="atentos no-imprimir">
            <button type="button" className={`boton ${atento ? 'menta' : 'blanco'}`} aria-pressed={atento} onClick={() => cambiarAtento(a.id)}>Estoy atento</button>
            <p>{atentos === 0 ? 'Nadie está mirando por la zona todavía.' : atentos === 1 ? '1 vecino está mirando por la zona.' : `${atentos} vecinos están mirando por la zona.`}</p>
          </div>
        )}
        <div className="acciones no-imprimir">
          <button type="button" className="boton blanco" onClick={() => window.print()}>Imprimir cartel</button>
          <button type="button" className="boton blanco" onClick={copiarEnlace}>Copiar enlace</button>
        </div>
        <p className="aviso-estado no-imprimir" role="status">{estado}</p>
      </div>

      <div className="columna-datos no-imprimir">
        {a.propio && (
          <section className="hoja">
            <h2>Este aviso es tuyo</h2>
            <div className="acciones">
              {!a.reunida && <button type="button" className="boton" onClick={() => volvio.current?.showModal()}>Ya está en casa</button>}
              <button type="button" className="boton borde" onClick={() => confirmar.current?.showModal()}>Borrar aviso</button>
            </div>
          </section>
        )}

        {a.historia && (
          <section className="hoja historia">
            <h2>Cómo volvió</h2>
            <p>{a.historia}</p>
            <p>{a.contacto}, {fechaLarga(a.reunida!)}</p>
          </section>
        )}

        {coincidencias.length > 0 && (
          <section className="hoja">
            <h2>{perdida ? 'Encontraron una mascota parecida' : 'Buscan a una mascota parecida'}</h2>
            <ul className="coincidencias">
              {coincidencias.map((c) => (
                <li key={c.aviso.id}>
                  <Link to={`/aviso/${c.aviso.id}`}><Cartel aviso={c.aviso} /></Link>
                  <div>
                    <p className="parecido"><strong>{c.puntos}</strong> de 100 en parecido</p>
                    <p>Coincide en: {c.motivos.join(', ')}.</p>
                    <Link className="boton" to={`/aviso/${c.aviso.id}`}>Comparar aviso</Link>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="hoja">
          <h2>{perdida ? 'Dónde la vieron' : 'Dónde apareció'}</h2>
          <Mapa nombre="Mapa del aviso" marcas={marcas} ruta />
          <ol className="recorrido">
            <li><strong>{perdida ? 'Se perdió' : 'La encontraron'} en {a.zona}</strong><span>{fechaLarga(a.fecha)}</span></li>
            {vistas.map((r) => (
              <li key={r.id}>
                <strong>Vista en {r.zona}, {haceCuanto(r.fecha)}</strong>
                <p>{r.texto}</p><span>{r.nombre}</span>
              </li>
            ))}
          </ol>
          {!a.reunida && <button type="button" className="boton" onClick={() => formulario.current?.showModal()}>{perdida ? 'La vi, quiero avisar' : 'Creo que es mía'}</button>}
        </section>

        <section className="hoja conversacion">
          <h2>Conversación</h2>
          {mensajes.length > 0 ? (
            <ul>{mensajes.map((r) => <li key={r.id}><p>{r.texto}</p><span>{r.nombre}, {haceCuanto(r.fecha)}</span></li>)}</ul>
          ) : <p>{a.reunida ? 'Nadie escribió en este aviso.' : 'Escribe si puedes ayudar a buscar, pegar carteles o avisar en tu edificio.'}</p>}
          <Comentar aviso={a} />
        </section>
      </div>

      <dialog ref={formulario} className="hoja" aria-labelledby="titulo-respuesta">
        <Responder aviso={a} alTerminar={(mensaje) => { formulario.current?.close(); if (mensaje) setEstado(mensaje); }} />
      </dialog>
      <dialog ref={volvio} className="hoja" aria-labelledby="titulo-volvio">
        <form onSubmit={(e) => {
          e.preventDefault();
          marcarReunida(a.id, String(new FormData(e.currentTarget).get('historia')).trim());
          volvio.current?.close();
          setEstado('Qué alegría. El cartel ahora dice que ya está en casa.');
        }}>
          <h2 id="titulo-volvio">¡Volvió a casa!</h2>
          <label>¿Cómo fue? (opcional)<textarea name="historia" rows={3} maxLength={280} placeholder="Dónde estaba y quién ayudó. Le sirve a quien todavía busca" /></label>
          <div className="acciones">
            <button className="boton">Marcar que volvió</button>
            <button type="button" className="boton borde" onClick={() => volvio.current?.close()}>Cancelar</button>
          </div>
        </form>
      </dialog>
      <dialog ref={confirmar} className="hoja angosta" aria-labelledby="titulo-borrar">
        <h2 id="titulo-borrar">¿Borrar el aviso de {nombreDe(a)}?</h2>
        <p>Se borran también las respuestas que recibió. No se puede deshacer.</p>
        <div className="acciones">
          <button type="button" className="boton" onClick={() => { borrar(a.id); navegar('/'); }}>Borrar aviso</button>
          <button type="button" className="boton borde" onClick={() => confirmar.current?.close()}>Conservarlo</button>
        </div>
      </dialog>
    </article>
  );
}

function Comentar({ aviso: a }: { aviso: Aviso }) {
  const [error, setError] = useState('');
  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    try {
      responder(a.id, { nombre: String(datos.get('nombre')).trim() || 'Alguien del barrio', texto: String(datos.get('texto')).trim() });
      e.currentTarget.reset();
      setError('');
    } catch (err) {
      setError((err as Error).message);
    }
  }
  return (
    <form onSubmit={enviar}>
      <label>Tu mensaje<textarea name="texto" required rows={2} maxLength={300} /></label>
      <label>Tu nombre (opcional)<input name="nombre" maxLength={40} autoComplete="given-name" /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="boton borde">Escribir</button>
    </form>
  );
}

function Responder({ aviso: a, alTerminar }: { aviso: Aviso; alTerminar: (mensaje?: string) => void }) {
  const perdida = a.tipo === 'perdida';
  const [lugar, setLugar] = useState({ zona: a.zona, punto: a.punto });
  const [error, setError] = useState('');

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    try {
      responder(a.id, {
        nombre: String(datos.get('nombre')).trim() || 'Alguien del barrio', texto: String(datos.get('texto')).trim(), ...(perdida ? lugar : {}),
      });
      e.currentTarget.reset();
      alTerminar(perdida ? 'Gracias. Tu aviso ya está en el recorrido.' : 'Mensaje agregado al aviso.');
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <form onSubmit={enviar}>
      <h2 id="titulo-respuesta">{perdida ? `¿Dónde viste a ${a.nombre || 'esta mascota'}?` : '¿Es tu mascota?'}</h2>
      {perdida && <ElegirLugar {...lugar} alCambiar={(zona, punto) => setLugar({ zona, punto })} ayuda="Toca el mapa para marcar el lugar exacto." />}
      <label>{perdida ? '¿Qué viste?' : 'Cuenta una seña que no salga en el cartel'}
        <textarea name="texto" required rows={3} maxLength={300} placeholder={perdida ? 'Hacia dónde iba, si estaba bien, si se dejó acercar' : 'Así saben que de verdad es tuya'} />
      </label>
      <label>Tu nombre (opcional)<input name="nombre" maxLength={40} autoComplete="given-name" /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="acciones">
        <button className="boton">{perdida ? 'Avisar que la vi' : 'Enviar mensaje'}</button>
        <button type="button" className="boton borde" onClick={() => alTerminar()}>Cancelar</button>
      </div>
    </form>
  );
}
