import L from 'leaflet';
import { useEffect, useRef } from 'react';
import type { Punto } from '../../nucleo/tipos.ts';

export interface Marca { punto: Punto; texto: string; clase: string; alElegir?: () => void }

interface Props {
  marcas: Marca[];
  nombre: string;
  /** Une las marcas en orden: el recorrido de una mascota. */
  ruta?: boolean;
  alTocar?: (p: Punto) => void;
}

const icono = (clase: string) => L.divIcon({ className: '', html: `<span class="pin ${clase}"></span>`, iconSize: [30, 38], iconAnchor: [15, 37], tooltipAnchor: [0, -34] });

export function Mapa({ marcas, nombre, ruta = false, alTocar }: Props) {
  const caja = useRef<HTMLDivElement>(null);
  const mapa = useRef<L.Map>(null);
  const capa = useRef<L.LayerGroup>(null);
  const encuadrar = useRef(() => {});
  const tocar = useRef(alTocar);
  useEffect(() => { tocar.current = alTocar; });

  useEffect(() => {
    const elemento = caja.current!;
    const m = L.map(elemento, { scrollWheelZoom: false }).setView([-16.51, -68.11], 13);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(m);
    m.on('click', (e) => tocar.current?.({ lat: e.latlng.lat, lng: e.latlng.lng }));
    capa.current = L.layerGroup().addTo(m);
    mapa.current = m;
    // Dentro de un diálogo cerrado el mapa mide cero: al abrirse se ajusta y se vuelve a centrar.
    let visible = elemento.clientWidth > 0;
    const medidor = new ResizeObserver(() => {
      m.invalidateSize({ animate: false });
      const ahora = elemento.clientWidth > 0;
      if (ahora && !visible) encuadrar.current();
      visible = ahora;
    });
    medidor.observe(elemento);
    return () => { medidor.disconnect(); m.remove(); };
  }, []);

  // Las marcas se comparan por contenido: el arreglo es nuevo en cada dibujo.
  const firma = JSON.stringify(marcas.map(({ punto, texto, clase }) => [punto, texto, clase]));
  useEffect(() => {
    const [m, c] = [mapa.current!, capa.current!];
    c.clearLayers();
    if (ruta && marcas.length > 1) L.polyline(marcas.map((x) => x.punto), { color: '#7b12b0', weight: 4, dashArray: '2 9' }).addTo(c);
    for (const x of marcas) {
      const texto = document.createElement('span');
      texto.textContent = x.texto;
      const marca = L.marker(x.punto, { icon: icono(x.clase), title: x.texto, alt: x.texto, keyboard: Boolean(x.alElegir), interactive: Boolean(x.alElegir) || !alTocar });
      marca.bindTooltip(texto, { direction: 'top' }).addTo(c);
      if (x.alElegir) marca.on('click', x.alElegir);
    }
    encuadrar.current = () => {
      if (marcas.length) m.fitBounds(L.latLngBounds(marcas.map((x) => x.punto)).pad(0.25), { maxZoom: 15, animate: false });
    };
    encuadrar.current();
  }, [firma]);

  return <div ref={caja} className="mapa" role="region" aria-label={nombre} />;
}
