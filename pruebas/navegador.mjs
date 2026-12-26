// Recorre Husmow en Chrome con dos personas a la vez. Uso: node pruebas/navegador.mjs http://localhost:3001
// Hace falta Chrome y el servidor corriendo con los ejemplos recién cargados.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const url = process.argv[2] ?? 'http://localhost:3001';
const navegador = await chromium.launch({ channel: 'chrome' });
const errores = [];

async function abrir(viewport) {
  const p = await (await navegador.newContext({ viewport, locale: 'es-BO' })).newPage();
  p.setDefaultTimeout(10_000);
  p.on('pageerror', (e) => errores.push(e.message));
  await p.goto(url);
  return p;
}
async function entrar(p, quien) {
  await p.getByLabel('Correo').fill(`${quien}@example.com`);
  await p.getByLabel('Contraseña').fill('husmow2023');
  await p.getByRole('button', { name: 'Entrar', exact: true }).click();
  await p.locator('.publicacion').first().waitFor();
}
const paso = async (nombre, tarea) => { await tarea(); console.log(`bien: ${nombre}`); };
const ir = (p, ruta) => p.goto(`${url}/#${ruta}`);

try {
  const ana = await abrir({ width: 1360, height: 850 });
  const sara = await abrir({ width: 360, height: 740 });
  const marca = Date.now();

  await paso('avisa si la clave está mal', async () => {
    await ana.getByLabel('Correo').fill('ana@example.com');
    await ana.getByLabel('Contraseña').fill('otra');
    await ana.getByRole('button', { name: 'Entrar', exact: true }).click();
    await ana.getByRole('alert').getByText('no coinciden').waitFor();
    await entrar(ana, 'ana');
  });

  await paso('una persona nueva crea su cuenta', async () => {
    await sara.getByRole('link', { name: 'Créala aquí' }).click();
    await sara.getByLabel('Nombre').fill('Sara');
    await sara.getByLabel('Apellido').fill('Lima');
    await sara.getByLabel('Zona').selectOption('Obrajes');
    await sara.getByLabel('Correo').fill(`sara${marca}@example.com`);
    await sara.getByLabel('Contraseña').fill('una clave larga');
    await sara.getByRole('button', { name: 'Crear cuenta' }).click();
    await sara.locator('.publicacion').first().waitFor();
  });

  await paso('publica un texto con foto y otra persona le da «me gusta»', async () => {
    await sara.getByLabel('Tu publicación').fill(`Buen día, barrio ${marca}`);
    const png = await sara.screenshot();
    await sara.locator('.compositor input[type=file]').setInputFiles({ name: 'foto.png', mimeType: 'image/png', buffer: png });
    await sara.locator('.miniaturas img').waitFor();
    await sara.getByRole('button', { name: 'Publicar' }).click();
    const suya = (p) => p.locator('.publicacion', { hasText: `barrio ${marca}` });
    await suya(sara).locator('.fotos img').waitFor();
    await ana.reload();
    await suya(ana).getByRole('button', { name: 'Me gusta, 0' }).click();
    await suya(sara).getByRole('button', { name: 'Me gusta, 1' }).waitFor(); // Llega en vivo.
    await sara.getByRole('button', { name: 'Notificaciones, 1 nuevas' }).click();
    await sara.getByText('A Ana le gusta tu publicación').waitFor();
    await sara.keyboard.press('Escape');
    await sara.getByRole('button', { name: 'Notificaciones', exact: true }).waitFor();
  });

  await paso('avisa dónde vio a Toby y Ana lo ve en vivo', async () => {
    await ir(ana, '/publicacion/aviso-toby');
    await ir(sara, '/publicacion/aviso-toby');
    await sara.getByRole('button', { name: 'La vi', exact: true }).click();
    const dialogo = sara.getByRole('dialog');
    await dialogo.getByLabel('Zona').selectOption('Obrajes');
    await dialogo.getByLabel('¿Qué viste?').fill(`Está en el parque ${marca}`);
    await dialogo.getByRole('button', { name: 'Avisar que la vi' }).click();
    await ana.locator('.recorrido', { hasText: `parque ${marca}` }).waitFor();
  });

  await paso('conversan en vivo', async () => {
    await sara.getByRole('button', { name: 'Escribir a Ana' }).click();
    await sara.getByLabel('Tu mensaje').fill('Sigue en el parque.');
    await sara.getByRole('button', { name: 'Enviar' }).click();
    await ana.getByRole('link', { name: /Mensajes, \d+ sin leer/ }).click();
    await ana.locator('.charla', { hasText: 'Sigue en el parque.' }).first().click();
    await ana.locator('.conversacion li', { hasText: 'Sigue en el parque.' }).waitFor();
    await ana.getByLabel('Tu mensaje').fill('Voy para allá.');
    await ana.keyboard.press('Enter');
    await sara.locator('.conversacion li', { hasText: 'Voy para allá.' }).waitFor();
  });

  await paso('crea el perfil de su mascota y publica su aviso', async () => {
    await ir(sara, '/mascota/nueva');
    await sara.getByLabel('Nombre').fill('Kira');
    await sara.getByLabel('Gato').check();
    await sara.getByLabel('Descripción (opcional)').fill('Le falta un pedacito de oreja.');
    await sara.getByRole('button', { name: 'Guardar' }).click();
    await sara.getByRole('link', { name: 'Kira se perdió' }).click();
    assert.equal(await sara.getByLabel('Nombre de tu mascota').inputValue(), 'Kira');
    await sara.getByRole('button', { name: 'Publicar aviso' }).click();
    await sara.locator('.cartel.perdida', { hasText: 'Kira' }).waitFor();
    await sara.getByRole('button', { name: 'Ya está en casa' }).click();
    await sara.getByLabel('¿Cómo fue?').fill('Dormía en el ropero.');
    await sara.getByRole('button', { name: 'Marcar que volvió' }).click();
    await sara.locator('.cartel.reunida').waitFor();
    await sara.getByRole('button', { name: 'Más opciones' }).click();
    await sara.getByRole('button', { name: 'Borrar publicación' }).click();
    await sara.getByRole('button', { name: 'Borrar', exact: true }).click();
    await sara.locator('.compositor').waitFor();
  });

  await paso('nada se sale de la pantalla en el celular', async () => {
    for (const ruta of ['/', '/mapa', '/mensajes', '/ajustes', '/ayuda', '/aviso/perdida', '/aviso/encontrada', '/perfil/ana', '/mascota/toby', '/publicacion/aviso-toby']) {
      await ir(sara, ruta);
      await sara.waitForTimeout(400);
      assert.ok(await sara.evaluate(() => document.documentElement.scrollWidth <= innerWidth), ruta);
    }
  });

  await paso('al salir solo se pueden mirar los avisos', async () => {
    await ana.getByRole('button', { name: 'Cuenta de Ana Quiroga' }).click();
    await ana.getByRole('button', { name: 'Cerrar sesión' }).click();
    await ana.getByRole('link', { name: 'Ver los avisos sin entrar' }).click();
    await ana.locator('.publicacion').first().waitFor();
    await ir(ana, '/mensajes');
    await ana.getByLabel('Correo').waitFor();
  });
  assert.deepEqual(errores, []);
} finally {
  await navegador.close();
}
