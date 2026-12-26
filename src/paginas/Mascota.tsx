import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ESPECIES, SEXOS, TAMANOS } from '../../nucleo/catalogo.ts';
import type { FichaMascota, Mascota as Datos } from '../../nucleo/tipos.ts';
import { aspectoEnTexto } from '../componentes/Cartel.tsx';
import { Compositor } from '../componentes/Compositor.tsx';
import { Icono } from '../componentes/Icono.tsx';
import { Muro } from '../componentes/Publicacion.tsx';
import { Senas } from '../componentes/Senas.tsx';
import { Dialogo, Espera, Formulario, Foto, intentar, Persona, Tarjeta, useYo, Vacio } from '../componentes/comunes.tsx';
import { hacer, useDatos } from '../datos/pedir.ts';

const edad = (nacio: number) => {
  const n = new Date().getFullYear() - nacio;
  return n === 0 ? 'menos de un año' : n === 1 ? '1 año' : `${n} años`;
};

export function Mascota() {
  const { id = '' } = useParams();
  const yo = useYo()!;
  const { datos: m, error } = useDatos<FichaMascota>(`/mascotas/${id}`);
  if (!m) return <div className="columnas una"><Espera error={error} alto={20} /></div>;
  const mia = yo.id === m.dueno.id;
  return (
    <div className="columnas dos-columnas">
      <title>{`${m.nombre} | Husmow`}</title>
      <div className="lado">
        <Tarjeta clase="quien">
          <div className="entre">
            <div className="persona-enlace"><Foto de={m} lado={60} /><h1 className="grande">{m.nombre}</h1></div>
            {mia && <Link className="solo-icono" to={`/mascota/${m.id}/editar`} aria-label={`Editar a ${m.nombre}`} title="Editar"><Icono nombre="editar" /></Link>}
          </div>
          <ul className="datos">
            <li><Icono nombre="huella" lado={28} />Especie: {ESPECIES[m.especie]}</li>
            {m.raza && <li><Icono nombre="huella" lado={28} />Raza: {m.raza}</li>}
            {m.nacio && <li><Icono nombre="huella" lado={28} />Edad: {edad(m.nacio)}</li>}
          </ul>
          <dl className="cifras">
            <div><dt>Sexo</dt><dd>{SEXOS[m.sexo]}</dd></div>
            <div><dt>Color</dt><dd>{aspectoEnTexto(m)}</dd></div>
            <div><dt>Tamaño</dt><dd>{TAMANOS[m.tamano]}</dd></div>
          </dl>
          {m.descripcion && <p>{m.descripcion}</p>}
          <Persona persona={m.dueno} detalle="Su familia" />
          {mia && <Link className="boton ancho" to={`/aviso/perdida?mascota=${m.id}`}>{m.nombre} se perdió</Link>}
        </Tarjeta>
      </div>
      <div className="centro">
        {mia && <Compositor mascota={m} />}
        <Muro key={m.id} consulta={{ mascota: m.id }} vacio={<Vacio titulo={`${m.nombre} todavía no tiene publicaciones`} />} />
      </div>
    </div>
  );
}

const NUEVA = { nombre: '', raza: '', nacio: '' as number | '' | undefined, descripcion: '', especie: 'perro', color: 'canela', color2: 'blanco', patron: 'pecho', orejas: 'caidas', tamano: 'mediano', sexo: 'macho' } as const;
type Borrador = Omit<Datos, 'id' | 'duenoId' | 'creado' | 'nacio'> & { nacio?: number | '' };

export function EditarMascota() {
  const { id } = useParams();
  const { datos: m, error } = useDatos<FichaMascota>(id ? `/mascotas/${id}` : null);
  if (id && !m) return <div className="columnas una"><Espera error={error} alto={20} /></div>;
  return <FormMascota key={m?.id} mascota={m} />;
}

function FormMascota({ mascota }: { mascota?: FichaMascota }) {
  const navegar = useNavigate();
  const [b, setB] = useState<Borrador>(mascota ?? NUEVA);
  const [error, setError] = useState('');
  const [borrando, setBorrando] = useState(false);
  const poner = (cambio: Partial<Borrador>) => setB((x) => ({ ...x, ...cambio }));
  const titulo = mascota ? `Editar a ${mascota.nombre}` : 'Agregar mascota';
  return (
    <div className="columnas una">
      <title>{`${titulo} | Husmow`}</title>
      <Tarjeta>
        <div className="entre"><h1>{titulo}</h1><Foto de={{ ...b, id: 'nueva' }} lado={90} /></div>
        <Formulario clase="campos" boton="Guardar" alEnviar={async () => {
          const m = await hacer<Datos>(mascota ? 'PUT' : 'POST', mascota ? `/mascotas/${mascota.id}` : '/mascotas', b);
          navegar(`/mascota/${m.id}`, { replace: true });
        }}>
          <div className="dos">
            <label>Nombre<input required maxLength={40} value={b.nombre} onChange={(e) => poner({ nombre: e.target.value })} /></label>
            <label>Raza (opcional)<input maxLength={40} value={b.raza} onChange={(e) => poner({ raza: e.target.value })} /></label>
          </div>
          <label>Año en que nació (opcional)<input type="number" min={new Date().getFullYear() - 90} max={new Date().getFullYear()} value={b.nacio ?? ''} onChange={(e) => poner({ nacio: e.target.value ? Number(e.target.value) : '' })} /></label>
          <Senas valor={b} alCambiar={poner} alFallar={setError} />
          {error && <p className="error" role="alert">{error}</p>}
          <label>Descripción (opcional)<textarea rows={3} maxLength={600} value={b.descripcion} onChange={(e) => poner({ descripcion: e.target.value })} placeholder="A qué responde, si es miedosa, cicatrices" /></label>
        </Formulario>
        {mascota && <button type="button" className="boton claro ancho" onClick={() => setBorrando(true)}>Borrar perfil</button>}
      </Tarjeta>
      <Dialogo abierto={borrando} alCerrar={() => setBorrando(false)} titulo={`¿Borrar el perfil de ${mascota?.nombre}?`}>
        <p>Sus publicaciones se quedan en tu muro. No se puede deshacer.</p>
        <div className="acciones">
          <button type="button" className="boton" onClick={async () => {
            const duenoId = mascota!.dueno.id;
            if (await intentar(() => hacer('DELETE', `/mascotas/${mascota!.id}`), 'Perfil borrado.')) navegar(`/perfil/${duenoId}`, { replace: true });
          }}>Borrar perfil</button>
          <button type="button" className="boton claro" onClick={() => setBorrando(false)}>Conservarlo</button>
        </div>
      </Dialogo>
    </div>
  );
}
