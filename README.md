# Husmow

Red social para encontrar mascotas perdidas. El nombre viene de **«Have U Seen Me-ow?»**.

Cada mascota tiene su perfil. Si se pierde, su familia publica un aviso, los vecinos marcan en el mapa dónde la vieron y Husmow busca si alguien ya encontró una parecida. Tiene muro, comentarios, mensajes en vivo y notificaciones, con su propio servidor y base de datos.

**[Ver la demostración](https://cesarveraa.github.io/husmow/)** (entra como Ana con un botón; las personas y las mascotas son inventadas)

![Inicio de Husmow](docs/inicio.png)

## Qué se puede hacer

- **Publicar en el muro** textos y fotos, comentar, dar «me gusta» y seguir a otras personas.
- **Crear el perfil de tu mascota**, con sus señas y su propio muro. Sin foto, se dibuja sola con su color, sus marcas y sus orejas.
- **Avisar que se perdió o que encontraste una.** Con el perfil hecho, el aviso ya viene casi lleno.
- **Marcar dónde la viste.** El lugar se suma a su recorrido y a su familia le llega una notificación.
- **Enterarte de las parecidas.** Cuando alguien publica una mascota que se parece a la tuya, te avisa y dice en qué coinciden.
- **Conversar en vivo** con quien la encontró.
- **Imprimir el cartel** en una hoja, con las tiritas para arrancar.
- **Ver todos los avisos en el mapa**, aunque no tengas cuenta.
- **Contar que volvió a casa.** Se enteran quienes ayudaron a buscarla.
- Tema claro y oscuro.

| Aviso, cartel y parecidas | Mensajes |
| :---: | :---: |
| ![Aviso de Toby](docs/aviso.png) | ![Mensajes](docs/mensajes.png) |

![Perfil de una mascota](docs/perfil.png)

En el celular:

| Inicio | Aviso | Mensajes |
| :---: | :---: | :---: |
| <img src="docs/celular-inicio.png" alt="Inicio en el celular" width="230"> | <img src="docs/celular-aviso.png" alt="Aviso en el celular" width="230"> | <img src="docs/celular-mensajes.png" alt="Mensajes en el celular" width="230"> |

## Correrlo en tu computadora

Con Docker:

```bash
git clone https://github.com/cesarveraa/husmow.git
cd husmow
docker compose up -d --build --wait
docker compose exec husmow node servidor/ejemplos.ts
```

Abre http://localhost:3001 y entra con `ana@example.com`, `bruno@example.com` o `andrea@example.com`; la contraseña es `husmow2023`. Prueba con dos cuentas en dos navegadores para ver los mensajes en vivo. Los ejemplos son solo para probar: no los cargues en un servidor público, porque su contraseña está aquí.

Para programar, con Node.js 24 y una base MongoDB en el puerto 27017:

```bash
npm install
npm run ejemplos   # personas y mascotas de prueba
npm run servidor   # en una terminal
npm run dev        # en otra
```

`npm run demo` abre la versión que corre sin servidor.

## Cómo funciona

```mermaid
flowchart LR
  P["Página<br/>React"] -->|"API REST"| S["Servidor<br/>Express"]
  S -->|"mensajes y avisos en vivo<br/>Socket.IO"| P
  S --> N["Reglas<br/>nucleo/"]
  N --> B[("MongoDB")]
  S --> F["Fotos"]
```

Las reglas (quién puede hacer qué, los avisos, las parecidas, las notificaciones) están en [`nucleo/`](nucleo/) y no dependen de dónde corren. El servidor las usa con MongoDB; la demostración en línea usa las mismas dentro del navegador, con los datos en memoria.

| Parte | Qué resuelve |
| --- | --- |
| [`nucleo/api.ts`](nucleo/api.ts) | Las rutas de la API y sus permisos |
| [`nucleo/coincidencias.ts`](nucleo/coincidencias.ts) | La comparación entre avisos |
| [`servidor/app.ts`](servidor/app.ts) | Sesiones, límite de intentos, fotos y eventos en vivo |
| [`servidor/mongo.ts`](servidor/mongo.ts) | Consultas e índices de MongoDB |
| [`servidor/fotos.ts`](servidor/fotos.ts) | Achica cada foto y le quita los datos ocultos, como la ubicación |
| [`src/`](src/) | La página, con React, TypeScript, Vite y Leaflet |

Las contraseñas se guardan cifradas con scrypt. La sesión es un JWT en una galleta que la página no puede leer. El mapa es de [OpenStreetMap](https://www.openstreetmap.org/copyright).

Para publicarlo en un dominio, ponlo detrás de un servidor con HTTPS y define `HTTPS=1` e `INTERMEDIOS=1`.

## Cómo se buscan las parecidas

Cada aviso se compara con los del tipo contrario. Se descartan los de otro animal y los de una mascota encontrada antes de que la otra se perdiera. El resto suma puntos, hasta 100:

| Seña | Puntos |
| --- | ---: |
| Color principal | hasta 30 |
| Distancia al lugar donde se perdió o donde la vieron | hasta 25 |
| Marcas y su color | hasta 15 |
| Tamaño | hasta 10 |
| Días entre un aviso y otro | hasta 10 |
| Orejas | 5 |
| Sexo | 5, o resta 15 si es distinto |

Desde 55 puntos se muestra como parecida. Los pesos los elegimos a mano, no salen de datos reales; por eso la página siempre dice en qué coincide y deja la decisión a la persona. El código está en [`nucleo/coincidencias.ts`](nucleo/coincidencias.ts).

## La IA de las fotos

En el proyecto original, una IA revisaba si en la foto de cada publicación nueva había una mascota. **Ese modelo ya no está disponible y no viene en este repositorio**: esta versión acepta cualquier imagen. En [`src/datos/foto.ts`](src/datos/foto.ts) está comentado el lugar donde se conectaría uno nuevo.

## Pruebas

```bash
npm test                 # reglas, permisos y servidor
npm run test:navegador   # dos personas a la vez en Chrome, con el servidor corriendo
```

Con `MONGO_PRUEBAS=mongodb://127.0.0.1:27017`, las mismas pruebas corren también contra MongoDB. En cada cambio, GitHub Actions corre todas y publica la demostración.

## Historia

Husmow empezó en 2023 como proyecto de la universidad, con MongoDB, Express, React y Node. En 2024 se presentó en la FUNCTEC, la feria de ciencia y tecnología de la UCB. Ese código está en [`version-original/`](version-original/) y todavía se puede correr.

![Versión de 2023](docs/version-original.png)

Esta versión conserva su diseño y sus colores: la barra con el buscador, las tres columnas, los perfiles de mascotas y el chat. Se agregaron los avisos con cartel, el recorrido en el mapa, las parecidas, el diseño para celular, las pruebas y un servidor nuevo.

## Fotos

Las fotos de las mascotas de ejemplo son de dominio público (CC0). Los nombres y las historias son inventados.

| Aviso | Origen |
| --- | --- |
| Toby | [rawpixel](https://www.rawpixel.com/image/6038754/photo-image-background-public-domain-dog) |
| Perro de Obrajes | [rawpixel](https://www.rawpixel.com/image/6064399/free-public-domain-cc0-photo) |
| Canela | [rawpixel](https://www.rawpixel.com/image/5975211/brown-dog-with-snow-his-nose) |
| Luna | [Raffael Herrmann, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Panting-dog-No.3.jpg) |
| Mishi | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Orange_tabby_cat-932269.jpg) |
| Gata de San Pedro | [Wilfredo Rodríguez, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Cat_in_Quebec_city.jpg) |
| Conejo de Los Pinos | [Joselodos, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:White_rabbit_with_blue_eyes_on_a_rock.jpg) |
| Paco | [StockSnap](https://stocksnap.io/photo/FE9E922C69) |

Los íconos son de [Material Icons](https://github.com/google/material-design-icons), de Google (Apache 2.0).

## Límites

- En la demostración en línea, lo que publiques queda en tu navegador y nadie más lo ve. Se reinicia a la semana.
- No hay correo para recuperar la contraseña ni herramientas de moderación.
- Al borrar una publicación, el archivo de su foto queda guardado en el servidor.
- La versión de 2023 también aceptaba video y archivos; esta solo fotos.
- Las zonas de la lista son de La Paz, con ubicaciones aproximadas.
- Se probó en Chrome, en tamaño de escritorio y de celular.

## Equipo

- Cesar Vera
- Ignacio Garcia
- Christian Mendoza

## Contacto

Cesar Vera: [LinkedIn](https://www.linkedin.com/in/cesar-mateo-vera) o [cesar.vera.andrade@gmail.com](mailto:cesar.vera.andrade@gmail.com).
