import { Link } from 'react-router-dom';
import { Tarjeta } from '../componentes/comunes.tsx';

const PREGUNTAS: [string, React.ReactNode][] = [
  ['¿Cómo aviso que se perdió mi mascota?', <>En el inicio, toca <Link to="/aviso/perdida">Se perdió</Link>. Si ya tiene su perfil, elígela y sus señas se llenan solas. Marca dónde se perdió y publica.</>],
  ['Encontré una mascota, ¿qué hago?', <>Toca <Link to="/aviso/encontrada">Encontré</Link> y cuenta dónde apareció. Guarda una seña que no salga en el aviso, para comprobar quién es su familia.</>],
  ['¿Cómo busco por zona?', <>El <Link to="/mapa">mapa de avisos</Link> muestra todas las que se buscan y las que alguien encontró.</>],
  ['Vi a una mascota en la calle', 'Abre su aviso y toca «La vi». El lugar que marques se suma a su recorrido y su familia recibe una notificación.'],
  ['¿Cómo se sabe si dos avisos son de la misma mascota?', 'Husmow compara el animal, los colores, las marcas, el tamaño, el lugar y los días que pasaron. Muestra en qué se parecen, pero la decisión es de ustedes.'],
  ['¿Cómo imprimo un cartel?', 'Dentro del aviso, toca «Imprimir cartel». Sale en una hoja, con las tiritas para arrancar.'],
  ['¿Cómo borro una publicación?', 'En tu publicación, abre el menú de los tres puntos y elige «Borrar publicación».'],
];

export const Ayuda = () => (
  <div className="columnas una">
    <title>Ayuda | Husmow</title>
    <Tarjeta clase="lectura">
      <p className="marca">Husmow</p>
      <h1>Preguntas frecuentes</h1>
      {PREGUNTAS.map(([p, r]) => <section key={p}><h2>{p}</h2><p>{r}</p></section>)}
    </Tarjeta>
  </div>
);

export const Acerca = () => (
  <div className="columnas una">
    <title>Acerca de Husmow</title>
    <Tarjeta clase="lectura">
      <p className="marca">Husmow</p>
      <h1>Acerca de Husmow</h1>
      <p>El nombre viene de «Have U Seen Me-ow?». Es una red social para encontrar mascotas: cada una tiene su perfil, y cuando alguna se pierde o aparece, los vecinos ayudan desde el muro.</p>
      <p>La hicimos Cesar Vera, Ignacio Garcia y Christian Mendoza en la universidad, en 2023.</p>
      <h2>Antes de publicar</h2>
      <p>El nombre de tu cuenta, tu zona y lo que publiques lo puede ver cualquiera. En los avisos marca una esquina cercana y no tu casa. Los mensajes los ven solo las dos personas que conversan.</p>
      <h2>Contacto</h2>
      <p>El código está en <a href="https://github.com/cesarveraa/husmow">GitHub</a>. Para escribirnos: <a href="mailto:cesar.vera.andrade@gmail.com">cesar.vera.andrade@gmail.com</a>.</p>
    </Tarjeta>
  </div>
);
