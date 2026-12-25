import { ZONAS } from '../datos/catalogo';
import type { Punto } from '../datos/tipos';
import { Mapa } from './Mapa';

interface Props { zona: string; punto: Punto; alCambiar: (zona: string, punto: Punto) => void; ayuda: string }

/** La lista basta para elegir un lugar; el mapa sirve para afinarlo. */
export function ElegirLugar({ zona, punto, alCambiar, ayuda }: Props) {
  return (
    <div className="lugar-campo">
      <label>Zona
        <select value={zona} onChange={(e) => alCambiar(e.target.value, ZONAS[e.target.value])}>
          {Object.keys(ZONAS).map((z) => <option key={z}>{z}</option>)}
        </select>
      </label>
      <p className="ayuda">{ayuda}</p>
      <Mapa nombre="Mapa para marcar el lugar" marcas={[{ punto, texto: 'Lugar marcado', clase: 'elegido' }]} alTocar={(p) => alCambiar(zona, p)} />
    </div>
  );
}
