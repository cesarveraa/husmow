import { createContext, useContext, useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Aspecto, Resumen, Yo } from '../../nucleo/tipos.ts';
import { hacer } from '../datos/pedir.ts';
import { Icono, type NombreIcono } from './Icono.tsx';
import { Retrato } from './Retrato.tsx';

export const YoContexto = createContext<Yo | null>(null);
export const useYo = () => useContext(YoContexto);

export const Tarjeta = ({ titulo, extra, clase = '', children }: { titulo?: string; extra?: ReactNode; clase?: string; children: ReactNode }) => (
  <section className={`tarjeta ${clase}`}>
    {titulo && <header className="entre"><h2>{titulo}</h2>{extra}</header>}
    {children}
  </section>
);

// ---------- Mensajes cortos al pie de la pantalla ----------

let dicho = { texto: '', mal: false };
let apagar: ReturnType<typeof setTimeout>;
const oyentes = new Set<() => void>();

export function decir(texto: string, mal = false) {
  dicho = { texto, mal };
  clearTimeout(apagar);
  if (texto) apagar = setTimeout(() => decir(''), 6000);
  oyentes.forEach((f) => f());
}

export function Dicho() {
  const d = useSyncExternalStore((f) => { oyentes.add(f); return () => { oyentes.delete(f); }; }, () => dicho);
  return <p className={`dicho ${d.mal ? 'mal' : ''}`} role="status" hidden={!d.texto}>{d.texto}</p>;
}

/** Hace algo y, si falla, lo dice al pie. Devuelve si salió bien. */
export async function intentar(tarea: () => Promise<unknown>, listo?: string): Promise<boolean> {
  try {
    await tarea();
    if (listo) decir(listo);
    return true;
  } catch (e) {
    decir((e as Error).message, true);
    return false;
  }
}

// ---------- Personas y mascotas ----------

const FONDOS = ['#7b3f9d', '#2e7d6b', '#c4562d', '#2f6690', '#a2364f', '#6b6420'];

export function Foto({ de, lado = 55 }: { de: { id: string; nombre: string; foto?: string } & Partial<Aspecto>; lado?: number }) {
  const estilo = { width: lado, height: lado, fontSize: lado * 0.5 };
  if (de.foto) return <img className="foto-redonda" src={de.foto} alt="" style={estilo} />;
  if (de.especie && de.color) return <span className="foto-redonda" style={estilo}><Retrato {...de as Aspecto} titulo="" /></span>;
  const color = FONDOS[[...de.id].reduce((n, l) => (n * 923 + l.charCodeAt(0)) % 991, 0) % FONDOS.length];
  return <span className="foto-redonda inicial" aria-hidden="true" style={{ ...estilo, background: color }}>{de.nombre[0]?.toUpperCase()}</span>;
}

export const nombreCompleto = (p: Pick<Resumen, 'nombre' | 'apellido'>) => `${p.nombre} ${p.apellido}`;

export function Persona({ persona: p, detalle, children }: { persona: Resumen; detalle?: ReactNode; children?: ReactNode }) {
  return (
    <div className="persona">
      <Link to={`/perfil/${p.id}`} className="persona-enlace">
        <Foto de={p} />
        <span><strong>{nombreCompleto(p)}</strong><small>{detalle ?? (p.ocupacion || p.zona)}</small></span>
      </Link>
      {children}
    </div>
  );
}

export function BotonSeguir({ persona: p }: { persona: Resumen }) {
  const yo = useYo();
  if (!yo || yo.id === p.id) return null;
  const texto = `${p.seguida ? 'Dejar de seguir a' : 'Seguir a'} ${nombreCompleto(p)}`;
  return (
    <button type="button" className={`redondo ${p.seguida ? 'puesto' : ''}`} title={texto} aria-label={texto} onClick={() => intentar(() => hacer('POST', `/personas/${p.id}/seguir`))}>
      <Icono nombre={p.seguida ? 'dejar' : 'seguir'} lado={22} />
    </button>
  );
}

// ---------- Piezas ----------

export function Menu({ boton, nombre, clase = '', alAbrir, children }: { boton: ReactNode; nombre: string; clase?: string; alAbrir?: () => void; children: ReactNode }) {
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: Event) => { if (!caja.current?.contains(e.target as Node)) setAbierto(false); };
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setAbierto(false);
      caja.current?.querySelector('button')?.focus();
    };
    document.addEventListener('pointerdown', fuera);
    document.addEventListener('focusin', fuera);
    document.addEventListener('keydown', tecla);
    return () => { document.removeEventListener('pointerdown', fuera); document.removeEventListener('focusin', fuera); document.removeEventListener('keydown', tecla); };
  }, [abierto]);
  return (
    <div className="menu" ref={caja}>
      <button type="button" className={clase || 'solo-icono'} aria-label={nombre} aria-expanded={abierto} aria-controls={id} onClick={() => { if (!abierto) alAbrir?.(); setAbierto(!abierto); }}>{boton}</button>
      {/* Elegir algo de la lista la cierra. */}
      {abierto && <div className="menu-lista" id={id} onClick={(e) => { if ((e.target as Element).closest('a, button')) setAbierto(false); }}>{children}</div>}
    </div>
  );
}

export const BotonIcono = ({ icono, texto, ...resto }: { icono: NombreIcono; texto: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button type="button" className="solo-icono" aria-label={texto} title={texto} {...resto}><Icono nombre={icono} /></button>
);

export function Dialogo({ abierto, alCerrar, titulo, children }: { abierto: boolean; alCerrar: () => void; titulo: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => { if (abierto) ref.current?.showModal(); else ref.current?.close(); }, [abierto]);
  return (
    <dialog ref={ref} className="tarjeta" aria-labelledby={id} onClose={alCerrar}>
      {abierto && <><header className="entre"><h2 id={id}>{titulo}</h2><BotonIcono icono="cerrar" texto="Cerrar" onClick={alCerrar} /></header>{children}</>}
    </dialog>
  );
}

/** Lo que se ve mientras llegan los datos, o si no llegaron. */
export function Espera({ error, alto = 8 }: { error?: string; alto?: number }) {
  if (error) return <p className="error" role="alert">{error}</p>;
  return <div className="espera" style={{ height: `${alto}rem` }} role="status"><span className="oculto">Cargando</span></div>;
}

export function Vacio({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return <Tarjeta clase="vacio"><Icono nombre="huella" lado={40} /><h2>{titulo}</h2>{children}</Tarjeta>;
}

/** Un formulario que muestra su error y no se envía dos veces. */
export function Formulario({ alEnviar, boton, clase = '', children }: { alEnviar: (datos: Record<string, string>) => Promise<unknown>; boton: string; clase?: string; children: ReactNode }) {
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  return (
    <form className={clase} onSubmit={async (e) => {
      e.preventDefault();
      const datos = Object.fromEntries([...new FormData(e.currentTarget)].filter((x): x is [string, string] => typeof x[1] === 'string'));
      setEnviando(true);
      setError('');
      try { await alEnviar(datos); } catch (err) { setError((err as Error).message); }
      setEnviando(false);
    }}>
      {children}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="boton ancho" disabled={enviando}>{boton}</button>
    </form>
  );
}
