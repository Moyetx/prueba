import {
  BOARD, COLOR_GROUP_SIZE, CHANCE_CARDS, CHEST_CARDS, TOKENS, TOKEN_NAMES,
} from './board.js';

const START_MONEY = 1500;
const GO_SALARY = 200;
const JAIL_POS = 10;
const JAIL_FINE = 50;
const MAX_JAIL_TURNS = 3;

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Motor de juego. Mantiene todo el estado y expone acciones.
// No conoce nada de la red: el servidor lo envuelve.
export class MonopolyGame {
  constructor() {
    this.players = [];           // { id, name, token, money, pos, jail, jailTurns, getOutCards, bankrupt }
    this.board = BOARD.map((sq, i) => ({
      index: i,
      owner: null,               // id del jugador propietario
      houses: 0,                 // 0-4 casas, 5 = hotel
      mortgaged: false,
    }));
    this.started = false;
    this.finished = false;
    this.turn = 0;               // índice del jugador actual
    this.phase = 'lobby';        // lobby | roll | action | end-turn
    this.lastRoll = null;        // [d1, d2]
    this.doublesCount = 0;
    this.log = [];
    this.chanceDeck = shuffle(CHANCE_CARDS.map((_, i) => i));
    this.chestDeck = shuffle(CHEST_CARDS.map((_, i) => i));
    this.pendingCard = null;     // carta mostrada actualmente
    this.winner = null;
  }

  // ---- Gestión de jugadores ----
  addPlayer(id, name) {
    if (this.started) return { error: 'La partida ya ha comenzado' };
    if (this.players.length >= 4) return { error: 'La partida está llena (4 jugadores)' };
    const usedTokens = this.players.map((p) => p.tokenIndex);
    let tokenIndex = 0;
    while (usedTokens.includes(tokenIndex)) tokenIndex++;
    const player = {
      id,
      name: name || `Jugador ${this.players.length + 1}`,
      tokenIndex,
      token: TOKENS[tokenIndex],
      tokenName: TOKEN_NAMES[tokenIndex],
      money: START_MONEY,
      pos: 0,
      jail: false,
      jailTurns: 0,
      getOutCards: 0,
      bankrupt: false,
      connected: true,
    };
    this.players.push(player);
    this.logMsg(`${player.token} ${player.name} se ha unido a la partida.`);
    return { player };
  }

  removePlayer(id) {
    const p = this.getPlayer(id);
    if (!p) return;
    if (!this.started) {
      this.players = this.players.filter((x) => x.id !== id);
    } else {
      p.connected = false;
    }
  }

  getPlayer(id) {
    return this.players.find((p) => p.id === id);
  }

  get current() {
    return this.players[this.turn];
  }

  start(byId) {
    if (this.started) return { error: 'Ya ha comenzado' };
    if (this.players.length < 2) return { error: 'Se necesitan al menos 2 jugadores' };
    this.started = true;
    this.phase = 'roll';
    this.turn = 0;
    this.logMsg('¡Comienza la partida! Turno de ' + this.current.name + '.');
    return { ok: true };
  }

  // ---- Acciones de turno ----
  rollDice(id) {
    if (!this.isActable(id) || this.phase !== 'roll') return { error: 'No es tu turno de tirar' };
    const p = this.current;
    const d1 = 1 + Math.floor(Math.random() * 6);
    const d2 = 1 + Math.floor(Math.random() * 6);
    this.lastRoll = [d1, d2];
    const isDouble = d1 === d2;

    // En la cárcel
    if (p.jail) {
      if (isDouble) {
        this.logMsg(`${p.name} saca dobles (${d1}+${d2}) y sale de la cárcel.`);
        p.jail = false;
        p.jailTurns = 0;
        this.movePlayer(p, d1 + d2);
        this.doublesCount = 0; // no repite turno al salir con dobles
        return { ok: true };
      }
      p.jailTurns++;
      if (p.jailTurns >= MAX_JAIL_TURNS) {
        this.logMsg(`${p.name} no saca dobles por 3ª vez: paga 50€ y sale.`);
        this.charge(p, JAIL_FINE);
        p.jail = false;
        p.jailTurns = 0;
        this.movePlayer(p, d1 + d2);
      } else {
        this.logMsg(`${p.name} no saca dobles (${d1}+${d2}) y sigue en la cárcel.`);
        this.phase = 'end-turn';
      }
      return { ok: true };
    }

    // Tres dobles seguidos -> cárcel
    if (isDouble) {
      this.doublesCount++;
      if (this.doublesCount >= 3) {
        this.logMsg(`${p.name} saca dobles por 3ª vez seguida: ¡a la cárcel!`);
        this.sendToJail(p);
        this.phase = 'end-turn';
        this.doublesCount = 0;
        return { ok: true };
      }
    } else {
      this.doublesCount = 0;
    }

    this.logMsg(`${p.name} tira los dados: ${d1} + ${d2} = ${d1 + d2}${isDouble ? ' (¡dobles!)' : ''}.`);
    this.movePlayer(p, d1 + d2);
    return { ok: true };
  }

  movePlayer(p, steps) {
    const before = p.pos;
    p.pos = (p.pos + steps) % 40;
    if (p.pos < before && steps > 0) {
      p.money += GO_SALARY;
      this.logMsg(`${p.name} pasa por la Salida y cobra ${GO_SALARY}€.`);
    }
    this.landOn(p);
  }

  // Resuelve la casilla en la que cae el jugador
  landOn(p) {
    const sq = BOARD[p.pos];
    const cell = this.board[p.pos];
    this.phase = 'action';

    switch (sq.type) {
      case 'go':
      case 'jail':
      case 'parking':
        this.endActionPhase();
        break;
      case 'gotojail':
        this.logMsg(`${p.name} cae en "Ve a la Cárcel".`);
        this.sendToJail(p);
        this.phase = 'end-turn';
        this.doublesCount = 0;
        break;
      case 'tax':
        this.logMsg(`${p.name} paga ${sq.amount}€ de ${sq.name}.`);
        this.charge(p, sq.amount);
        this.endActionPhase();
        break;
      case 'chance':
        this.drawCard(p, 'chance');
        break;
      case 'chest':
        this.drawCard(p, 'chest');
        break;
      case 'property':
      case 'railroad':
      case 'utility':
        this.handleOwnable(p, sq, cell);
        break;
      default:
        this.endActionPhase();
    }
  }

  handleOwnable(p, sq, cell) {
    if (cell.owner === null) {
      // disponible para comprar; la fase 'action' permite comprar o pasar
      this.logMsg(`${p.name} puede comprar ${sq.name} por ${sq.price}€.`);
      this.phase = 'action';
    } else if (cell.owner === p.id) {
      this.logMsg(`${p.name} ya posee ${sq.name}.`);
      this.endActionPhase();
    } else if (cell.mortgaged) {
      this.logMsg(`${sq.name} está hipotecada; no se paga alquiler.`);
      this.endActionPhase();
    } else {
      const owner = this.getPlayer(cell.owner);
      const rent = this.calcRent(p.pos);
      this.logMsg(`${p.name} paga ${rent}€ de alquiler a ${owner.name} por ${sq.name}.`);
      this.transfer(p, owner, rent);
      this.endActionPhase();
    }
  }

  calcRent(pos) {
    const sq = BOARD[pos];
    const cell = this.board[pos];
    if (sq.type === 'property') {
      const ownsGroup = this.ownsFullGroup(cell.owner, sq.color);
      if (cell.houses === 0) {
        return ownsGroup ? sq.rent[0] * 2 : sq.rent[0];
      }
      return sq.rent[cell.houses];
    }
    if (sq.type === 'railroad') {
      const count = this.countOwned(cell.owner, 'railroad');
      return [0, 25, 50, 100, 200][count];
    }
    if (sq.type === 'utility') {
      const count = this.countOwned(cell.owner, 'utility');
      const mult = count === 2 ? 10 : 4;
      const roll = this.lastRoll ? this.lastRoll[0] + this.lastRoll[1] : 7;
      return roll * mult;
    }
    return 0;
  }

  ownsFullGroup(ownerId, color) {
    const size = COLOR_GROUP_SIZE[color];
    const owned = BOARD.filter((s, i) => s.color === color && this.board[i].owner === ownerId).length;
    return owned === size;
  }

  countOwned(ownerId, type) {
    return BOARD.filter((s, i) => s.type === type && this.board[i].owner === ownerId).length;
  }

  buyProperty(id) {
    if (!this.isActable(id) || this.phase !== 'action') return { error: 'No puedes comprar ahora' };
    const p = this.current;
    const sq = BOARD[p.pos];
    const cell = this.board[p.pos];
    if (!['property', 'railroad', 'utility'].includes(sq.type)) return { error: 'Esta casilla no es comprable' };
    if (cell.owner !== null) return { error: 'Ya tiene dueño' };
    if (p.money < sq.price) return { error: 'No tienes dinero suficiente' };
    p.money -= sq.price;
    cell.owner = p.id;
    this.logMsg(`${p.name} compra ${sq.name} por ${sq.price}€.`);
    this.endActionPhase();
    return { ok: true };
  }

  skipBuy(id) {
    if (!this.isActable(id) || this.phase !== 'action') return { error: 'Nada que omitir' };
    const sq = BOARD[this.current.pos];
    this.logMsg(`${this.current.name} no compra ${sq.name}.`);
    this.endActionPhase();
    return { ok: true };
  }

  // ---- Construcción / hipotecas (se pueden hacer en fase action o end-turn del propietario) ----
  buildHouse(id, pos) {
    const p = this.getPlayer(id);
    if (!this.isActable(id)) return { error: 'No es tu turno' };
    const sq = BOARD[pos];
    const cell = this.board[pos];
    if (!sq || sq.type !== 'property') return { error: 'No se puede construir aquí' };
    if (cell.owner !== id) return { error: 'No es tuya' };
    if (!this.ownsFullGroup(id, sq.color)) return { error: 'Necesitas todo el grupo de color' };
    if (cell.mortgaged) return { error: 'Propiedad hipotecada' };
    if (cell.houses >= 5) return { error: 'Ya tiene hotel' };
    if (!this.canBuildEven(pos, +1)) return { error: 'Debes construir de forma uniforme' };
    if (p.money < sq.houseCost) return { error: 'Dinero insuficiente' };
    p.money -= sq.houseCost;
    cell.houses++;
    this.logMsg(`${p.name} construye en ${sq.name} (${cell.houses === 5 ? 'hotel' : cell.houses + ' casa(s)'}).`);
    return { ok: true };
  }

  sellHouse(id, pos) {
    const p = this.getPlayer(id);
    if (!this.isActable(id)) return { error: 'No es tu turno' };
    const sq = BOARD[pos];
    const cell = this.board[pos];
    if (!sq || sq.type !== 'property') return { error: 'Nada que vender' };
    if (cell.owner !== id) return { error: 'No es tuya' };
    if (cell.houses <= 0) return { error: 'No hay casas' };
    if (!this.canBuildEven(pos, -1)) return { error: 'Debes vender de forma uniforme' };
    p.money += Math.floor(sq.houseCost / 2);
    cell.houses--;
    this.logMsg(`${p.name} vende una construcción de ${sq.name} por ${Math.floor(sq.houseCost / 2)}€.`);
    return { ok: true };
  }

  // Regla de construcción uniforme dentro del grupo de color
  canBuildEven(pos, delta) {
    const color = BOARD[pos].color;
    const groupPos = BOARD.map((s, i) => (s.color === color ? i : -1)).filter((i) => i >= 0);
    const target = this.board[pos].houses + delta;
    for (const gp of groupPos) {
      if (gp === pos) continue;
      if (delta > 0 && this.board[gp].houses < target - 1) return false; // no más de 1 de diferencia
      if (delta < 0 && this.board[gp].houses > target + 1) return false;
    }
    return true;
  }

  toggleMortgage(id, pos) {
    const p = this.getPlayer(id);
    if (!this.isActable(id)) return { error: 'No es tu turno' };
    const sq = BOARD[pos];
    const cell = this.board[pos];
    if (!sq || !['property', 'railroad', 'utility'].includes(sq.type)) return { error: 'No hipotecable' };
    if (cell.owner !== id) return { error: 'No es tuya' };
    if (cell.houses > 0) return { error: 'Vende las casas primero' };
    const value = Math.floor(sq.price / 2);
    if (!cell.mortgaged) {
      cell.mortgaged = true;
      p.money += value;
      this.logMsg(`${p.name} hipoteca ${sq.name} y recibe ${value}€.`);
    } else {
      const cost = Math.ceil(value * 1.1);
      if (p.money < cost) return { error: 'No tienes dinero para deshipotecar' };
      p.money -= cost;
      cell.mortgaged = false;
      this.logMsg(`${p.name} deshipoteca ${sq.name} por ${cost}€.`);
    }
    return { ok: true };
  }

  // ---- Cárcel ----
  sendToJail(p) {
    p.pos = JAIL_POS;
    p.jail = true;
    p.jailTurns = 0;
    this.logMsg(`${p.name} va a la cárcel.`);
  }

  payJail(id) {
    const p = this.getPlayer(id);
    if (!this.isActable(id) || !p.jail || this.phase !== 'roll') return { error: 'No puedes pagar fianza ahora' };
    if (p.money < JAIL_FINE) return { error: 'Dinero insuficiente' };
    this.charge(p, JAIL_FINE);
    p.jail = false;
    p.jailTurns = 0;
    this.logMsg(`${p.name} paga la fianza de ${JAIL_FINE}€ y sale de la cárcel.`);
    return { ok: true };
  }

  useGetOutCard(id) {
    const p = this.getPlayer(id);
    if (!this.isActable(id) || !p.jail || this.phase !== 'roll') return { error: 'No puedes usar carta ahora' };
    if (p.getOutCards <= 0) return { error: 'No tienes cartas de salida' };
    p.getOutCards--;
    p.jail = false;
    p.jailTurns = 0;
    this.logMsg(`${p.name} usa una carta "Sal de la cárcel".`);
    return { ok: true };
  }

  // ---- Cartas ----
  drawCard(p, kind) {
    const deck = kind === 'chance' ? this.chanceDeck : this.chestDeck;
    const cards = kind === 'chance' ? CHANCE_CARDS : CHEST_CARDS;
    const idx = deck.shift();
    deck.push(idx); // vuelve al fondo
    const card = cards[idx];
    this.pendingCard = { kind, text: card.text };
    this.logMsg(`${p.name} saca una carta de ${kind === 'chance' ? 'Suerte' : 'Caja de Comunidad'}: "${card.text}"`);
    this.applyCardEffect(p, card.effect);
  }

  applyCardEffect(p, effect) {
    switch (effect.type) {
      case 'money':
        if (effect.amount >= 0) { p.money += effect.amount; } else { this.charge(p, -effect.amount); }
        this.endActionPhase();
        break;
      case 'move': {
        if (effect.collectGo && effect.pos <= p.pos) {
          p.money += GO_SALARY;
          this.logMsg(`${p.name} pasa por la Salida y cobra ${GO_SALARY}€.`);
        }
        p.pos = effect.pos;
        this.landOn(p);
        break;
      }
      case 'moveBy': {
        p.pos = (p.pos + effect.steps + 40) % 40;
        this.landOn(p);
        break;
      }
      case 'jail':
        this.sendToJail(p);
        this.phase = 'end-turn';
        this.doublesCount = 0;
        break;
      case 'getOutOfJail':
        p.getOutCards++;
        this.endActionPhase();
        break;
      case 'collectFromPlayers': {
        // amount negativo: el jugador paga a cada uno; positivo: cobra de cada uno
        for (const other of this.players) {
          if (other.id === p.id || other.bankrupt) continue;
          if (effect.amount < 0) this.transfer(p, other, -effect.amount);
          else this.transfer(other, p, effect.amount);
        }
        this.endActionPhase();
        break;
      }
      case 'repairs': {
        let total = 0;
        this.board.forEach((c, i) => {
          if (c.owner === p.id && BOARD[i].type === 'property') {
            if (c.houses === 5) total += effect.perHotel;
            else total += c.houses * effect.perHouse;
          }
        });
        if (total > 0) {
          this.logMsg(`${p.name} paga ${total}€ en reparaciones.`);
          this.charge(p, total);
        }
        this.endActionPhase();
        break;
      }
      default:
        this.endActionPhase();
    }
  }

  // ---- Dinero / bancarrota ----
  charge(p, amount) {
    p.money -= amount;
    if (p.money < 0) this.checkBankruptcy(p, null);
  }

  transfer(from, to, amount) {
    from.money -= amount;
    if (from.money < 0) {
      this.checkBankruptcy(from, to);
    } else {
      to.money += amount;
    }
  }

  checkBankruptcy(p, creditor) {
    // El jugador podría vender casas / hipotecar; aquí marcamos bancarrota solo
    // si su patrimonio total no cubre la deuda. Si tiene activos, queda en negativo
    // y debe resolverlo manualmente; el cliente avisa.
    const netWorth = this.netWorth(p);
    if (netWorth >= 0) return; // puede recuperarse vendiendo/hipotecando
    // Bancarrota
    p.bankrupt = true;
    this.logMsg(`💥 ${p.name} está en bancarrota.`);
    // Transferir propiedades
    this.board.forEach((c) => {
      if (c.owner === p.id) {
        if (creditor) {
          c.owner = creditor.id; // pasan al acreedor (manteniendo hipotecas)
        } else {
          c.owner = null;        // vuelven al banco
          c.houses = 0;
          c.mortgaged = false;
        }
      }
    });
    if (creditor && p.money > 0) creditor.money += p.money;
    if (creditor && p.getOutCards) creditor.getOutCards += p.getOutCards;
    p.money = 0;
    p.getOutCards = 0;
    this.checkWin();
  }

  netWorth(p) {
    let total = p.money;
    this.board.forEach((c, i) => {
      if (c.owner === p.id) {
        const sq = BOARD[i];
        if (!c.mortgaged) total += Math.floor(sq.price / 2);
        if (c.houses > 0 && sq.houseCost) total += Math.floor((sq.houseCost / 2) * c.houses);
      }
    });
    return total;
  }

  checkWin() {
    const alive = this.players.filter((p) => !p.bankrupt);
    if (this.started && alive.length === 1) {
      this.finished = true;
      this.winner = alive[0];
      this.phase = 'end';
      this.logMsg(`🏆 ¡${alive[0].name} gana la partida!`);
    }
  }

  // ---- Fin de turno ----
  endActionPhase() {
    this.phase = 'end-turn';
  }

  endTurn(id) {
    if (!this.isActable(id)) return { error: 'No es tu turno' };
    if (this.phase !== 'end-turn') return { error: 'Aún tienes acciones pendientes' };
    const p = this.current;
    // Si el jugador está en negativo, no puede terminar (debe vender/hipotecar)
    if (p.money < 0) return { error: 'Tienes deuda pendiente: vende casas o hipoteca propiedades' };
    this.pendingCard = null;

    const rolledDoubles = this.lastRoll && this.lastRoll[0] === this.lastRoll[1];
    if (rolledDoubles && !p.jail && this.doublesCount > 0 && this.doublesCount < 3) {
      // repite turno
      this.logMsg(`${p.name} sacó dobles y repite turno.`);
      this.phase = 'roll';
      this.lastRoll = null;
      return { ok: true };
    }

    this.doublesCount = 0;
    this.lastRoll = null;
    this.advanceTurn();
    return { ok: true };
  }

  advanceTurn() {
    do {
      this.turn = (this.turn + 1) % this.players.length;
    } while (this.players[this.turn].bankrupt);
    this.phase = 'roll';
    this.logMsg(`Turno de ${this.current.name}.`);
  }

  // ---- Utilidades ----
  isActable(id) {
    if (!this.started || this.finished) return false;
    return this.current && this.current.id === id && !this.current.bankrupt;
  }

  logMsg(msg) {
    this.log.push(msg);
    if (this.log.length > 200) this.log.shift();
  }

  // Estado serializable para enviar a los clientes
  state() {
    return {
      started: this.started,
      finished: this.finished,
      phase: this.phase,
      turn: this.turn,
      currentId: this.current ? this.current.id : null,
      lastRoll: this.lastRoll,
      doublesCount: this.doublesCount,
      pendingCard: this.pendingCard,
      winner: this.winner ? { id: this.winner.id, name: this.winner.name } : null,
      players: this.players.map((p) => ({
        id: p.id, name: p.name, token: p.token, tokenName: p.tokenName,
        money: p.money, pos: p.pos, jail: p.jail, getOutCards: p.getOutCards,
        bankrupt: p.bankrupt, connected: p.connected,
      })),
      board: this.board.map((c) => ({ owner: c.owner, houses: c.houses, mortgaged: c.mortgaged })),
      log: this.log.slice(-30),
    };
  }
}
