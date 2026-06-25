import http from 'http';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { WebSocketServer } from 'ws';
import { MonopolyGame } from './game.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.ico': 'image/x-icon',
};

// ---- Servidor HTTP para los archivos estáticos del cliente ----
const server = http.createServer((req, res) => {
  let urlPath = decodeURIComponent(req.url.split('?')[0]);
  if (urlPath === '/') urlPath = '/index.html';
  const filePath = path.join(PUBLIC_DIR, path.normalize(urlPath));
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403); res.end('Prohibido'); return;
  }
  fs.readFile(filePath, (err, data) => {
    if (err) { res.writeHead(404); res.end('No encontrado'); return; }
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(data);
  });
});

// ---- Salas ----
// Cada sala tiene un código, una partida y un conjunto de sockets.
const rooms = new Map();

function createRoom() {
  let code;
  do {
    code = Math.random().toString(36).substring(2, 6).toUpperCase();
  } while (rooms.has(code));
  rooms.set(code, { code, game: new MonopolyGame(), clients: new Map() });
  return rooms.get(code);
}

function broadcast(room) {
  const payload = JSON.stringify({ type: 'state', state: room.game.state(), room: room.code });
  for (const ws of room.clients.keys()) {
    if (ws.readyState === ws.OPEN) ws.send(payload);
  }
}

function send(ws, obj) {
  if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(obj));
}

const wss = new WebSocketServer({ server });

wss.on('connection', (ws) => {
  ws.playerId = crypto.randomUUID();
  ws.room = null;

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }
    handleMessage(ws, msg);
  });

  ws.on('close', () => {
    if (ws.room && rooms.has(ws.room)) {
      const room = rooms.get(ws.room);
      const info = room.clients.get(ws);
      room.clients.delete(ws);
      if (info) room.game.removePlayer(info.playerId);
      if (room.clients.size === 0) {
        rooms.delete(ws.room); // limpiar salas vacías
      } else {
        broadcast(room);
      }
    }
  });

  send(ws, { type: 'connected', playerId: ws.playerId });
});

function handleMessage(ws, msg) {
  switch (msg.type) {
    case 'create': {
      const room = createRoom();
      joinRoom(ws, room, msg.name);
      break;
    }
    case 'join': {
      const room = rooms.get((msg.room || '').toUpperCase());
      if (!room) { send(ws, { type: 'error', message: 'Sala no encontrada' }); return; }
      joinRoom(ws, room, msg.name);
      break;
    }
    case 'addLocal': {
      // Modo local/hotseat: añade un jugador extra controlado desde el mismo navegador
      const room = currentRoom(ws);
      if (!room) return;
      const localId = crypto.randomUUID();
      const r = room.game.addPlayer(localId, msg.name);
      if (r.error) { send(ws, { type: 'error', message: r.error }); return; }
      // Asociar este jugador local al socket controlador
      const info = room.clients.get(ws);
      info.localIds = info.localIds || [];
      info.localIds.push(localId);
      broadcast(room);
      break;
    }
    case 'start': {
      const room = currentRoom(ws);
      if (!room) return;
      const r = room.game.start(ws.playerId);
      if (r.error) send(ws, { type: 'error', message: r.error });
      broadcast(room);
      break;
    }
    case 'action': {
      const room = currentRoom(ws);
      if (!room) return;
      doAction(ws, room, msg);
      break;
    }
    case 'chat': {
      const room = currentRoom(ws);
      if (!room) return;
      const info = room.clients.get(ws);
      const name = info ? info.name : 'Anónimo';
      const payload = JSON.stringify({ type: 'chat', name, text: String(msg.text || '').slice(0, 200) });
      for (const c of room.clients.keys()) send(c, JSON.parse(payload));
      break;
    }
    default:
      break;
  }
}

function joinRoom(ws, room, name) {
  if (ws.room && ws.room !== room.code) return;
  ws.room = room.code;
  const r = room.game.addPlayer(ws.playerId, name);
  if (r.error) { send(ws, { type: 'error', message: r.error }); return; }
  room.clients.set(ws, { playerId: ws.playerId, name: name || 'Jugador', localIds: [] });
  send(ws, { type: 'joined', room: room.code, playerId: ws.playerId });
  broadcast(room);
}

function currentRoom(ws) {
  if (!ws.room || !rooms.has(ws.room)) { send(ws, { type: 'error', message: 'No estás en una sala' }); return null; }
  return rooms.get(ws.room);
}

function doAction(ws, room, msg) {
  const game = room.game;
  const info = room.clients.get(ws);
  const controlled = info ? [info.playerId, ...(info.localIds || [])] : [ws.playerId];

  // El actor es el jugador en turno SI este socket lo controla; de lo
  // contrario, el propio jugador del socket (para construir/hipotecar en su turno).
  const current = game.current;
  let actorId = ws.playerId;
  if (current && controlled.includes(current.id)) actorId = current.id;
  else if (msg.actorId && controlled.includes(msg.actorId)) actorId = msg.actorId;

  let result;
  switch (msg.action) {
    case 'roll': result = game.rollDice(actorId); break;
    case 'buy': result = game.buyProperty(actorId); break;
    case 'skip': result = game.skipBuy(actorId); break;
    case 'endTurn': result = game.endTurn(actorId); break;
    case 'build': result = game.buildHouse(actorId, msg.pos); break;
    case 'sell': result = game.sellHouse(actorId, msg.pos); break;
    case 'mortgage': result = game.toggleMortgage(actorId, msg.pos); break;
    case 'payJail': result = game.payJail(actorId); break;
    case 'useCard': result = game.useGetOutCard(actorId); break;
    default: result = { error: 'Acción desconocida' };
  }
  if (result && result.error) send(ws, { type: 'error', message: result.error });
  broadcast(room);
}

server.listen(PORT, () => {
  console.log(`\n🎲  Servidor Monopoly en marcha`);
  console.log(`    Local:  http://localhost:${PORT}`);
  console.log(`    En red: http://<IP-de-tu-equipo>:${PORT}`);
  console.log(`\n    Comparte la IP y el código de sala con los demás jugadores.\n`);
});
