import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ZONAS } from '../../nucleo/catalogo.ts';
import { haceDias } from '../../nucleo/fechas.ts';
import type { EnMuro, Mascota, Punto, Tipo } from '../../nucleo/tipos.ts';
import { Cartel, type DatosAviso } from '../componentes/Cartel.tsx';
import { ElegirLugar } from '../componentes/ElegirLugar.tsx';
import { Senas } from '../componentes/Senas.tsx';
import { Espera, Formulario, Foto, nombreCompleto, Tarjeta, useYo } from '../componentes/comunes.tsx';
import { hacer, useDatos } from '../datos/pedir.ts';

type Borrador = DatosAviso & { punto: Punto; foto?: string; texto: string; mascotaId?: string };

const deMascota = (m: Mascota): Partial<Borrador> => ({
  mascotaId: m.id, nombre: m.nombre, foto: m.foto, texto: m.descripcion,
  especie: m.especie, color: m.color, color2: m.color2, patron: m.patron, orejas: m.orejas, tamano: m.tamano, sexo: m.sexo,
});

export function NuevoAviso({ tipo }: { tipo: Tipo }) {
  const { datos: mascotas, error } = useDatos<Mascota[]>('/mascotas');
  if (!mascotas) return <div className="columnas una"><Espera error={error} alto={24} /></div>;
  return <FormAviso key={tipo} tipo={tipo} mascotas={tipo === 'perdida' ? mascotas : []} />;
}

function FormAviso({ tipo, mascotas }: { tipo: Tipo; mascotas: Mascota[] }) {
  const yo = useYo()!;
  const navegar = useNavigate();
  const [parametros] = useSearchParams();
  const perdida = tipo === 'perdida';
  const hoy = haceDias(0);
  const [error, setError] = useState('');
  const [b, setB] = useState<Borrador>(() => {
    const elegida = mascotas.find((m) => m.id === parametros.get('mascota'));
    return {
      tipo, nombre: '', especie: 'perro', color: 'canela', color2: 'blanco', patron: 'pecho', orejas: 'caidas', tamano: 'mediano',
      sexo: perdida ? 'macho' : 'no se sabe', fecha: hoy, zona: yo.zona, punto: ZONAS[yo.zona], texto: '', contacto: nombreCompleto(yo), ...(elegida && deMascota(elegida)),
    };
  });
  const poner = (cambio: Partial<Borrador>) => setB((x) => ({ ...x, ...cambio }));
  const titulo = perdida ? 'Perdí a mi mascota' : 'Encontré una mascota';

  return (
    <div className="aviso nuevo">
      <title>{`${titulo} | Husmow`}</title>
      <aside className="columna-cartel solo-ancho" aria-label="Así se verá el cartel">
        <Cartel aviso={{ ...b, nombre: b.nombre || (perdida ? 'Su nombre' : '') }} foto={b.foto} descripcion={b.texto || 'Aquí irá la descripción.'} />
      </aside>
      <Tarjeta>
        <h1>{titulo}</h1>
        {mascotas.length > 0 && (
          <div className="elegir-mascota" role="group" aria-label="¿Quién se perdió?">
            {mascotas.map((m) => <button key={m.id} type="button" aria-pressed={b.mascotaId === m.id} onClick={() => poner(deMascota(m))}><Foto de={m} lado={44} />{m.nombre}</button>)}
          </div>
        )}
        <Formulario clase="campos" boton="Publicar aviso" alEnviar={async () => {
          const { foto, texto, mascotaId, ...aviso } = b;
          const p = await hacer<EnMuro>('POST', '/publicaciones', { texto, mascotaId, fotos: foto ? [foto] : [], aviso });
          navegar(`/publicacion/${p.id}`, { replace: true });
        }}>
          {perdida && <label>Nombre de tu mascota<input required maxLength={40} value={b.nombre} onChange={(e) => poner({ nombre: e.target.value })} /></label>}
          <Senas valor={b} alCambiar={poner} alFallar={setError} />
          {error && <p className="error" role="alert">{error}</p>}
          <fieldset>
            <legend>{perdida ? 'Dónde y cuándo se perdió' : 'Dónde y cuándo la encontraste'}</legend>
            <label>Fecha<input type="date" required max={hoy} value={b.fecha} onChange={(e) => poner({ fecha: e.target.value })} /></label>
            <ElegirLugar zona={b.zona} punto={b.punto} alCambiar={(zona, punto) => poner({ zona, punto })} ayuda="Toca el mapa para afinar. Marca una esquina cercana, no tu casa." />
          </fieldset>
          <fieldset>
            <legend>Qué debe saber quien la vea</legend>
            <label>Descripción<textarea required rows={4} maxLength={600} value={b.texto} onChange={(e) => poner({ texto: e.target.value })}
              placeholder={perdida ? 'Collar, cicatrices, si es miedosa, a qué responde' : 'Cómo está y dónde la tienen. Guarda una seña para comprobar quién es su familia'} /></label>
            <label>Contacto<input required maxLength={60} value={b.contacto} onChange={(e) => poner({ contacto: e.target.value })} aria-describedby="ayuda-contacto" /></label>
            <p className="ayuda" id="ayuda-contacto">Lo ve cualquiera: sale en el cartel y en cada tirita. Puede ser un nombre o un teléfono.</p>
          </fieldset>
        </Formulario>
      </Tarjeta>
    </div>
  );
}
