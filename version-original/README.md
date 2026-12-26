# Versión original de Husmow (2023)

La red social con la que empezó el proyecto, hecha con MongoDB, Express, React y Node. La versión actual está en [la carpeta principal](../README.md).

![Inicio y chat](../docs/version-original.png)

- **Cuentas** con sesión por JWT y perfil propio.
- **Mascotas** con su perfil y sus publicaciones.
- **Publicaciones** con fotos, video y archivos, «me gusta» y comentarios.
- **Chat y notificaciones** en vivo, con Socket.IO en un servicio aparte.
- **Buscador** de personas, lista de contactos y modo oscuro.

## Correrla

Hace falta Node.js 20 o más nuevo y MongoDB en tu computadora (por ejemplo, `docker run -d -p 127.0.0.1:27017:27017 mongo:6`). Cada parte va en su terminal:

```bash
# 1. Servidor, en el puerto 3001
cd server
npm install
cp .env.example .env      # y cambia JWT_SECRET
npm run ejemplo           # personas y mascotas inventadas
npm start

# 2. Chat, en el puerto 8900
cd socket
npm install
npm start

# 3. Página, en el puerto 3000
cd client
npm install
npm start
```

Se entra con `ana@example.com` y la contraseña `husmow`. `npm run ejemplo` borra lo que haya en la base, por eso solo acepta una local.

## Sobre este código

Es el código de la universidad, con cambios chicos para que arranque hoy y se pueda publicar: se agregaron los datos de ejemplo, los archivos subidos van a `server/subidas/`, el servidor ya no devuelve las contraseñas cifradas y se completó la ruta de los comentarios. Las fotos de prueba y el modelo de IA no están incluidos.

Se guarda como referencia. No está pensado para usarse con personas reales: por ejemplo, las conversaciones se pueden leer sin iniciar sesión.
