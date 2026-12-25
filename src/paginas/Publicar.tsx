import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Cartel, type DatosCartel } from '../componentes/Cartel';
import { ElegirLugar } from '../componentes/ElegirLugar';
import { Senas } from '../componentes/Senas';
import { publicar, useFichas } from '../datos/almacen';
import { ZONAS } from '../datos/catalogo';
import { haceDias } from '../datos/fechas';
import type { Punto, Tipo } from '../datos/tipos';

type Borrador = DatosCartel & { punto: Punto };

export function Publicar({ tipo }: { tipo: Tipo }) {
  const navegar = useNavigate();
  const perdida = tipo === 'perdida';
  const hoy = haceDias(0);
  const [error, setError] = useState('');
  const [parametros] = useSearchParams();
  const fichas = useFichas();
  const ficha = perdida ? fichas.find((f) => f.id === parametros.get('ficha')) : undefined;
  const [b, setB] = useState<Borrador>({
    tipo, nombre: '', especie: 'perro', color: 'canela', color2: 'blanco', patron: 'pecho', orejas: 'caidas', tamano: 'mediano',
    sexo: perdida ? 'macho' : 'no se sabe', fecha: hoy, zona: 'Sopocachi', punto: ZONAS.Sopocachi, descripcion: '', contacto: '',
    ...(ficha && { ...ficha, id: undefined, punto: ZONAS[ficha.zona] }),
  });
  const poner = (cambio: Partial<Borrador>) => setB((x) => ({ ...x, ...cambio }));

  function enviar(e: FormEvent) {
    e.preventDefault();
    try {
      const limpio = { ...b, nombre: b.nombre.trim(), descripcion: b.descripcion.trim(), contacto: b.contacto.trim() };
      navegar(`/aviso/${publicar(limpio)}`);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="publicar">
      <title>{`${perdida ? 'Perdí a mi mascota' : 'Encontré una mascota'} | Husmow`}</title>
      <form className="hoja" onSubmit={enviar}>
        <h1>{perdida ? 'Perdí a mi mascota' : 'Encontré una mascota'}</h1>
        {ficha && <p>Las señas de {ficha.nombre} ya están puestas. Marca dónde se perdió y publica.</p>}
        <Senas valor={b} alCambiar={poner} alFallar={setError} />

        <fieldset>
          <legend>{perdida ? 'Dónde y cuándo se perdió' : 'Dónde y cuándo la encontraste'}</legend>
          <label>Fecha<input type="date" required max={hoy} value={b.fecha} onChange={(e) => poner({ fecha: e.target.value })} /></label>
          <ElegirLugar zona={b.zona} punto={b.punto} alCambiar={(zona, punto) => poner({ zona, punto })} ayuda="Toca el mapa para afinar. Marca una esquina cercana, no tu casa." />
        </fieldset>

        <fieldset>
          <legend>Qué debe saber quien la vea</legend>
          {perdida && <label>Nombre de tu mascota<input required maxLength={24} value={b.nombre} onChange={(e) => poner({ nombre: e.target.value })} /></label>}
          <label>Descripción
            <textarea required rows={4} maxLength={280} value={b.descripcion} onChange={(e) => poner({ descripcion: e.target.value })}
              placeholder={perdida ? 'Collar, cicatrices, si es miedosa, a qué responde' : 'Cómo está y dónde la tienen. Guarda una seña para comprobar quién es su familia'} />
          </label>
          <label>Contacto
            <input required maxLength={40} value={b.contacto} onChange={(e) => poner({ contacto: e.target.value })} aria-describedby="ayuda-contacto" />
          </label>
          <p className="ayuda" id="ayuda-contacto">Sale en el cartel y en cada tirita. Puede ser un nombre o un teléfono.</p>
        </fieldset>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="boton ancho">Publicar aviso</button>
      </form>
      <aside aria-label="Así se verá tu cartel"><Cartel aviso={{ ...b, nombre: b.nombre || (perdida ? 'Su nombre' : ''), descripcion: b.descripcion || 'Aquí irá la descripción.' }} grande /></aside>
    </div>
  );
}
