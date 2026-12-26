# Husmow

Avisos de mascotas perdidas y encontradas. El nombre viene de **«Have U Seen Me-ow?»**.

Un muro de fotos con las mascotas que se buscan y las que alguien encontró. Al abrir un aviso está su cartel, como los que se pegan en la calle, con tiritas para arrancar: si la viste, arrancas una y cuentas dónde, y el lugar se suma a su recorrido en el mapa.

**[Ver la demostración](https://cesarveraa.github.io/husmow/)** (con mascotas y personas inventadas)

![Muro de avisos](docs/inicio.png)

## Qué se puede hacer

- **Publicar un aviso** de una mascota perdida o encontrada. Si no hay foto, el cartel usa un dibujo que se arma con sus señas: animal, color, marcas y orejas.
- **Avisar que la viste**, marcando el lugar en el mapa.
- **Ver avisos parecidos**, con los motivos de cada coincidencia.
- **Imprimir el cartel** en una hoja, con las tiritas y el contacto.
- **Filtrar** por tipo, animal y zona, en fotos o en el mapa.
- **Conversar en cada aviso**, para dejar una pista u organizar la búsqueda, y marcar «Estoy atento».
- **Ver las novedades del barrio**: se perdió, la vieron, alguien escribió, volvió a casa. Salen solas de los avisos.
- **Guardar la ficha de tu mascota** antes de que se pierda. Si pasa, su cartel ya viene lleno.
- **Marcar que ya está en casa** y contar cómo volvió.

| Aviso y recorrido | Novedades del barrio | En el celular |
| :---: | :---: | :---: |
| ![Aviso de Toby](docs/aviso.png) | ![Novedades del barrio](docs/novedades.png) | <img src="docs/celular.png" alt="En el celular" width="220"> |

## El servidor

La demostración en línea funciona sin servidor. La aplicación completa, con su backend, está en [`version-original/`](version-original/) y se puede correr en tu computadora.

![Versión original](docs/version-original.png)

```mermaid
flowchart LR
  P["Página<br/>React"] -->|"API REST, JWT"| S["Servidor<br/>Express"]
  P <-->|"mensajes y avisos"| C["Chat<br/>Socket.IO"]
  S --> B[("MongoDB")]
  S --> A["Fotos y archivos"]
```

| Parte | Qué resuelve |
| --- | --- |
| [Cuentas](version-original/server/controllers/auth.js) | Registro e inicio de sesión, con contraseñas cifradas y JWT |
| [Publicaciones](version-original/server/controllers/posts.js) y [comentarios](version-original/server/controllers/comments.js) | Fotos, video y archivos, «me gusta» y respuestas |
| [Mascotas](version-original/server/controllers/pets.js) | Perfiles propios, cada uno con su muro |
| [Chat](version-original/socket/index.js) | Mensajes y notificaciones en vivo, en un servicio aparte |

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

Desde 55 puntos se muestra como parecida. Los pesos los elegimos a mano, no salen de datos reales; por eso la página siempre dice en qué coincide y deja la decisión a la persona. El código está en [`src/datos/coincidencias.ts`](src/datos/coincidencias.ts).

## La IA de las fotos

En el proyecto original, una IA revisaba si en la foto de cada publicación nueva había una mascota. **Ese modelo ya no está disponible y no viene en este repositorio**: esta versión acepta cualquier imagen. En [`src/datos/foto.ts`](src/datos/foto.ts) está comentado el lugar donde se conectaría uno nuevo.

## Correrlo en tu computadora

Con Node.js 22 o más nuevo:

```bash
git clone https://github.com/cesarveraa/husmow.git
cd husmow
npm install
npm run dev
```

`npm test` corre las pruebas de las coincidencias, las novedades y las fechas, y `npm run build` deja la página lista en `dist/`.

Está hecho con React, TypeScript, Vite y Leaflet. El mapa es de [OpenStreetMap](https://www.openstreetmap.org/copyright).

## Estructura

```text
src/
  datos/         avisos de ejemplo, coincidencias, novedades, fechas, fotos y guardado
  componentes/   cartel, novedad, señas, retrato dibujado y mapas
  paginas/       inicio, aviso, publicar, novedades, mis mascotas y cómo funciona
  estilos/       estilos de pantalla y de impresión
version-original/  la red social de 2023, con su servidor y su chat
```

## Historia

Husmow empezó en 2023 como proyecto de la universidad: una red social con perfiles de mascotas, publicaciones, comentarios y chat, hecha con MongoDB, Express, React y Node. En 2024 se presentó en la FUNCTEC, la feria de ciencia y tecnología de la UCB. Ese código está en [`version-original/`](version-original/) y todavía se puede correr.

Esta versión se queda con lo que ayuda a encontrar a una mascota: el muro pasó a ser las novedades del barrio, los perfiles son fichas que se convierten en cartel, y los comentarios son la conversación de cada aviso. Se agregó un diseño nuevo con las fotos por delante, los dibujos, el recorrido en el mapa, las coincidencias y el cartel para imprimir.

## Fotos

Las fotos de los avisos de ejemplo son de dominio público (CC0). Los nombres y las historias son inventados.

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

## Límites

- Es una demostración sin servidor: lo que publiques queda en tu navegador y nadie más lo ve.
- No hay cuentas ni mensajes privados. Los vecinos y los mensajes de los avisos de ejemplo son inventados.
- Las zonas de la lista son de La Paz, con ubicaciones aproximadas.
- Se probó en Chrome, en tamaño de escritorio y de celular.

## Equipo

- Cesar Vera
- Ignacio Garcia
- Christian Mendoza

## Contacto

Cesar Vera: [LinkedIn](https://www.linkedin.com/in/cesar-mateo-vera) o [cesar.vera.andrade@gmail.com](mailto:cesar.vera.andrade@gmail.com).
