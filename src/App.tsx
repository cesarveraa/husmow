import { useEffect } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import type { Yo } from '../nucleo/tipos.ts';
import { Barra } from './componentes/Barra.tsx';
import { Dicho, Espera, Vacio, YoContexto } from './componentes/comunes.tsx';
import { escuchar, refrescar, useDatos } from './datos/pedir.ts';
import { Ajustes } from './paginas/Ajustes.tsx';
import { Detalle } from './paginas/Detalle.tsx';
import { Entrar } from './paginas/Entrar.tsx';
import { Acerca, Ayuda } from './paginas/Informacion.tsx';
import { Inicio } from './paginas/Inicio.tsx';
import { MapaDeAvisos } from './paginas/MapaDeAvisos.tsx';
import { EditarMascota, Mascota } from './paginas/Mascota.tsx';
import { Mensajes } from './paginas/Mensajes.tsx';
import { NuevoAviso } from './paginas/NuevoAviso.tsx';
import { Perfil } from './paginas/Perfil.tsx';

export function App() {
  const { datos: yo, error } = useDatos<Yo | null>('/yo');
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  const id = yo?.id;
  useEffect(() => (id ? escuchar(refrescar) : undefined), [id]);

  if (yo === undefined) return <main className="columnas una"><Espera error={error} alto={20} /></main>;
  // Quien no entró puede mirar los avisos. Para lo demás se le pide la cuenta y luego sigue donde estaba.
  if (!yo && !/^\/(publicacion\/|mapa|ayuda|acerca)/.test(pathname)) return <><Entrar registro={pathname === '/registro'} /><Dicho /></>;
  return (
    <YoContexto value={yo}>
      <Barra />
      <main key={yo?.id}>
        <Routes>
          <Route path="/publicacion/:id" element={<Detalle />} />
          <Route path="/mapa" element={<MapaDeAvisos />} />
          <Route path="/ayuda" element={<Ayuda />} />
          <Route path="/acerca" element={<Acerca />} />
          <Route path="/" element={<Inicio />} />
          <Route path="/perfil/:id" element={<Perfil />} />
          <Route path="/mascota/nueva" element={<EditarMascota />} />
          <Route path="/mascota/:id" element={<Mascota />} />
          <Route path="/mascota/:id/editar" element={<EditarMascota />} />
          <Route path="/aviso/perdida" element={<NuevoAviso tipo="perdida" />} />
          <Route path="/aviso/encontrada" element={<NuevoAviso tipo="encontrada" />} />
          <Route path="/mensajes/:id?" element={<Mensajes />} />
          <Route path="/ajustes" element={<Ajustes />} />
          <Route path="/entrar" element={<Navigate to="/" replace />} />
          <Route path="/registro" element={<Navigate to="/" replace />} />
          <Route path="*" element={<div className="columnas una"><Vacio titulo="No encontramos esta página"><Link className="boton" to="/">Ir al inicio</Link></Vacio></div>} />
        </Routes>
      </main>
      <Dicho />
    </YoContexto>
  );
}
