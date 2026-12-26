import { useState, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import { hacer } from '../datos/pedir.ts';
import { subirFoto } from '../datos/foto.ts';
import { BotonIcono, Foto, intentar, useYo } from './comunes.tsx';
import { Icono } from './Icono.tsx';

/** Para escribir algo en el muro. Con una mascota, queda también en el perfil de ella. */
export function Compositor({ mascota }: { mascota?: { id: string; nombre: string } }) {
  const yo = useYo()!;
  const [texto, setTexto] = useState('');
  const [fotos, setFotos] = useState<string[]>([]);
  const [ocupado, setOcupado] = useState(false);

  const mientras = async (tarea: () => Promise<unknown>, listo?: string) => {
    setOcupado(true);
    const bien = await intentar(tarea, listo);
    setOcupado(false);
    return bien;
  };
  async function elegir(e: ChangeEvent<HTMLInputElement>) {
    const archivos = [...e.target.files ?? []].slice(0, 4 - fotos.length);
    e.target.value = '';
    await mientras(async () => { for (const a of archivos) { const f = await subirFoto(a); setFotos((x) => [...x, f]); } });
  }

  return (
    <form className="tarjeta compositor" onSubmit={async (e) => {
      e.preventDefault();
      if (await mientras(() => hacer('POST', '/publicaciones', { texto, fotos, mascotaId: mascota?.id }), 'Publicado.')) { setTexto(''); setFotos([]); }
    }}>
      <div className="escribir">
        <Foto de={yo} lado={60} />
        <textarea rows={1} maxLength={2000} aria-label="Tu publicación" placeholder={mascota ? `¿Qué hizo ${mascota.nombre} hoy?` : '¿Qué quieres contar?'} value={texto} onChange={(e) => setTexto(e.target.value)} />
      </div>
      {fotos.length > 0 && <ul className="miniaturas">{fotos.map((f, i) => <li key={f}><img src={f} alt={`Foto ${i + 1}`} /><BotonIcono icono="cerrar" texto={`Quitar la foto ${i + 1}`} onClick={() => setFotos(fotos.filter((x) => x !== f))} /></li>)}</ul>}
      <div className="entre opciones">
        {fotos.length < 4 && <label className="opcion"><Icono nombre="foto" lado={22} />Foto<input type="file" accept="image/*" multiple onChange={elegir} disabled={ocupado} /></label>}
        {!mascota && <><Link className="opcion" to="/aviso/perdida"><Icono nombre="buscar" lado={22} />Se perdió</Link><Link className="opcion" to="/aviso/encontrada"><Icono nombre="huella" lado={22} />Encontré</Link></>}
        <button className="boton" disabled={ocupado || (!texto.trim() && !fotos.length)}>Publicar</button>
      </div>
    </form>
  );
}
