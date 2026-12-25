import { useEffect } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { Acerca } from './paginas/Acerca';
import { Detalle } from './paginas/Detalle';
import { FormularioFicha, MisMascotas } from './paginas/MisMascotas';
import { Inicio } from './paginas/Inicio';
import { Novedades } from './paginas/Novedades';
import { Publicar } from './paginas/Publicar';

export function App() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  return (
    <>
      <header className="cabecera"><div>
        <Link to="/" className="marca"><img src="./icono.svg" alt="" width="38" height="38" />Husmow</Link>
        <nav aria-label="Principal">
          <NavLink to="/" end>Avisos</NavLink>
          <NavLink to="/novedades">Novedades</NavLink>
          <NavLink to="/mis-mascotas">Mis mascotas</NavLink>
          <NavLink to="/acerca">Cómo funciona</NavLink>
        </nav>
      </div></header>
      <main>
        <Routes>
          <Route path="/" element={<Inicio />} />
          <Route path="/aviso/:id" element={<Detalle key={pathname} />} />
          <Route path="/perdi" element={<Publicar key="perdida" tipo="perdida" />} />
          <Route path="/encontre" element={<Publicar key="encontrada" tipo="encontrada" />} />
          <Route path="/novedades" element={<Novedades />} />
          <Route path="/mis-mascotas" element={<MisMascotas />} />
          <Route path="/mis-mascotas/:id" element={<FormularioFicha key={pathname} />} />
          <Route path="/acerca" element={<Acerca />} />
          <Route path="*" element={<NoExiste />} />
        </Routes>
      </main>
      <footer className="pie">
        <p>Esto es una demostración: las mascotas y las personas son inventadas, y lo que publiques queda solo en este navegador.</p>
      </footer>
    </>
  );
}

export function NoExiste() {
  return (
    <section className="hoja angosta">
      <title>Aviso no encontrado | Husmow</title>
      <h1>Este aviso no está aquí</h1>
      <p>Puede que lo hayan borrado, o que se haya publicado desde otro navegador.</p>
      <Link className="boton" to="/">Ver todos los avisos</Link>
    </section>
  );
}
