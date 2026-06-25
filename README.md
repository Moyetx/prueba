# 🎲 Monopoly Multijugador

Juego tipo *Monopoly* para **hasta 4 jugadores**, jugable de dos formas:

- **En local (hotseat):** varias personas comparten el mismo navegador/dispositivo y juegan por turnos.
- **En red:** cada jugador se conecta desde su propio navegador a través de una **misma red local** (LAN), comunicándose en tiempo real mediante **WebSockets**.

El estado de la partida es **autoritativo en el servidor** (no se confía en el cliente), y se sincroniza a todos los jugadores tras cada acción.

---

## Requisitos

- [Node.js](https://nodejs.org/) 18 o superior.

## Instalación

```bash
npm install
```

## Ejecución

```bash
npm start
```

Por defecto el servidor arranca en el puerto `3000` (configurable con la variable
de entorno `PORT`):

```
🎲  Servidor Monopoly en marcha
    Local:  http://localhost:3000
    En red: http://<IP-de-tu-equipo>:3000
```

## Cómo jugar

### Modo local (mismo dispositivo)

1. Abre `http://localhost:3000`.
2. Escribe tu nombre y pulsa **Crear partida**.
3. Usa **"+ Añadir jugador local (hotseat)"** para añadir a los demás jugadores
   (hasta 4 en total).
4. Pulsa **Empezar partida**. Cada jugador usa el mismo dispositivo en su turno.

### Modo en red (varios dispositivos en la misma red)

1. En el equipo que hará de servidor, ejecuta `npm start` y averigua su IP local
   (por ejemplo `192.168.1.42`).
2. El **anfitrión** abre `http://localhost:3000`, pone su nombre y pulsa
   **Crear partida**. Se mostrará un **código de sala** (p. ej. `OQKI`).
3. El resto de jugadores abren `http://192.168.1.42:3000` desde sus dispositivos,
   ponen su nombre, escriben el código de sala y pulsan **Unirse**.
4. Cuando estén todos, el anfitrión pulsa **Empezar partida**.

> También puedes mezclar ambos modos: jugadores conectados por red + jugadores
> locales (hotseat) en un mismo dispositivo.

## Reglas implementadas

- Tablero estándar de 40 casillas, dinero inicial de 1500 € y 200 € al pasar por la Salida.
- Compra de propiedades, estaciones y servicios.
- Cobro de alquileres, con:
  - **doble alquiler** al poseer todo un grupo de color sin casas,
  - alquiler de estaciones según cuántas poseas,
  - alquiler de servicios según la tirada (×4 o ×10).
- Construcción de **casas y hoteles** (regla de construcción uniforme).
- **Hipotecas** (y deshipotecar con un 10 % de interés).
- Cartas de **Suerte** y **Caja de Comunidad**.
- **Cárcel**: ir por la casilla, sacar 3 dobles, o por carta; salir con dobles,
  pagando 50 € o con la carta "Sal de la cárcel".
- **Dobles**: repites turno; tres dobles seguidos → a la cárcel.
- Impuestos, parking gratuito.
- **Bancarrota** automática y detección del **ganador**.
- **Chat** en la sala y **registro** de eventos en tiempo real.

## Estructura del proyecto

```
board.js          Datos del tablero, cartas y fichas (servidor)
game.js           Motor del juego (lógica autoritativa, sin red)
server.js         Servidor HTTP (archivos estáticos) + WebSocket (salas)
public/
  index.html      Interfaz (lobby + tablero)
  style.css       Estilos
  client.js       Lógica del cliente (render + acciones por WebSocket)
  board-data.js   Copia del tablero para el render en el navegador
```

## Notas técnicas

- Comunicación en tiempo real con la librería [`ws`](https://github.com/websockets/ws).
- Una **sala** mantiene una instancia de partida y su conjunto de conexiones.
  Las salas vacías se eliminan automáticamente.
- El servidor valida cada acción contra el turno y la fase actuales, de modo que
  un cliente no puede actuar fuera de turno.
