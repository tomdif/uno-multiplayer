const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const cors = require('cors');

const app = express();
app.use(cors());

// Health check endpoint for Railway
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// Serve static files from the React build
const buildPath = path.join(__dirname, '../client/build');
app.use(express.static(buildPath));

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// ============================================================================
// PRIME PHASE RNG - Tom's mathematical random number generator
// Security based on ℚ-linear independence of prime logarithms
// ============================================================================

const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];

class PrimePhaseRNG {
  constructor(seed = null) {
    this.gamma = seed || (Date.now() * Math.PI + Math.random() * 1000);
    this.primeIndex = 0;
    this.callCount = 0;
  }

  // Core formula: output = (γ × log(p)) mod 2π / 2π
  next() {
    const p = PRIMES[this.primeIndex % PRIMES.length];
    const phase = (this.gamma * Math.log(p)) % (2 * Math.PI);
    const output = phase / (2 * Math.PI);
    
    this.primeIndex++;
    if (this.primeIndex >= PRIMES.length) {
      this.primeIndex = 0;
      this.gamma += Math.PI;
    }
    this.callCount++;
    
    return Math.abs(output);
  }

  nextInt(max) {
    return Math.floor(this.next() * max);
  }

  shuffle(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = this.nextInt(i + 1);
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }
}

// ============================================================================
// UNO GAME LOGIC
// ============================================================================

const COLORS = ['red', 'blue', 'green', 'yellow'];

const createDeck = () => {
  const deck = [];
  
  COLORS.forEach(color => {
    deck.push({ type: 'number', color, value: 0, id: `${color}-0` });
    for (let i = 1; i <= 9; i++) {
      deck.push({ type: 'number', color, value: i, id: `${color}-${i}-a` });
      deck.push({ type: 'number', color, value: i, id: `${color}-${i}-b` });
    }
  });

  COLORS.forEach(color => {
    for (let i = 0; i < 2; i++) {
      deck.push({ type: 'skip', color, value: 'skip', id: `${color}-skip-${i}` });
      deck.push({ type: 'reverse', color, value: 'reverse', id: `${color}-reverse-${i}` });
      deck.push({ type: 'draw2', color, value: '+2', id: `${color}-draw2-${i}` });
    }
  });

  for (let i = 0; i < 4; i++) {
    deck.push({ type: 'wild', color: 'wild', value: 'wild', id: `wild-${i}` });
    deck.push({ type: 'wild4', color: 'wild', value: '+4', id: `wild4-${i}` });
  }

  return deck;
};

const canPlayCard = (card, topCard, currentColor) => {
  if (card.type === 'wild' || card.type === 'wild4') return true;
  if (card.color === currentColor) return true;
  if (card.value === topCard.value && card.type === topCard.type) return true;
  return false;
};

// ============================================================================
// SMART BOT AI
// ============================================================================

class SmartBot {
  constructor(rng) {
    this.rng = rng;
  }

  // Analyze the game state and pick the best card
  chooseCard(hand, topCard, currentColor, gameState) {
    const playableCards = hand.filter(card => canPlayCard(card, topCard, currentColor));
    
    if (playableCards.length === 0) return null;

    // Score each playable card
    const scoredCards = playableCards.map(card => ({
      card,
      score: this.scoreCard(card, hand, currentColor, gameState)
    }));

    // Sort by score (highest first)
    scoredCards.sort((a, b) => b.score - a.score);

    // Pick the best card (with slight randomness for variety)
    const topCards = scoredCards.filter(sc => sc.score >= scoredCards[0].score - 5);
    return topCards[this.rng.nextInt(topCards.length)].card;
  }

  scoreCard(card, hand, currentColor, gameState) {
    let score = 0;

    // Prefer playing cards that match the most cards in hand
    const colorCounts = {};
    hand.forEach(c => {
      if (c.color !== 'wild') {
        colorCounts[c.color] = (colorCounts[c.color] || 0) + 1;
      }
    });

    // If playing a colored card, prefer colors we have many of
    if (card.color !== 'wild') {
      score += (colorCounts[card.color] || 0) * 10;
    }

    // Action cards are valuable - save wilds for emergencies
    if (card.type === 'skip') score += 15;
    if (card.type === 'reverse') score += 12;
    if (card.type === 'draw2') score += 20;
    
    // Wild cards - use strategically
    if (card.type === 'wild') {
      // Save wilds if we have other options
      if (hand.filter(c => c.type !== 'wild' && c.type !== 'wild4').length > 2) {
        score -= 30;
      }
    }
    
    if (card.type === 'wild4') {
      // Wild +4 is powerful but save it
      if (hand.filter(c => c.type !== 'wild' && c.type !== 'wild4').length > 1) {
        score -= 40;
      } else {
        score += 25;
      }
    }

    // Prefer getting rid of high value cards
    if (card.type === 'number') {
      score += card.value;
    }

    // If we're close to winning, play aggressively
    if (hand.length <= 3) {
      if (card.type === 'wild4') score += 50;
      if (card.type === 'draw2') score += 40;
      if (card.type === 'skip') score += 35;
    }

    return score;
  }

  // Choose the best color when playing a wild card
  chooseColor(hand) {
    const colorCounts = { red: 0, blue: 0, green: 0, yellow: 0 };
    
    hand.forEach(card => {
      if (card.color && card.color !== 'wild') {
        colorCounts[card.color]++;
      }
    });

    // Return the color we have the most of
    let bestColor = 'red';
    let bestCount = 0;
    
    for (const [color, count] of Object.entries(colorCounts)) {
      if (count > bestCount) {
        bestCount = count;
        bestColor = color;
      }
    }

    return bestColor;
  }
}

// ============================================================================
// GAME ROOMS
// ============================================================================

const rooms = new Map();

const generateRoomCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
};

const AVATARS = [
  { id: 'unicorn', emoji: '🦄', name: 'Sparkle' },
  { id: 'dragon', emoji: '🐉', name: 'Flame' },
  { id: 'cat', emoji: '🐱', name: 'Whiskers' },
  { id: 'dog', emoji: '🐶', name: 'Buddy' },
  { id: 'bunny', emoji: '🐰', name: 'Hoppy' },
  { id: 'panda', emoji: '🐼', name: 'Bamboo' },
  { id: 'lion', emoji: '🦁', name: 'Roary' },
  { id: 'fox', emoji: '🦊', name: 'Rusty' },
  { id: 'owl', emoji: '🦉', name: 'Hoot' },
  { id: 'penguin', emoji: '🐧', name: 'Waddle' },
  { id: 'butterfly', emoji: '🦋', name: 'Flutter' },
  { id: 'star', emoji: '⭐', name: 'Twinkle' },
  { id: 'rainbow', emoji: '🌈', name: 'Sunny' },
  { id: 'rocket', emoji: '🚀', name: 'Zoom' },
  { id: 'wizard', emoji: '🧙', name: 'Magic' },
  { id: 'fairy', emoji: '🧚', name: 'Pixie' },
];

class GameRoom {
  constructor(code, hostId, hostName, hostAvatar) {
    this.code = code;
    this.players = [{
      id: hostId,
      name: hostName,
      avatar: hostAvatar,
      hand: [],
      isBot: false,
      isHost: true,
      calledUno: false,
      unoTime: null  // When they got to 1 card
    }];
    this.rng = new PrimePhaseRNG();
    this.bot = new SmartBot(this.rng);
    this.deck = [];
    this.discardPile = [];
    this.currentPlayerIndex = 0;
    this.direction = 1;
    this.currentColor = null;
    this.gameStarted = false;
    this.winner = null;
    this.pendingColorChoice = null;
    this.lastAction = null;
    this.UNO_GRACE_PERIOD = 3000; // 3 seconds to call UNO
  }

  addPlayer(id, name, avatar, isBot = false) {
    if (this.players.length >= 4) return false;
    if (this.gameStarted) return false;
    
    this.players.push({
      id,
      name,
      avatar,
      hand: [],
      isBot,
      isHost: false,
      calledUno: false,
      unoTime: null
    });
    return true;
  }

  addBot() {
    const botNames = ['Clever Bot', 'Smart Bot', 'Brainy Bot'];
    const availableAvatars = AVATARS.filter(a => 
      !this.players.some(p => p.avatar?.id === a.id)
    );
    const avatar = availableAvatars[this.rng.nextInt(availableAvatars.length)] || AVATARS[0];
    const name = botNames[this.players.filter(p => p.isBot).length] || 'Bot';
    
    return this.addPlayer(`bot-${Date.now()}-${Math.random()}`, name, avatar, true);
  }

  removePlayer(id) {
    const index = this.players.findIndex(p => p.id === id);
    if (index !== -1) {
      this.players.splice(index, 1);
      return true;
    }
    return false;
  }

  startGame() {
    if (this.players.length < 2) return false;
    
    this.deck = this.rng.shuffle(createDeck());
    this.discardPile = [];
    this.currentPlayerIndex = 0;
    this.direction = 1;
    this.winner = null;
    this.gameStarted = true;

    // Deal 7 cards to each player and reset UNO status
    this.players.forEach(player => {
      player.hand = [];
      player.calledUno = false;
      player.unoTime = null;
      for (let i = 0; i < 7; i++) {
        player.hand.push(this.deck.pop());
      }
    });

    // Place first card (make sure it's not a wild)
    let firstCard = this.deck.pop();
    while (firstCard.type === 'wild' || firstCard.type === 'wild4') {
      this.deck.unshift(firstCard);
      this.deck = this.rng.shuffle(this.deck);
      firstCard = this.deck.pop();
    }
    this.discardPile.push(firstCard);
    this.currentColor = firstCard.color;

    // Handle if first card is an action card
    if (firstCard.type === 'skip') {
      this.currentPlayerIndex = this.getNextPlayerIndex();
      this.lastAction = { type: 'skip', player: null };
    } else if (firstCard.type === 'reverse') {
      this.direction *= -1;
      this.lastAction = { type: 'reverse', player: null };
    } else if (firstCard.type === 'draw2') {
      const nextPlayer = this.players[this.getNextPlayerIndex()];
      this.drawCards(nextPlayer, 2);
      this.currentPlayerIndex = this.getNextPlayerIndex();
      this.currentPlayerIndex = this.getNextPlayerIndex();
      this.lastAction = { type: 'draw2', player: null, target: nextPlayer.name };
    }

    return true;
  }

  getNextPlayerIndex() {
    let next = this.currentPlayerIndex + this.direction;
    if (next >= this.players.length) next = 0;
    if (next < 0) next = this.players.length - 1;
    return next;
  }

  drawCards(player, count) {
    for (let i = 0; i < count; i++) {
      if (this.deck.length === 0) {
        // Reshuffle discard pile into deck
        const topCard = this.discardPile.pop();
        this.deck = this.rng.shuffle(this.discardPile);
        this.discardPile = [topCard];
      }
      if (this.deck.length > 0) {
        player.hand.push(this.deck.pop());
      }
    }
  }

  playCard(playerId, cardId, chosenColor = null) {
    const playerIndex = this.players.findIndex(p => p.id === playerId);
    if (playerIndex !== this.currentPlayerIndex) return { success: false, error: 'Not your turn' };

    const player = this.players[playerIndex];
    const cardIndex = player.hand.findIndex(c => c.id === cardId);
    if (cardIndex === -1) return { success: false, error: 'Card not in hand' };

    const card = player.hand[cardIndex];
    const topCard = this.discardPile[this.discardPile.length - 1];

    if (!canPlayCard(card, topCard, this.currentColor)) {
      return { success: false, error: 'Cannot play this card' };
    }

    // Handle wild cards
    if (card.type === 'wild' || card.type === 'wild4') {
      if (!chosenColor) {
        return { success: false, error: 'Must choose a color', needsColor: true };
      }
      this.currentColor = chosenColor;
    } else {
      this.currentColor = card.color;
    }

    // Remove card from hand and add to discard
    player.hand.splice(cardIndex, 1);
    this.discardPile.push(card);

    // Track UNO status
    if (player.hand.length === 1) {
      player.unoTime = Date.now();
      player.calledUno = false;
    } else if (player.hand.length > 1) {
      player.calledUno = false;
      player.unoTime = null;
    }

    // Check for winner
    if (player.hand.length === 0) {
      this.winner = player;
      this.gameStarted = false;
      return { success: true, winner: player, card };
    }

    // Handle action cards
    this.lastAction = { type: card.type, player: player.name };

    if (card.type === 'skip') {
      this.currentPlayerIndex = this.getNextPlayerIndex();
      this.lastAction.skipped = this.players[this.getNextPlayerIndex()].name;
    } else if (card.type === 'reverse') {
      this.direction *= -1;
      if (this.players.length === 2) {
        // In 2-player game, reverse acts like skip
        this.currentPlayerIndex = this.getNextPlayerIndex();
      }
    } else if (card.type === 'draw2') {
      const nextIndex = this.getNextPlayerIndex();
      const nextPlayer = this.players[nextIndex];
      this.drawCards(nextPlayer, 2);
      this.currentPlayerIndex = nextIndex;
      this.lastAction.target = nextPlayer.name;
    } else if (card.type === 'wild4') {
      const nextIndex = this.getNextPlayerIndex();
      const nextPlayer = this.players[nextIndex];
      this.drawCards(nextPlayer, 4);
      this.currentPlayerIndex = nextIndex;
      this.lastAction.target = nextPlayer.name;
    }

    // Move to next player
    this.currentPlayerIndex = this.getNextPlayerIndex();

    return { success: true, card };
  }

  drawCard(playerId) {
    const playerIndex = this.players.findIndex(p => p.id === playerId);
    if (playerIndex !== this.currentPlayerIndex) return { success: false, error: 'Not your turn' };

    const player = this.players[playerIndex];
    this.drawCards(player, 1);
    
    const drawnCard = player.hand[player.hand.length - 1];
    const topCard = this.discardPile[this.discardPile.length - 1];

    // Reset UNO status since they now have more cards
    player.calledUno = false;
    player.unoTime = null;

    // Check if drawn card can be played
    if (canPlayCard(drawnCard, topCard, this.currentColor)) {
      return { success: true, drawnCard, canPlay: true };
    }

    // Move to next player
    this.lastAction = { type: 'draw', player: player.name };
    this.currentPlayerIndex = this.getNextPlayerIndex();
    return { success: true, drawnCard, canPlay: false };
  }

  // Player calls UNO for themselves
  callUno(playerId) {
    const player = this.players.find(p => p.id === playerId);
    if (!player) return { success: false, error: 'Player not found' };
    
    if (player.hand.length !== 1) {
      return { success: false, error: 'You can only call UNO with one card' };
    }

    player.calledUno = true;
    return { success: true, player };
  }

  // Player tries to catch another player who didn't call UNO
  catchUno(catcherId) {
    const catcher = this.players.find(p => p.id === catcherId);
    if (!catcher) return { success: false, error: 'Player not found' };

    // Find any player with 1 card who hasn't called UNO and grace period expired
    const now = Date.now();
    const caught = this.players.find(p => 
      p.id !== catcherId && 
      p.hand.length === 1 && 
      !p.calledUno && 
      p.unoTime && 
      (now - p.unoTime) > this.UNO_GRACE_PERIOD
    );

    if (!caught) {
      return { success: false, error: 'No one to catch!' };
    }

    // Penalty: draw 2 cards
    this.drawCards(caught, 2);
    caught.calledUno = true; // Reset so they can't be caught again
    caught.unoTime = null;

    return { 
      success: true, 
      catcher, 
      caught,
      message: `${catcher.name} caught ${caught.name}! Draw 2 cards!`
    };
  }

  // Get players who can be caught (for UI)
  getCatchablePlayers(excludeId) {
    const now = Date.now();
    return this.players.filter(p => 
      p.id !== excludeId && 
      p.hand.length === 1 && 
      !p.calledUno && 
      p.unoTime && 
      (now - p.unoTime) > this.UNO_GRACE_PERIOD
    );
  }

  // Execute bot turn
  executeBotTurn() {
    const currentPlayer = this.players[this.currentPlayerIndex];
    if (!currentPlayer.isBot) return null;

    const topCard = this.discardPile[this.discardPile.length - 1];
    const cardToPlay = this.bot.chooseCard(
      currentPlayer.hand,
      topCard,
      this.currentColor,
      { players: this.players, direction: this.direction }
    );

    if (cardToPlay) {
      let chosenColor = null;
      if (cardToPlay.type === 'wild' || cardToPlay.type === 'wild4') {
        chosenColor = this.bot.chooseColor(currentPlayer.hand);
      }
      return { action: 'play', card: cardToPlay, color: chosenColor };
    } else {
      return { action: 'draw' };
    }
  }

  getPublicState() {
    const now = Date.now();
    return {
      code: this.code,
      players: this.players.map(p => ({
        id: p.id,
        name: p.name,
        avatar: p.avatar,
        cardCount: p.hand.length,
        isBot: p.isBot,
        isHost: p.isHost,
        calledUno: p.calledUno,
        // Can be caught if: 1 card, didn't call UNO, and grace period passed
        canBeCaught: p.hand.length === 1 && !p.calledUno && p.unoTime && (now - p.unoTime) > this.UNO_GRACE_PERIOD,
        // Time remaining in grace period (for UI countdown)
        unoGraceRemaining: p.hand.length === 1 && !p.calledUno && p.unoTime 
          ? Math.max(0, this.UNO_GRACE_PERIOD - (now - p.unoTime)) 
          : 0
      })),
      currentPlayerIndex: this.currentPlayerIndex,
      currentPlayerId: this.players[this.currentPlayerIndex]?.id,
      direction: this.direction,
      currentColor: this.currentColor,
      topCard: this.discardPile[this.discardPile.length - 1],
      deckCount: this.deck.length,
      gameStarted: this.gameStarted,
      winner: this.winner ? {
        id: this.winner.id,
        name: this.winner.name,
        avatar: this.winner.avatar
      } : null,
      lastAction: this.lastAction,
      unoGracePeriod: this.UNO_GRACE_PERIOD
    };
  }

  getPlayerHand(playerId) {
    const player = this.players.find(p => p.id === playerId);
    return player ? player.hand : [];
  }
}

// ============================================================================
// SOCKET.IO HANDLERS
// ============================================================================

io.on('connection', (socket) => {
  console.log('Player connected:', socket.id);

  socket.on('createRoom', ({ name, avatar }) => {
    const code = generateRoomCode();
    const room = new GameRoom(code, socket.id, name, avatar);
    rooms.set(code, room);
    socket.join(code);
    
    socket.emit('roomCreated', { 
      code, 
      state: room.getPublicState(),
      hand: room.getPlayerHand(socket.id),
      avatars: AVATARS
    });
    console.log(`Room ${code} created by ${name}`);
  });

  socket.on('joinRoom', ({ code, name, avatar }) => {
    const room = rooms.get(code.toUpperCase());
    
    if (!room) {
      socket.emit('error', { message: 'Room not found! Check the code and try again.' });
      return;
    }

    if (room.gameStarted) {
      socket.emit('error', { message: 'Game already started!' });
      return;
    }

    if (room.players.length >= 4) {
      socket.emit('error', { message: 'Room is full!' });
      return;
    }

    if (room.addPlayer(socket.id, name, avatar)) {
      socket.join(code.toUpperCase());
      
      io.to(code.toUpperCase()).emit('playerJoined', {
        state: room.getPublicState(),
        newPlayer: { name, avatar }
      });
      
      socket.emit('joinedRoom', {
        code: code.toUpperCase(),
        state: room.getPublicState(),
        hand: [],
        avatars: AVATARS
      });
      
      console.log(`${name} joined room ${code}`);
    }
  });

  socket.on('addBot', ({ code }) => {
    const room = rooms.get(code);
    if (!room) return;

    if (room.addBot()) {
      io.to(code).emit('gameUpdate', {
        state: room.getPublicState()
      });
    }
  });

  socket.on('removePlayer', ({ code, playerId }) => {
    const room = rooms.get(code);
    if (!room) return;

    const host = room.players.find(p => p.isHost);
    if (host?.id !== socket.id) return; // Only host can remove

    if (room.removePlayer(playerId)) {
      io.to(code).emit('gameUpdate', {
        state: room.getPublicState()
      });
    }
  });

  socket.on('startGame', ({ code }) => {
    const room = rooms.get(code);
    if (!room) return;

    const host = room.players.find(p => p.isHost);
    if (host?.id !== socket.id) return;

    if (room.startGame()) {
      // Send each player their hand
      room.players.forEach(player => {
        if (!player.isBot) {
          io.to(player.id).emit('gameStarted', {
            state: room.getPublicState(),
            hand: room.getPlayerHand(player.id)
          });
        }
      });

      // Start bot turns if first player is a bot
      setTimeout(() => processBotTurns(code), 1500);
    }
  });

  socket.on('playCard', ({ code, cardId, color }) => {
    const room = rooms.get(code);
    if (!room || !room.gameStarted) return;

    const result = room.playCard(socket.id, cardId, color);
    
    if (result.success) {
      // Update all players
      room.players.forEach(player => {
        if (!player.isBot) {
          io.to(player.id).emit('gameUpdate', {
            state: room.getPublicState(),
            hand: room.getPlayerHand(player.id),
            lastPlay: result.card
          });
        }
      });

      if (result.winner) {
        io.to(code).emit('gameOver', {
          winner: result.winner,
          state: room.getPublicState()
        });
      } else {
        // Process bot turns
        setTimeout(() => processBotTurns(code), 1200);
      }
    } else if (result.needsColor) {
      socket.emit('chooseColor', { cardId });
    } else {
      socket.emit('error', { message: result.error });
    }
  });

  socket.on('drawCard', ({ code }) => {
    const room = rooms.get(code);
    if (!room || !room.gameStarted) return;

    const result = room.drawCard(socket.id);
    
    if (result.success) {
      // Update all players
      room.players.forEach(player => {
        if (!player.isBot) {
          io.to(player.id).emit('gameUpdate', {
            state: room.getPublicState(),
            hand: room.getPlayerHand(player.id),
            drewCard: player.id === socket.id
          });
        }
      });

      if (!result.canPlay) {
        // Process bot turns
        setTimeout(() => processBotTurns(code), 1200);
      }
    }
  });

  socket.on('callUno', ({ code }) => {
    const room = rooms.get(code);
    if (!room) return;
    
    const player = room.players.find(p => p.id === socket.id);
    if (player && player.hand.length === 1) {
      const result = room.callUno(socket.id);
      if (result.success) {
        io.to(code).emit('unoCalled', { 
          playerName: player.name,
          avatar: player.avatar,
          state: room.getPublicState()
        });
      }
    }
  });

  socket.on('catchUno', ({ code }) => {
    const room = rooms.get(code);
    if (!room || !room.gameStarted) return;
    
    const result = room.catchUno(socket.id);
    
    if (result.success) {
      // Update all players with new state
      room.players.forEach(player => {
        if (!player.isBot) {
          io.to(player.id).emit('unoCaught', {
            catcher: { name: result.catcher.name, avatar: result.catcher.avatar },
            caught: { name: result.caught.name, avatar: result.caught.avatar },
            state: room.getPublicState(),
            hand: room.getPlayerHand(player.id)
          });
        }
      });
    } else {
      socket.emit('error', { message: result.error });
    }
  });

  socket.on('playAgain', ({ code }) => {
    const room = rooms.get(code);
    if (!room) return;

    const host = room.players.find(p => p.isHost);
    if (host?.id !== socket.id) return;

    if (room.startGame()) {
      room.players.forEach(player => {
        if (!player.isBot) {
          io.to(player.id).emit('gameStarted', {
            state: room.getPublicState(),
            hand: room.getPlayerHand(player.id)
          });
        }
      });

      setTimeout(() => processBotTurns(code), 1500);
    }
  });

  socket.on('disconnect', () => {
    console.log('Player disconnected:', socket.id);
    
    // Find and clean up rooms
    for (const [code, room] of rooms.entries()) {
      const playerIndex = room.players.findIndex(p => p.id === socket.id);
      if (playerIndex !== -1) {
        const wasHost = room.players[playerIndex].isHost;
        room.players.splice(playerIndex, 1);

        if (room.players.length === 0) {
          rooms.delete(code);
          console.log(`Room ${code} deleted (empty)`);
        } else {
          // Transfer host if needed
          if (wasHost && room.players.length > 0) {
            const newHost = room.players.find(p => !p.isBot);
            if (newHost) {
              newHost.isHost = true;
            }
          }

          io.to(code).emit('playerLeft', {
            state: room.getPublicState()
          });
        }
      }
    }
  });

  socket.on('getAvatars', () => {
    socket.emit('avatarList', { avatars: AVATARS });
  });
});

// Process bot turns
function processBotTurns(code) {
  const room = rooms.get(code);
  if (!room || !room.gameStarted || room.winner) return;

  const currentPlayer = room.players[room.currentPlayerIndex];
  if (!currentPlayer.isBot) return;

  const botAction = room.executeBotTurn();
  if (!botAction) return;

  if (botAction.action === 'play') {
    const result = room.playCard(currentPlayer.id, botAction.card.id, botAction.color);
    
    if (result.success) {
      room.players.forEach(player => {
        if (!player.isBot) {
          io.to(player.id).emit('gameUpdate', {
            state: room.getPublicState(),
            hand: room.getPlayerHand(player.id),
            lastPlay: result.card,
            botPlayed: { name: currentPlayer.name, avatar: currentPlayer.avatar }
          });
        }
      });

      // Bot automatically calls UNO when they have 1 card (after a short delay)
      if (currentPlayer.hand.length === 1) {
        setTimeout(() => {
          const unoResult = room.callUno(currentPlayer.id);
          if (unoResult.success) {
            io.to(code).emit('unoCalled', { 
              playerName: currentPlayer.name,
              avatar: currentPlayer.avatar,
              state: room.getPublicState()
            });
          }
        }, 500); // Bot calls UNO quickly but not instantly
      }

      if (result.winner) {
        io.to(code).emit('gameOver', {
          winner: result.winner,
          state: room.getPublicState()
        });
        return;
      }
    }
  } else {
    room.drawCard(currentPlayer.id);
    
    room.players.forEach(player => {
      if (!player.isBot) {
        io.to(player.id).emit('gameUpdate', {
          state: room.getPublicState(),
          hand: room.getPlayerHand(player.id),
          botDrew: { name: currentPlayer.name, avatar: currentPlayer.avatar }
        });
      }
    });
  }

  // Continue with next bot if needed
  setTimeout(() => processBotTurns(code), 1200);
}

// Catch-all for React routing
app.get('*', (req, res) => {
  res.sendFile(path.join(buildPath, 'index.html'));
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`🎴 UNO Server running on port ${PORT}`);
});
