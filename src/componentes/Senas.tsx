import type { ChangeEvent, ReactNode } from 'react';
import { COLORES, COLORES_DE, ESPECIES, OREJAS, PATRONES, SEXOS, TAMANOS } from '../datos/catalogo';
import { prepararFoto } from '../datos/foto';
import type { Color, Especie, Ficha } from '../datos/tipos';

type DatosSenas = Pick<Ficha, 'especie' | 'color' | 'color2' | 'patron' | 'orejas' | 'tamano' | 'sexo' | 'foto'>;

interface Props { valor: DatosSenas; alCambiar: (cambio: Partial<DatosSenas>) => void; alFallar: (error: string) => void }

/** Las señas de la mascota. Las usan los avisos y las fichas. */
export function Senas({ valor: b, alCambiar: poner, alFallar: setError }: Props) {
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

  return (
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
