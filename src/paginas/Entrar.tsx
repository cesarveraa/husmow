import { Link } from 'react-router-dom';
import { ZONAS } from '../../nucleo/catalogo.ts';
import { DEMO, hacer } from '../datos/pedir.ts';
import { Formulario, intentar } from '../componentes/comunes.tsx';

const entrar = (correo: string, clave: string) => hacer('POST', '/entrar', { correo, clave });

export function Entrar({ registro = false }: { registro?: boolean }) {
  return (
    <main className="portada">
      <title>{`${registro ? 'Crear una cuenta' : 'Entrar'} | Husmow`}</title>
      <section>
        <h1>Te damos la bienvenida a Husmow.</h1>
        <p>Husmow ayuda a las familias a encontrar a sus mascotas perdidas. Crea el perfil de la tuya con su raza, su edad y sus señas. Si un día se pierde, su aviso ya está casi listo y los vecinos de la zona pueden contar dónde la vieron.</p>
        <Link to="/mapa">Ver los avisos sin entrar</Link>
      </section>
      <section>
        <p className="marca">Husmow</p>
        <p>{registro ? 'Crea tu cuenta y cuida a los tuyos.' : 'Aquí puedes encontrar a tu compañero perdido.'}</p>
        {DEMO && !registro && (
          <div className="entrar-demo">
            <button type="button" className="boton ancho" onClick={() => intentar(() => entrar('ana@example.com', ''))}>Entrar como Ana</button>
            <p>Es una demostración: las personas son inventadas y lo que publiques queda solo en este navegador.</p>
          </div>
        )}
        {registro ? (
          <Formulario key="registro" clase="campos" boton="Crear cuenta" alEnviar={(d) => hacer('POST', '/registro', d)}>
            <div className="dos">
              <label>Nombre<input name="nombre" required maxLength={40} autoComplete="given-name" /></label>
              <label>Apellido<input name="apellido" required maxLength={40} autoComplete="family-name" /></label>
            </div>
            <label>Zona<select name="zona">{Object.keys(ZONAS).map((z) => <option key={z}>{z}</option>)}</select></label>
            <label>Ocupación (opcional)<input name="ocupacion" maxLength={60} /></label>
            <Correo />
            <label>Contraseña, de 8 letras o más<input name="clave" type="password" required minLength={8} maxLength={200} autoComplete="new-password" /></label>
          </Formulario>
        ) : (
          <Formulario key="entrar" clase="campos" boton="Entrar" alEnviar={(d) => entrar(d.correo, d.clave)}>
            <Correo />
            <label>Contraseña<input name="clave" type="password" required autoComplete="current-password" /></label>
          </Formulario>
        )}
        <p>{registro ? <Link to="/entrar">¿Ya tienes una cuenta? Entra aquí.</Link> : <Link to="/registro">¿No tienes una cuenta? Créala aquí.</Link>}</p>
        <p><Link to="/acerca">Acerca de Husmow</Link></p>
      </section>
    </main>
  );
}

const Correo = () => <label>Correo<input name="correo" type="email" required maxLength={120} autoComplete="email" /></label>;
