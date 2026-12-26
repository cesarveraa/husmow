import { useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { haceRato } from '../../nucleo/fechas.ts';
import type { Charla, Mensaje, Resumen } from '../../nucleo/tipos.ts';
import { Icono } from '../componentes/Icono.tsx';
import { Espera, Foto, intentar, nombreCompleto, Persona, Tarjeta, useYo } from '../componentes/comunes.tsx';
import { hacer, refrescar, useDatos } from '../datos/pedir.ts';

export function Mensajes() {
  const { id } = useParams();
  const navegar = useNavigate();
  const { datos: charlas, error } = useDatos<Charla[]>('/conversaciones');
  const { datos: siguiendo } = useDatos<Resumen[]>('/siguiendo');
  const sinCharla = siguiendo?.filter((p) => !charlas?.some((c) => c.con.id === p.id)) ?? [];
  const empezar = (con: string) => intentar(async () => navegar(`/mensajes/${(await hacer<Charla>('POST', '/conversaciones', { con })).id}`));
  return (
    <div className={`mensajero ${id ? 'con-charla' : ''}`}>
      <title>Mensajes | Husmow</title>
      <div className="charlas">
        <Tarjeta>
          <h1 className="titulo-menor">Mensajes</h1>
          {!charlas ? <Espera error={error} /> : charlas.length === 0 ? <p>Todavía no tienes conversaciones. Empieza una con alguien a quien sigas o desde su perfil.</p> : (
            <div className="lista">
              {charlas.map((c) => (
                <Link key={c.id} to={`/mensajes/${c.id}`} className="persona-enlace charla" aria-current={c.id === id ? 'page' : undefined}>
                  <Foto de={c.con} /><span><strong>{nombreCompleto(c.con)}</strong><small>{c.ultimo?.texto ?? 'Sin mensajes todavía'}</small></span>
                  {c.nuevos > 0 && c.id !== id && <b className="punto" aria-label={`${c.nuevos} sin leer`}>{c.nuevos}</b>}
                </Link>
              ))}
            </div>
          )}
        </Tarjeta>
      </div>
      {id ? <Conversacion key={id} id={id} /> : <p className="sin-charla">Elige una conversación o empieza una nueva.</p>}
      <div className="empezar">
        {sinCharla.length > 0 && (
          <Tarjeta titulo="Empezar una conversación">
            <div className="lista">{sinCharla.map((p) => <Persona key={p.id} persona={p}><button type="button" className="boton" aria-label={`Escribir a ${nombreCompleto(p)}`} onClick={() => empezar(p.id)}>Escribir</button></Persona>)}</div>
          </Tarjeta>
        )}
      </div>
    </div>
  );
}

function Conversacion({ id }: { id: string }) {
  const yo = useYo()!;
  const { datos, error } = useDatos<{ con: Resumen; mensajes: Mensaje[] }>(`/conversaciones/${id}/mensajes`);
  const [texto, setTexto] = useState('');
  const lista = useRef<HTMLOListElement>(null);
  const campo = useId();
  const ultimo = datos?.mensajes.at(-1)?.id;
  useEffect(() => { lista.current?.scrollTo(0, lista.current.scrollHeight); }, [ultimo]);
  // Al abrirla quedó leída: hay que actualizar el contador de la barra.
  useEffect(() => { if (ultimo) refrescar(); }, [ultimo]);
  if (!datos) return <section className="conversacion"><Espera error={error} alto={20} /></section>;
  return (
    <section className="conversacion" aria-label={`Conversación con ${nombreCompleto(datos.con)}`}>
      <header><Link className="solo-angosto" to="/mensajes">Volver</Link><Persona persona={datos.con} detalle={datos.con.zona} /></header>
      <ol ref={lista} aria-live="polite" tabIndex={0}>
        {datos.mensajes.map((m) => {
          const mio = m.autorId === yo.id;
          return <li key={m.id} className={mio ? 'mio' : ''}>{!mio && <Foto de={datos.con} lado={32} />}<div><p>{m.texto}</p><small>{haceRato(m.creado)}</small></div></li>;
        })}
        {!datos.mensajes.length && <li className="nota">Escribe el primer mensaje.</li>}
      </ol>
      <form className="comentar" onSubmit={async (e) => {
        e.preventDefault();
        if (await intentar(() => hacer('POST', `/conversaciones/${id}/mensajes`, { texto }))) setTexto('');
      }}>
        <label htmlFor={campo} className="oculto">Tu mensaje</label>
        <input id={campo} required maxLength={2000} autoComplete="off" placeholder="Escribe un mensaje" value={texto} onChange={(e) => setTexto(e.target.value)} />
        <button className="redondo puesto" aria-label="Enviar"><Icono nombre="enviar" lado={20} /></button>
      </form>
    </section>
  );
}
