import { useDeferredValue, useEffect, useId, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { haceRato } from '../../nucleo/fechas.ts';
import type { NotificacionVista, Resumen } from '../../nucleo/tipos.ts';
import { DEMO, hacer, useDatos } from '../datos/pedir.ts';
import { BotonIcono, Espera, Foto, Menu, nombreCompleto, useYo } from './comunes.tsx';
import { Icono } from './Icono.tsx';

const TEMA = 'husmow-tema';

function useTema() {
  const [oscuro, setOscuro] = useState(() => localStorage.getItem(TEMA) === 'oscuro');
  useEffect(() => {
    document.documentElement.dataset.tema = oscuro ? 'oscuro' : 'claro';
    localStorage.setItem(TEMA, oscuro ? 'oscuro' : 'claro');
  }, [oscuro]);
  return [oscuro, () => setOscuro(!oscuro)] as const;
}

const Punto = ({ n }: { n: number }) => (n > 0 ? <b className="punto">{n > 9 ? '9+' : n}</b> : null);

export function Barra() {
  const yo = useYo();
  const [oscuro, cambiarTema] = useTema();
  const textoTema = oscuro ? 'Tema claro' : 'Tema oscuro';
  return (
    <header className="barra no-imprimir">
      <div>
        <Link to="/" className="marca">Husmow</Link>
        {yo && <Buscador />}
        <nav aria-label="Principal">
          <span className="solo-ancho"><BotonIcono icono={oscuro ? 'claro' : 'oscuro'} texto={textoTema} onClick={cambiarTema} /></span>
          <Link className="solo-icono" to="/mapa" aria-label="Mapa de avisos" title="Mapa de avisos"><Icono nombre="mapa" /></Link>
          {yo ? (
            <>
              <Link className="solo-icono" to="/mensajes" aria-label={`Mensajes${yo.mensajesNuevos ? `, ${yo.mensajesNuevos} sin leer` : ''}`} title="Mensajes"><Icono nombre="mensajes" /><Punto n={yo.mensajesNuevos} /></Link>
              <Menu nombre={`Notificaciones${yo.notificacionesNuevas ? `, ${yo.notificacionesNuevas} nuevas` : ''}`} boton={<><Icono nombre="campana" /><Punto n={yo.notificacionesNuevas} /></>}><Notificaciones /></Menu>
              <Link className="solo-icono solo-ancho" to="/ayuda" aria-label="Ayuda" title="Ayuda"><Icono nombre="ayuda" /></Link>
              <Menu nombre={`Cuenta de ${nombreCompleto(yo)}`} clase="cuenta" boton={<><span className="solo-ancho">{nombreCompleto(yo)}</span><span className="solo-angosto"><Foto de={yo} lado={30} /></span><Icono nombre="abajo" lado={20} /></>}>
                <Link to={`/perfil/${yo.id}`}>Mi perfil</Link>
                <Link to="/ajustes">Editar mi cuenta</Link>
                <button type="button" className="solo-angosto" onClick={cambiarTema}>{textoTema}</button>
                <Link className="solo-angosto" to="/ayuda">Ayuda</Link>
                <Link to="/acerca">Acerca de Husmow</Link>
                {DEMO && <button type="button" onClick={async () => (await import('../datos/demo.ts')).empezarDeNuevo()}>Empezar la demostración de nuevo</button>}
                <button type="button" onClick={() => hacer('POST', '/salir')}>Cerrar sesión</button>
              </Menu>
            </>
          ) : <Link className="boton" to="/entrar">Entrar</Link>}
        </nav>
      </div>
    </header>
  );
}

function Buscador() {
  const [texto, setTexto] = useState('');
  const { key } = useLocation();
  useEffect(() => { setTexto(''); }, [key]);
  const busca = useDeferredValue(texto.trim());
  const { datos } = useDatos<Resumen[]>(busca ? `/personas?${new URLSearchParams({ buscar: busca })}` : null);
  const id = useId();
  return (
    <search className="buscador">
      <label htmlFor={id} className="oculto">Buscar personas</label>
      <input id={id} type="search" placeholder="Buscar personas" autoComplete="off" value={texto} onChange={(e) => setTexto(e.target.value)} />
      <Icono nombre="buscar" lado={20} />
      {busca && datos && (
        <div className="menu-lista">
          {datos.length === 0 ? <p>Nadie con ese nombre.</p> : datos.map((p) => (
            <Link key={p.id} to={`/perfil/${p.id}`} className="con-foto"><Foto de={p} lado={36} /><span>{nombreCompleto(p)}<small>{p.zona}</small></span></Link>
          ))}
        </div>
      )}
    </search>
  );
}

function Notificaciones() {
  const { datos, error } = useDatos<NotificacionVista[]>('/notificaciones');
  // Al cerrar la lista ya se vieron.
  useEffect(() => () => { hacer('POST', '/notificaciones/leidas').catch(() => {}); }, []);
  if (!datos) return <Espera error={error} />;
  if (!datos.length) return <p>Aquí te avisamos si alguien ve a tu mascota, comenta o publica una parecida.</p>;
  return datos.map((n) => (
    <Link key={n.id} to={n.publicacionId ? `/publicacion/${n.publicacionId}` : `/perfil/${n.de.id}`} className={`con-foto ${n.leida ? '' : 'nueva'}`}>
      <Foto de={n.de} lado={36} /><span>{n.titulo}<small>{haceRato(n.creado)}</small></span>
    </Link>
  ));
}
