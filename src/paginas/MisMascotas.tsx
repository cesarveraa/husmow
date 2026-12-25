import { useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { NoExiste } from '../App';
import { Retrato } from '../componentes/Retrato';
import { Senas } from '../componentes/Senas';
import { borrarFicha, guardarFicha, useFichas } from '../datos/almacen';
import { ZONAS } from '../datos/catalogo';
import type { Ficha } from '../datos/tipos';

const Figura = ({ ficha: f }: { ficha: Omit<Ficha, 'id'> }) => (
  <div className="figura">{f.foto ? <img src={f.foto} alt={`Foto de ${f.nombre}`} /> : <Retrato {...f} titulo={`Dibujo de ${f.nombre || 'tu mascota'}`} />}</div>
);

export function MisMascotas() {
  const fichas = useFichas();
  return (
    <section className="mis-mascotas">
      <title>Mis mascotas | Husmow</title>
      <h1>Mis mascotas</h1>
      <p>Guarda sus señas ahora, con calma. Si un día se pierde, su cartel sale en un minuto.</p>
      {fichas.length > 0 && (
        <ul>
          {fichas.map((f) => (
            <li key={f.id} className="hoja">
              <Figura ficha={f} />
              <h2>{f.nombre}</h2>
              <p>Vive en {f.zona}</p>
              <div className="acciones">
                <Link className="boton amarillo" to={`/perdi?ficha=${f.id}`}>Se perdió</Link>
                <Link className="boton borde" to={`/mis-mascotas/${f.id}`}>Cambiar señas</Link>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Link className="boton menta" to="/mis-mascotas/nueva">{fichas.length ? 'Agregar otra mascota' : 'Agregar a mi mascota'}</Link>
      <p>Las fichas quedan solo en este navegador. Nadie más las ve.</p>
    </section>
  );
}

const VACIA: Omit<Ficha, 'id'> = {
  nombre: '', especie: 'perro', color: 'canela', color2: 'blanco', patron: 'pecho', orejas: 'caidas', tamano: 'mediano', sexo: 'macho', zona: 'Sopocachi', descripcion: '', contacto: '',
};

export function FormularioFicha() {
  const { id } = useParams();
  const navegar = useNavigate();
  const confirmar = useRef<HTMLDialogElement>(null);
  const nueva = id === 'nueva';
  const guardada = useFichas().find((f) => f.id === id);
  const [f, setF] = useState<Omit<Ficha, 'id'>>(guardada ?? VACIA);
  const [error, setError] = useState('');
  const poner = (cambio: Partial<Ficha>) => setF((x) => ({ ...x, ...cambio }));
  if (!nueva && !guardada) return <NoExiste />;

  function enviar(e: FormEvent) {
    e.preventDefault();
    try {
      guardarFicha({ ...f, nombre: f.nombre.trim(), descripcion: f.descripcion.trim(), contacto: f.contacto.trim() }, nueva ? undefined : id);
      navegar('/mis-mascotas');
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="publicar">
      <title>{`${nueva ? 'Agregar mascota' : f.nombre} | Husmow`}</title>
      <form className="hoja" onSubmit={enviar}>
        <h1>{nueva ? 'Agrega a tu mascota' : `Señas de ${guardada!.nombre}`}</h1>
        <Senas valor={f} alCambiar={poner} alFallar={setError} />
        <fieldset>
          <legend>Lo que diría su cartel</legend>
          <label>Nombre<input required maxLength={24} value={f.nombre} onChange={(e) => poner({ nombre: e.target.value })} /></label>
          <label>Zona donde vive
            <select value={f.zona} onChange={(e) => poner({ zona: e.target.value })}>{Object.keys(ZONAS).map((z) => <option key={z}>{z}</option>)}</select>
          </label>
          <label>Señas para reconocerla<textarea required rows={3} maxLength={280} value={f.descripcion} onChange={(e) => poner({ descripcion: e.target.value })} placeholder="Collar, cicatrices, a qué responde, qué le da miedo" /></label>
          <label>Contacto<input required maxLength={40} value={f.contacto} onChange={(e) => poner({ contacto: e.target.value })} /></label>
        </fieldset>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="acciones">
          <button className="boton">Guardar ficha</button>
          {!nueva && <button type="button" className="boton borde" onClick={() => confirmar.current?.showModal()}>Borrar ficha</button>}
        </div>
      </form>
      <aside className="hoja" aria-label="Su ficha"><Figura ficha={f} /><h2>{f.nombre || 'Su nombre'}</h2></aside>
      <dialog ref={confirmar} className="hoja angosta" aria-labelledby="titulo-borrar-ficha">
        <h2 id="titulo-borrar-ficha">¿Borrar la ficha de {guardada?.nombre}?</h2>
        <p>Si se pierde, tendrás que escribir sus señas otra vez. Los avisos que ya publicaste no cambian.</p>
        <div className="acciones">
          <button type="button" className="boton" onClick={() => { borrarFicha(id!); navegar('/mis-mascotas'); }}>Borrar ficha</button>
          <button type="button" className="boton borde" onClick={() => confirmar.current?.close()}>Conservarla</button>
        </div>
      </dialog>
    </div>
  );
}
