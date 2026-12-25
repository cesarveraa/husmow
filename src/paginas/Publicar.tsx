import { useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Cartel, type DatosCartel } from '../componentes/Cartel';
import { ElegirLugar } from '../componentes/ElegirLugar';
import { publicar } from '../datos/almacen';
import { COLORES, COLORES_DE, ESPECIES, OREJAS, PATRONES, SEXOS, TAMANOS, ZONAS } from '../datos/catalogo';
import { haceDias } from '../datos/fechas';
import { prepararFoto } from '../datos/foto';
import type { Color, Especie, Punto, Tipo } from '../datos/tipos';

type Borrador = DatosCartel & { punto: Punto };

export function Publicar({ tipo }: { tipo: Tipo }) {
  const navegar = useNavigate();
  const perdida = tipo === 'perdida';
  const hoy = haceDias(0);
  const [error, setError] = useState('');
  const [b, setB] = useState<Borrador>({
    tipo, nombre: '', especie: 'perro', color: 'canela', color2: 'blanco', patron: 'pecho', orejas: 'caidas', tamano: 'mediano',
    sexo: perdida ? 'macho' : 'no se sabe', fecha: hoy, zona: 'Sopocachi', punto: ZONAS.Sopocachi, descripcion: '', contacto: '',
  });
  const poner = (cambio: Partial<Borrador>) => setB((x) => ({ ...x, ...cambio }));

  function cambiarEspecie(especie: Especie) {
    const colores = COLORES_DE[especie];
    poner({
      especie,
      color: colores.includes(b.color) ? b.color : colores[0],
      color2: colores.includes(b.color2) ? b.color2 : colores[1],
      orejas: especie === 'perro' ? 'caidas' : 'paradas',
    });
  }

  async function elegirFoto(e: ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0];
    e.target.value = '';
    if (!archivo) return;
    try {
      poner({ foto: await prepararFoto(archivo) });
      setError('');
    } catch (err) {
      setError((err as Error).message);
    }
  }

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
        <fieldset>
          <legend>Cómo es</legend>
          <Opciones titulo="Animal" nombre="especie" valor={b.especie} opciones={ESPECIES} alElegir={cambiarEspecie} />
          <Colores titulo="Color principal" nombre="color" valor={b.color} especie={b.especie} alElegir={(color) => poner({ color })} />
          <Opciones titulo="Marcas" nombre="patron" valor={b.patron} opciones={PATRONES} alElegir={(patron) => poner({ patron })} />
          {b.patron !== 'liso' && <Colores titulo="Color de las marcas" nombre="color2" valor={b.color2} especie={b.especie} alElegir={(color2) => poner({ color2 })} />}
          {(b.especie === 'perro' || b.especie === 'conejo') && <Opciones titulo="Orejas" nombre="orejas" valor={b.orejas} opciones={OREJAS} alElegir={(orejas) => poner({ orejas })} />}
          <Opciones titulo="Tamaño" nombre="tamano" valor={b.tamano} opciones={TAMANOS} alElegir={(tamano) => poner({ tamano })} />
          <Opciones titulo="Sexo" nombre="sexo" valor={b.sexo} opciones={SEXOS} alElegir={(sexo) => poner({ sexo })} />
          <div className="foto-campo">
            <label className="boton borde">{b.foto ? 'Cambiar foto' : 'Subir una foto'}<input type="file" accept="image/*" onChange={elegirFoto} /></label>
            {b.foto && <button type="button" className="boton borde" onClick={() => poner({ foto: undefined })}>Usar el dibujo</button>}
            <p className="ayuda">Si no tienes foto, el cartel usa el dibujo que armas aquí.</p>
          </div>
        </fieldset>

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

interface OpcionesProps<T extends string> { titulo: string; nombre: string; valor: T; opciones: Record<T, string>; alElegir: (v: T) => void }

function Opciones<T extends string>({ titulo, nombre, valor, opciones, alElegir }: OpcionesProps<T>) {
  return (
    <Grupo titulo={titulo}>
      {(Object.entries(opciones) as [T, string][]).map(([v, texto]) => (
        <label key={v} className="ficha"><input type="radio" name={nombre} checked={valor === v} onChange={() => alElegir(v)} /><span>{texto}</span></label>
      ))}
    </Grupo>
  );
}

function Colores({ titulo, nombre, valor, especie, alElegir }: { titulo: string; nombre: string; valor: Color; especie: Especie; alElegir: (c: Color) => void }) {
  return (
    <Grupo titulo={titulo}>
      {COLORES_DE[especie].map((c) => (
        <label key={c} className="ficha"><input type="radio" name={nombre} checked={valor === c} onChange={() => alElegir(c)} />
          <span><i style={{ background: COLORES[c].hex }} />{COLORES[c].nombre}</span></label>
      ))}
    </Grupo>
  );
}

const Grupo = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <fieldset className="grupo"><legend>{titulo}</legend><div>{children}</div></fieldset>
);
