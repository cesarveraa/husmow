import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ZONAS } from '../../nucleo/catalogo.ts';
import { decir, Formulario, Foto, intentar, Tarjeta, useYo } from '../componentes/comunes.tsx';
import { hacer } from '../datos/pedir.ts';
import { subirFoto } from '../datos/foto.ts';

export function Ajustes() {
  const yo = useYo()!;
  const navegar = useNavigate();
  const [foto, setFoto] = useState(yo.foto);
  return (
    <div className="columnas una">
      <title>Mi cuenta | Husmow</title>
      <Tarjeta>
        <h1>Mi cuenta</h1>
        <div className="foto-campo">
          <Foto de={{ ...yo, foto }} lado={90} />
          <label className="boton claro">{foto ? 'Cambiar foto' : 'Subir una foto'}<input type="file" accept="image/*" onChange={(e) => {
            const archivo = e.target.files?.[0];
            e.target.value = '';
            if (archivo) intentar(async () => setFoto(await subirFoto(archivo)));
          }} /></label>
          {foto && <button type="button" className="boton claro" onClick={() => setFoto(undefined)}>Quitar foto</button>}
        </div>
        <Formulario clase="campos" boton="Guardar cambios" alEnviar={async (d) => { await hacer('PUT', '/yo', { ...d, foto }); decir('Cambios guardados.'); navegar(`/perfil/${yo.id}`); }}>
          <div className="dos">
            <label>Nombre<input name="nombre" required maxLength={40} defaultValue={yo.nombre} autoComplete="given-name" /></label>
            <label>Apellido<input name="apellido" required maxLength={40} defaultValue={yo.apellido} autoComplete="family-name" /></label>
          </div>
          <label>Zona<select name="zona" defaultValue={yo.zona}>{Object.keys(ZONAS).map((z) => <option key={z}>{z}</option>)}</select></label>
          <label>Ocupación (opcional)<input name="ocupacion" maxLength={60} defaultValue={yo.ocupacion} /></label>
        </Formulario>
      </Tarjeta>
      <Tarjeta titulo="Cambiar la contraseña">
        <Formulario clase="campos" boton="Cambiar contraseña" alEnviar={async (d) => { await hacer('PUT', '/yo/clave', d); decir('Contraseña cambiada.'); navegar(`/perfil/${yo.id}`); }}>
          <label>Contraseña actual<input name="actual" type="password" autoComplete="current-password" /></label>
          <label>Contraseña nueva, de 8 letras o más<input name="nueva" type="password" required minLength={8} maxLength={200} autoComplete="new-password" /></label>
        </Formulario>
      </Tarjeta>
    </div>
  );
}
