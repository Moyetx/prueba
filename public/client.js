(() => {
  const BOARD = window.BOARD;
  const COLORS = window.COLORS;

  // ---- Estado del cliente ----
  let ws = null;
  let myId = null;
  let controlledIds = []; // mi id + jugadores locales (hotseat)
  let state = null;
  let roomCode = null;
  let expectingLocal = false;        // true tras pulsar "añadir local"
  const knownPlayerIds = new Set();  // jugadores ya vistos en el estado

  const $ = (id) => document.getElementById(id);

  // ---- Conexión WebSocket ----
  function connect(then) {
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    ws = new WebSocket(`${proto}://${location.host}`);
    ws.onopen = () => { if (then) then(); };
    ws.onmessage = (ev) => handleMessage(JSON.parse(ev.data));
    ws.onclose = () => showError('Conexión perdida. Recarga la página.');
    ws.onerror = () => showError('Error de conexión.');
  }

  function sendWs(obj) {
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(obj));
  }

  function handleMessage(msg) {
    switch (msg.type) {
      case 'connected':
        myId = msg.playerId;
        if (!controlledIds.includes(myId)) controlledIds.push(myId);
        break;
      case 'joined':
        roomCode = msg.room;
        showRoomInfo();
        break;
      case 'state':
        state = msg.state;
        render();
        break;
      case 'chat':
        addChat(msg.name, msg.text);
        break;
      case 'error':
        showError(msg.message);
        break;
    }
  }

  // ---- Lobby ----
  function showError(m) {
    const el = $('lobbyError');
    if (el && !$('lobby').classList.contains('hidden')) {
      el.textContent = m;
      setTimeout(() => { el.textContent = ''; }, 4000);
    } else {
      toast(m);
    }
  }

  function showRoomInfo() {
    $('roomInfo').classList.remove('hidden');
    $('roomCode').textContent = roomCode;
    $('createBtn').disabled = true;
    $('joinBtn').disabled = true;
    $('roomInput').disabled = true;
  }

  $('createBtn').onclick = () => {
    const name = $('nameInput').value.trim() || 'Jugador';
    connect(() => sendWs({ type: 'create', name }));
  };

  $('joinBtn').onclick = () => {
    const name = $('nameInput').value.trim() || 'Jugador';
    const room = $('roomInput').value.trim().toUpperCase();
    if (!room) { showError('Introduce un código de sala'); return; }
    connect(() => sendWs({ type: 'join', name, room }));
  };

  $('addLocalBtn').onclick = () => {
    const name = $('localNameInput').value.trim() || 'Local';
    expectingLocal = true;
    sendWs({ type: 'addLocal', name });
    $('localNameInput').value = '';
  };

  $('startBtn').onclick = () => sendWs({ type: 'start' });

  // ---- Render principal ----
  // Detecta jugadores locales (hotseat) recién añadidos desde este navegador:
  // el primer jugador nuevo que aparece tras pulsar "añadir local" y que no
  // somos nosotros, lo controlamos también desde aquí.
  function trackLocalPlayers() {
    if (!state) return;
    state.players.forEach((p) => {
      if (knownPlayerIds.has(p.id)) return;
      knownPlayerIds.add(p.id);
      if (expectingLocal && p.id !== myId && !controlledIds.includes(p.id)) {
        controlledIds.push(p.id);
        expectingLocal = false;
      }
    });
  }

  function render() {
    if (!state) return;
    trackLocalPlayers();
    if (state.started || state.finished) {
      $('lobby').classList.add('hidden');
      $('game').classList.remove('hidden');
      // Aprender qué ids controlo: el servidor asocia los jugadores locales
      // a este socket, pero el estado no lo dice; los detectamos por ausencia.
      // Para hotseat asumimos que controlamos al jugador en turno si su id no
      // pertenece a otro socket. Solución simple: si la partida tiene jugadores
      // que se añadieron como locales desde aquí, los rastreamos aparte.
      renderBoard();
      renderPlayers();
      renderTurn();
      renderMyProps();
      renderLog();
      renderBanner();
    } else {
      renderLobbyPlayers();
    }
  }

  function renderLobbyPlayers() {
    const el = $('playerList');
    if (!el || !state) return;
    el.innerHTML = '<h3>Jugadores (' + state.players.length + '/4)</h3>' +
      state.players.map((p) => `<div class="lobby-player">${p.token} ${escapeHtml(p.name)}</div>`).join('');
  }

  // ---- Tablero ----
  function gridPos(i) {
    if (i === 0) return { row: 11, col: 11 };
    if (i <= 9) return { row: 11, col: 11 - i };
    if (i === 10) return { row: 11, col: 1 };
    if (i <= 19) return { row: 21 - i, col: 1 };
    if (i === 20) return { row: 1, col: 1 };
    if (i <= 29) return { row: 1, col: i - 19 };
    if (i === 30) return { row: 1, col: 11 };
    return { row: i - 29, col: 11 };
  }

  function renderBoard() {
    const board = $('board');
    board.innerHTML = '';
    BOARD.forEach((sq, i) => {
      const { row, col } = gridPos(i);
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.style.gridRow = row;
      cell.style.gridColumn = col;
      const corner = [0, 10, 20, 30].includes(i);
      if (corner) cell.classList.add('corner');

      const bs = state.board[i];
      let inner = '';
      if (sq.type === 'property') {
        inner += `<div class="color-bar" style="background:${COLORS[sq.color]}"></div>`;
      }
      inner += `<div class="cell-name">${cellLabel(sq)}</div>`;
      if (sq.price) inner += `<div class="cell-price">${priceTag(sq, bs)}</div>`;

      // Casas / hotel
      if (bs && bs.houses > 0) {
        inner += bs.houses === 5
          ? `<div class="houses">🏨</div>`
          : `<div class="houses">${'🏠'.repeat(bs.houses)}</div>`;
      }
      // Dueño
      if (bs && bs.owner !== null) {
        const owner = state.players.find((p) => p.id === bs.owner);
        if (owner) inner += `<div class="owner-flag" title="${escapeHtml(owner.name)}">${owner.token}</div>`;
      }
      if (bs && bs.mortgaged) inner += `<div class="mortgaged">HIPOT.</div>`;

      cell.innerHTML = inner;

      // Fichas de jugadores aquí
      const here = state.players.filter((p) => p.pos === i && !p.bankrupt);
      if (here.length) {
        const tokens = document.createElement('div');
        tokens.className = 'tokens';
        tokens.innerHTML = here.map((p) => `<span class="token ${p.id === state.currentId ? 'active' : ''}">${p.token}</span>`).join('');
        cell.appendChild(tokens);
      }
      board.appendChild(cell);
    });

    // Centro
    const center = document.createElement('div');
    center.className = 'center';
    center.innerHTML = `<div class="center-title">MONOPOLY</div>
      <div class="center-room">Sala: ${roomCode || ''}</div>`;
    board.appendChild(center);
  }

  function cellLabel(sq) {
    const icons = { chance: '❓ Suerte', chest: '📦 Comunidad', tax: '💸', railroad: '🚂', utility: sq.name.includes('Agua') ? '💧' : '💡', go: '➡️ SALIDA', jail: '🔒 CÁRCEL', gotojail: '👮 A LA CÁRCEL', parking: '🅿️ PARKING' };
    if (sq.type === 'go' || sq.type === 'jail' || sq.type === 'gotojail' || sq.type === 'parking') return icons[sq.type];
    if (sq.type === 'tax') return `${icons.tax} ${escapeHtml(sq.name)}`;
    return escapeHtml(sq.name);
  }

  function priceTag(sq, bs) {
    return `${sq.price}€`;
  }

  // ---- Panel de jugadores ----
  function renderPlayers() {
    const el = $('players');
    el.innerHTML = state.players.map((p) => {
      const active = p.id === state.currentId;
      const mine = controlledIds.includes(p.id);
      return `<div class="pcard ${active ? 'active' : ''} ${p.bankrupt ? 'bankrupt' : ''}">
        <span class="ptoken">${p.token}</span>
        <span class="pname">${escapeHtml(p.name)}${mine ? ' <em>(tú)</em>' : ''}${p.jail ? ' 🔒' : ''}</span>
        <span class="pmoney">${p.bankrupt ? 'QUIEBRA' : p.money + '€'}</span>
      </div>`;
    }).join('');
  }

  // ---- Turno y controles ----
  function isMyTurn() {
    return state && controlledIds.includes(state.currentId);
  }

  function renderTurn() {
    const cur = state.players.find((p) => p.id === state.currentId);
    const info = $('turnInfo');
    if (state.finished) {
      info.innerHTML = `🏆 <strong>${escapeHtml(state.winner.name)}</strong> ha ganado.`;
    } else if (cur) {
      info.innerHTML = `Turno de <strong>${cur.token} ${escapeHtml(cur.name)}</strong>` +
        (isMyTurn() ? ' <span class="your-turn">¡Te toca!</span>' : '');
    }

    // Dados
    const dice = $('dice');
    if (state.lastRoll) {
      dice.innerHTML = `<span class="die">${diceFace(state.lastRoll[0])}</span><span class="die">${diceFace(state.lastRoll[1])}</span>`;
    } else {
      dice.innerHTML = '';
    }

    // Carta
    const cardBox = $('cardBox');
    if (state.pendingCard) {
      cardBox.classList.remove('hidden');
      cardBox.innerHTML = `<div class="card-kind">${state.pendingCard.kind === 'chance' ? '❓ Suerte' : '📦 Caja de Comunidad'}</div>
        <div class="card-text">${escapeHtml(state.pendingCard.text)}</div>`;
    } else {
      cardBox.classList.add('hidden');
    }

    renderControls();
  }

  function renderControls() {
    const c = $('controls');
    c.innerHTML = '';
    if (state.finished) return;
    if (!isMyTurn()) {
      c.innerHTML = '<p class="wait">Esperando al otro jugador…</p>';
      return;
    }
    const cur = state.players.find((p) => p.id === state.currentId);

    if (state.phase === 'roll') {
      if (cur.jail) {
        c.appendChild(btn('🎲 Tirar (intentar dobles)', () => act('roll')));
        if (cur.money >= 50) c.appendChild(btn('💰 Pagar fianza 50€', () => act('payJail')));
        if (cur.getOutCards > 0) c.appendChild(btn('🃏 Usar carta de salida', () => act('useCard')));
      } else {
        c.appendChild(btn('🎲 Tirar los dados', () => act('roll')));
      }
    } else if (state.phase === 'action') {
      const sq = BOARD[cur.pos];
      const bs = state.board[cur.pos];
      if (['property', 'railroad', 'utility'].includes(sq.type) && bs.owner === null) {
        const can = cur.money >= sq.price;
        c.appendChild(btn(`🏠 Comprar (${sq.price}€)`, () => act('buy'), !can));
        c.appendChild(btn('Pasar', () => act('skip')));
      } else {
        c.appendChild(btn('Continuar', () => act('endTurn')));
      }
    } else if (state.phase === 'end-turn') {
      const label = (state.doublesCount > 0 && state.lastRoll && state.lastRoll[0] === state.lastRoll[1] && !cur.jail)
        ? '🎲 Tirar otra vez (dobles)'
        : '✅ Terminar turno';
      c.appendChild(btn(label, () => act('endTurn')));
      if (cur.money < 0) {
        const w = document.createElement('p');
        w.className = 'debt';
        w.textContent = '⚠️ Tienes deuda. Vende casas o hipoteca propiedades para continuar.';
        c.appendChild(w);
      }
    }
  }

  // ---- Mis propiedades (construir/vender/hipotecar) ----
  function renderMyProps() {
    const el = $('myProps');
    // Mostramos propiedades de cualquier jugador que yo controle y esté en turno,
    // o del propio jugador en turno si lo controlo.
    const actor = state.players.find((p) => p.id === state.currentId && controlledIds.includes(p.id));
    if (!actor) { el.innerHTML = '<p class="hint">Gestiona tus propiedades en tu turno.</p>'; return; }

    const owned = [];
    state.board.forEach((bs, i) => { if (bs.owner === actor.id) owned.push(i); });
    if (!owned.length) { el.innerHTML = '<p class="hint">Aún no tienes propiedades.</p>'; return; }

    el.innerHTML = owned.map((i) => {
      const sq = BOARD[i];
      const bs = state.board[i];
      const color = sq.color ? `<span class="dot" style="background:${COLORS[sq.color]}"></span>` : '';
      let actions = '';
      if (sq.type === 'property') {
        actions += `<button class="mini" data-act="build" data-pos="${i}" ${bs.mortgaged ? 'disabled' : ''}>+🏠</button>`;
        actions += `<button class="mini" data-act="sell" data-pos="${i}" ${bs.houses <= 0 ? 'disabled' : ''}>-🏠</button>`;
      }
      actions += `<button class="mini" data-act="mortgage" data-pos="${i}" ${bs.houses > 0 ? 'disabled' : ''}>${bs.mortgaged ? 'Deshipot.' : 'Hipot.'}</button>`;
      const houseInfo = sq.type === 'property' ? (bs.houses === 5 ? ' 🏨' : ' ' + '🏠'.repeat(bs.houses)) : '';
      return `<div class="prop-row">
        <span class="prop-name">${color}${escapeHtml(sq.name)}${houseInfo}${bs.mortgaged ? ' <em>(hipot.)</em>' : ''}</span>
        <span class="prop-actions">${actions}</span>
      </div>`;
    }).join('');

    el.querySelectorAll('button.mini').forEach((b) => {
      b.onclick = () => act(b.dataset.act, { pos: Number(b.dataset.pos), actorId: actor.id });
    });
  }

  // ---- Log y chat ----
  function renderLog() {
    const el = $('log');
    el.innerHTML = state.log.map((l) => `<div class="log-line">${escapeHtml(l)}</div>`).join('');
    el.scrollTop = el.scrollHeight;
  }

  function addChat(name, text) {
    const el = $('chat');
    const line = document.createElement('div');
    line.className = 'chat-line';
    line.innerHTML = `<strong>${escapeHtml(name)}:</strong> ${escapeHtml(text)}`;
    el.appendChild(line);
    el.scrollTop = el.scrollHeight;
  }

  $('chatBtn').onclick = sendChat;
  $('chatInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') sendChat(); });
  function sendChat() {
    const t = $('chatInput').value.trim();
    if (!t) return;
    sendWs({ type: 'chat', text: t });
    $('chatInput').value = '';
  }

  // ---- Banner final ----
  function renderBanner() {
    const b = $('banner');
    if (state.finished && state.winner) {
      b.classList.remove('hidden');
      b.innerHTML = `<div class="banner-inner">🏆<br>¡${escapeHtml(state.winner.name)} gana!<br>
        <button class="btn primary" onclick="location.reload()">Nueva partida</button></div>`;
    } else {
      b.classList.add('hidden');
    }
  }

  // ---- Helpers de acción/UI ----
  function act(action, extra = {}) {
    sendWs({ type: 'action', action, ...extra });
  }

  function btn(label, onClick, disabled = false) {
    const b = document.createElement('button');
    b.className = 'btn action-btn';
    b.innerHTML = label;
    b.disabled = disabled;
    b.onclick = onClick;
    return b;
  }

  function diceFace(n) { return ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'][n]; }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function toast(m) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = m;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 3500);
  }

})();
