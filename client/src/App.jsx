import React, { useState, useEffect, useCallback, useRef } from 'react';
import { io } from 'socket.io-client';

// ============================================================================
// SOCKET CONNECTION
// ============================================================================

const SOCKET_URL = process.env.NODE_ENV === 'production' 
  ? window.location.origin 
  : 'http://localhost:3001';

const socket = io(SOCKET_URL, {
  autoConnect: false
});

// ============================================================================
// CONFETTI COMPONENT
// ============================================================================

const Confetti = ({ active }) => {
  const [particles, setParticles] = useState([]);

  useEffect(() => {
    if (active) {
      const newParticles = Array.from({ length: 50 }, (_, i) => ({
        id: i,
        x: Math.random() * 100,
        delay: Math.random() * 2,
        duration: 2 + Math.random() * 2,
        color: ['#FF6B6B', '#4ECDC4', '#FFE66D', '#95E1D3', '#FF8B94', '#A8E6CF'][Math.floor(Math.random() * 6)],
        size: 8 + Math.random() * 12
      }));
      setParticles(newParticles);
    } else {
      setParticles([]);
    }
  }, [active]);

  if (!active) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      pointerEvents: 'none',
      overflow: 'hidden',
      zIndex: 1000
    }}>
      {particles.map(p => (
        <div
          key={p.id}
          style={{
            position: 'absolute',
            left: `${p.x}%`,
            top: '-20px',
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
            borderRadius: Math.random() > 0.5 ? '50%' : '2px',
            animation: `confettiFall ${p.duration}s ease-in ${p.delay}s infinite`,
            transform: `rotate(${Math.random() * 360}deg)`
          }}
        />
      ))}
      <style>{`
        @keyframes confettiFall {
          0% { transform: translateY(0) rotate(0deg); opacity: 1; }
          100% { transform: translateY(100vh) rotate(720deg); opacity: 0; }
        }
      `}</style>
    </div>
  );
};

// ============================================================================
// UNO CARD COMPONENT
// ============================================================================

const COLOR_STYLES = {
  red: { bg: 'linear-gradient(135deg, #FF6B6B 0%, #EE5A5A 100%)', glow: '#FF6B6B' },
  blue: { bg: 'linear-gradient(135deg, #4ECDC4 0%, #44A3A0 100%)', glow: '#4ECDC4' },
  green: { bg: 'linear-gradient(135deg, #95E1D3 0%, #7BC5B8 100%)', glow: '#95E1D3' },
  yellow: { bg: 'linear-gradient(135deg, #FFE66D 0%, #F4D35E 100%)', glow: '#FFE66D' },
  wild: { bg: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', glow: '#667eea' }
};

const Card = ({ card, onClick, disabled, small, faceDown, highlight, isNew }) => {
  const [isHovered, setIsHovered] = useState(false);
  const colorStyle = COLOR_STYLES[card?.color] || COLOR_STYLES.wild;

  const getDisplayValue = () => {
    if (!card) return '';
    if (card.type === 'number') return card.value;
    if (card.type === 'skip') return '⊘';
    if (card.type === 'reverse') return '⟲';
    if (card.type === 'draw2') return '+2';
    if (card.type === 'wild') return '🌈';
    if (card.type === 'wild4') return '+4';
    return card.value;
  };

  const size = small ? { width: 50, height: 70, fontSize: '18px' } : { width: 80, height: 120, fontSize: '32px' };

  if (faceDown) {
    return (
      <div style={{
        ...size,
        background: 'linear-gradient(135deg, #2D3436 0%, #1a1a2e 100%)',
        borderRadius: '12px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        border: '3px solid #444',
        boxShadow: '0 4px 15px rgba(0,0,0,0.3)',
        color: '#666',
        fontSize: small ? '20px' : '36px'
      }}>
        🎴
      </div>
    );
  }

  return (
    <div
      onClick={disabled ? undefined : onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        ...size,
        background: colorStyle.bg,
        borderRadius: '12px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: '"Fredoka One", cursive',
        color: card?.color === 'yellow' ? '#333' : 'white',
        textShadow: card?.color === 'yellow' ? 'none' : '2px 2px 4px rgba(0,0,0,0.3)',
        cursor: disabled ? 'default' : 'pointer',
        transform: isHovered && !disabled ? 'translateY(-15px) scale(1.1)' : highlight ? 'translateY(-10px)' : 'translateY(0)',
        transition: 'all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)',
        boxShadow: highlight 
          ? `0 0 30px ${colorStyle.glow}, 0 15px 30px rgba(0,0,0,0.4)`
          : isHovered && !disabled
            ? `0 15px 40px rgba(0,0,0,0.4)`
            : '0 4px 15px rgba(0,0,0,0.3)',
        border: highlight ? '4px solid gold' : '3px solid rgba(255,255,255,0.3)',
        animation: isNew ? 'cardAppear 0.5s ease-out' : undefined,
        position: 'relative',
        overflow: 'hidden'
      }}
    >
      {/* Shine effect */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: '50%',
        background: 'linear-gradient(to bottom, rgba(255,255,255,0.3), transparent)',
        borderRadius: '10px 10px 0 0'
      }} />
      
      <span style={{ position: 'relative', zIndex: 1 }}>{getDisplayValue()}</span>
      
      <style>{`
        @keyframes cardAppear {
          0% { transform: scale(0) rotate(-180deg); opacity: 0; }
          100% { transform: scale(1) rotate(0deg); opacity: 1; }
        }
      `}</style>
    </div>
  );
};

// ============================================================================
// AVATAR PICKER COMPONENT
// ============================================================================

const AvatarPicker = ({ avatars, selected, onSelect }) => {
  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(4, 1fr)',
      gap: '12px',
      maxWidth: '400px',
      margin: '0 auto'
    }}>
      {avatars.map(avatar => (
        <div
          key={avatar.id}
          onClick={() => onSelect(avatar)}
          style={{
            padding: '15px 10px',
            background: selected?.id === avatar.id 
              ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
              : 'rgba(255,255,255,0.1)',
            borderRadius: '16px',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            transform: selected?.id === avatar.id ? 'scale(1.1)' : 'scale(1)',
            border: selected?.id === avatar.id ? '3px solid gold' : '3px solid transparent',
            boxShadow: selected?.id === avatar.id ? '0 0 20px rgba(102, 126, 234, 0.5)' : 'none'
          }}
        >
          <div style={{ fontSize: '40px', textAlign: 'center' }}>{avatar.emoji}</div>
          <div style={{ 
            fontSize: '12px', 
            textAlign: 'center', 
            color: 'white',
            fontFamily: '"Fredoka One", cursive',
            marginTop: '5px'
          }}>
            {avatar.name}
          </div>
        </div>
      ))}
    </div>
  );
};

// ============================================================================
// COLOR PICKER COMPONENT
// ============================================================================

const ColorPicker = ({ onSelect }) => {
  const colors = [
    { name: 'red', emoji: '❤️', bg: COLOR_STYLES.red.bg },
    { name: 'blue', emoji: '💙', bg: COLOR_STYLES.blue.bg },
    { name: 'green', emoji: '💚', bg: COLOR_STYLES.green.bg },
    { name: 'yellow', emoji: '💛', bg: COLOR_STYLES.yellow.bg }
  ];

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.8)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 100,
      backdropFilter: 'blur(10px)'
    }}>
      <div style={{
        background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
        padding: '40px',
        borderRadius: '30px',
        textAlign: 'center',
        border: '4px solid rgba(255,255,255,0.2)',
        boxShadow: '0 20px 60px rgba(0,0,0,0.5)'
      }}>
        <h2 style={{
          fontFamily: '"Fredoka One", cursive',
          color: 'white',
          fontSize: '28px',
          marginBottom: '30px',
          textShadow: '2px 2px 4px rgba(0,0,0,0.3)'
        }}>
          Pick a Color! 🎨
        </h2>
        <div style={{ display: 'flex', gap: '20px' }}>
          {colors.map(color => (
            <button
              key={color.name}
              onClick={() => onSelect(color.name)}
              style={{
                width: '80px',
                height: '80px',
                background: color.bg,
                border: '4px solid white',
                borderRadius: '20px',
                fontSize: '40px',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: '0 8px 25px rgba(0,0,0,0.3)'
              }}
              onMouseOver={e => e.target.style.transform = 'scale(1.15)'}
              onMouseOut={e => e.target.style.transform = 'scale(1)'}
            >
              {color.emoji}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// PLAYER DISPLAY COMPONENT
// ============================================================================

const PlayerDisplay = ({ player, isCurrentTurn, position }) => {
  const positionStyles = {
    top: { top: '10px', left: '50%', transform: 'translateX(-50%)' },
    left: { left: '10px', top: '50%', transform: 'translateY(-50%)' },
    right: { right: '10px', top: '50%', transform: 'translateY(-50%)' }
  };

  const hasOneCard = player.cardCount === 1;
  const showUnoWarning = hasOneCard && !player.calledUno;
  const showUnoBadge = hasOneCard && player.calledUno;

  return (
    <div style={{
      position: 'absolute',
      ...positionStyles[position],
      background: isCurrentTurn 
        ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
        : showUnoWarning
          ? 'linear-gradient(135deg, #FF6B6B 0%, #EE5A5A 100%)'
          : 'rgba(0,0,0,0.5)',
      padding: '15px 25px',
      borderRadius: '20px',
      display: 'flex',
      alignItems: 'center',
      gap: '15px',
      border: isCurrentTurn ? '3px solid gold' : showUnoWarning ? '3px solid #FFE66D' : '3px solid rgba(255,255,255,0.2)',
      boxShadow: isCurrentTurn ? '0 0 30px rgba(102, 126, 234, 0.5)' : showUnoWarning ? '0 0 20px rgba(255, 107, 107, 0.5)' : 'none',
      animation: isCurrentTurn ? 'pulse 1.5s infinite' : showUnoWarning ? 'warningPulse 0.8s infinite' : undefined,
      backdropFilter: 'blur(10px)',
      zIndex: 10
    }}>
      <div style={{ fontSize: '40px', position: 'relative' }}>
        {player.avatar?.emoji || '👤'}
        {showUnoBadge && (
          <div style={{
            position: 'absolute',
            bottom: '-5px',
            right: '-10px',
            background: '#11998e',
            borderRadius: '50%',
            width: '24px',
            height: '24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '14px',
            border: '2px solid white'
          }}>
            ✓
          </div>
        )}
      </div>
      <div>
        <div style={{
          fontFamily: '"Fredoka One", cursive',
          color: 'white',
          fontSize: '18px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          {player.name}
          {player.isBot && ' 🤖'}
          {hasOneCard && (
            <span style={{
              background: player.calledUno ? '#11998e' : '#FFE66D',
              color: player.calledUno ? 'white' : '#333',
              padding: '2px 8px',
              borderRadius: '10px',
              fontSize: '12px'
            }}>
              {player.calledUno ? 'UNO!' : '1 CARD!'}
            </span>
          )}
        </div>
        <div style={{
          display: 'flex',
          gap: '5px',
          marginTop: '5px'
        }}>
          {Array.from({ length: Math.min(player.cardCount, 10) }).map((_, i) => (
            <div
              key={i}
              style={{
                width: '20px',
                height: '28px',
                background: 'linear-gradient(135deg, #2D3436 0%, #1a1a2e 100%)',
                borderRadius: '4px',
                border: '1px solid #444'
              }}
            />
          ))}
          {player.cardCount > 10 && (
            <span style={{ color: 'white', fontFamily: '"Fredoka One", cursive', fontSize: '14px' }}>
              +{player.cardCount - 10}
            </span>
          )}
        </div>
      </div>
      <style>{`
        @keyframes pulse {
          0%, 100% { box-shadow: 0 0 30px rgba(102, 126, 234, 0.5); }
          50% { box-shadow: 0 0 50px rgba(102, 126, 234, 0.8); }
        }
        @keyframes warningPulse {
          0%, 100% { box-shadow: 0 0 20px rgba(255, 107, 107, 0.5); }
          50% { box-shadow: 0 0 35px rgba(255, 107, 107, 0.8); }
        }
      `}</style>
    </div>
  );
};

// ============================================================================
// UNO BUTTON COMPONENT
// ============================================================================

const UnoButton = ({ onClick, disabled, mode, targetName }) => {
  const [pressed, setPressed] = useState(false);

  const isCallMode = mode === 'call';
  const isCatchMode = mode === 'catch';

  const buttonText = isCallMode ? 'UNO! 🎉' : `Catch ${targetName}! 👀`;
  const bgGradient = isCallMode 
    ? 'linear-gradient(135deg, #FF6B6B 0%, #EE5A5A 100%)'
    : 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)';

  return (
    <button
      onClick={() => {
        if (!disabled) {
          setPressed(true);
          onClick();
          setTimeout(() => setPressed(false), 500);
        }
      }}
      disabled={disabled}
      style={{
        padding: '15px 30px',
        fontSize: '20px',
        fontFamily: '"Fredoka One", cursive',
        background: pressed
          ? 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)'
          : bgGradient,
        color: 'white',
        border: '4px solid white',
        borderRadius: '50px',
        cursor: disabled ? 'default' : 'pointer',
        boxShadow: pressed
          ? '0 0 40px rgba(245, 87, 108, 0.8)'
          : '0 8px 25px rgba(0,0,0,0.3)',
        transform: pressed ? 'scale(1.2)' : 'scale(1)',
        transition: 'all 0.2s ease',
        opacity: disabled ? 0.5 : 1,
        textShadow: '2px 2px 4px rgba(0,0,0,0.3)',
        animation: isCatchMode && !disabled ? 'catchPulse 0.5s infinite' : undefined,
        whiteSpace: 'nowrap'
      }}
    >
      {buttonText}
      <style>{`
        @keyframes catchPulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.1); }
        }
      `}</style>
    </button>
  );
};

// ============================================================================
// UNO TIMER COMPONENT (shows countdown for grace period)
// ============================================================================

const UnoTimer = ({ timeRemaining, playerName }) => {
  if (timeRemaining <= 0) return null;
  
  const seconds = Math.ceil(timeRemaining / 1000);
  
  return (
    <div style={{
      position: 'fixed',
      top: '160px',
      left: '50%',
      transform: 'translateX(-50%)',
      background: 'linear-gradient(135deg, #FF6B6B 0%, #EE5A5A 100%)',
      padding: '15px 30px',
      borderRadius: '20px',
      fontFamily: '"Fredoka One", cursive',
      fontSize: '18px',
      color: 'white',
      boxShadow: '0 10px 40px rgba(0,0,0,0.4)',
      zIndex: 150,
      animation: 'timerPulse 1s infinite',
      border: '3px solid white'
    }}>
      ⏰ {playerName} has {seconds}s to call UNO!
      <style>{`
        @keyframes timerPulse {
          0%, 100% { transform: translateX(-50%) scale(1); }
          50% { transform: translateX(-50%) scale(1.05); }
        }
      `}</style>
    </div>
  );
};

// ============================================================================
// MESSAGE TOAST COMPONENT
// ============================================================================

const MessageToast = ({ message, type }) => {
  if (!message) return null;

  const backgrounds = {
    info: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    success: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
    warning: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    action: 'linear-gradient(135deg, #FFE66D 0%, #F4D35E 100%)'
  };

  return (
    <div style={{
      position: 'fixed',
      top: '100px',
      left: '50%',
      transform: 'translateX(-50%)',
      background: backgrounds[type] || backgrounds.info,
      padding: '20px 40px',
      borderRadius: '20px',
      fontFamily: '"Fredoka One", cursive',
      fontSize: '22px',
      color: type === 'action' ? '#333' : 'white',
      boxShadow: '0 10px 40px rgba(0,0,0,0.4)',
      zIndex: 200,
      animation: 'toastIn 0.5s ease-out',
      textShadow: type === 'action' ? 'none' : '2px 2px 4px rgba(0,0,0,0.3)',
      border: '3px solid rgba(255,255,255,0.3)'
    }}>
      {message}
      <style>{`
        @keyframes toastIn {
          0% { transform: translateX(-50%) translateY(-100px); opacity: 0; }
          100% { transform: translateX(-50%) translateY(0); opacity: 1; }
        }
      `}</style>
    </div>
  );
};

// ============================================================================
// MAIN APP COMPONENT
// ============================================================================

export default function App() {
  const [screen, setScreen] = useState('home'); // home, create, join, lobby, game
  const [playerName, setPlayerName] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState(null);
  const [roomCode, setRoomCode] = useState('');
  const [gameState, setGameState] = useState(null);
  const [hand, setHand] = useState([]);
  const [avatars, setAvatars] = useState([]);
  const [error, setError] = useState('');
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [pendingCardId, setPendingCardId] = useState(null);
  const [message, setMessage] = useState(null);
  const [messageType, setMessageType] = useState('info');
  const [showConfetti, setShowConfetti] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [newCardId, setNewCardId] = useState(null);

  const messageTimeoutRef = useRef(null);
  const unoTimerRef = useRef(null);

  // Poll for state updates when someone might be in UNO grace period
  useEffect(() => {
    if (!gameState?.gameStarted || gameState?.winner) {
      if (unoTimerRef.current) {
        clearInterval(unoTimerRef.current);
        unoTimerRef.current = null;
      }
      return;
    }

    // Check if anyone has 1 card and hasn't called UNO
    const someoneNeedsTracking = gameState?.players.some(p => 
      p.cardCount === 1 && !p.calledUno && (p.unoGraceRemaining > 0 || p.canBeCaught)
    );

    if (someoneNeedsTracking && !unoTimerRef.current) {
      // Request state updates every 500ms while tracking UNO
      unoTimerRef.current = setInterval(() => {
        // Force a re-render to update timers
        setGameState(prev => prev ? { ...prev } : prev);
      }, 500);
    } else if (!someoneNeedsTracking && unoTimerRef.current) {
      clearInterval(unoTimerRef.current);
      unoTimerRef.current = null;
    }

    return () => {
      if (unoTimerRef.current) {
        clearInterval(unoTimerRef.current);
        unoTimerRef.current = null;
      }
    };
  }, [gameState?.gameStarted, gameState?.winner, gameState?.players]);

  const showMessage = useCallback((msg, type = 'info', duration = 3000) => {
    if (messageTimeoutRef.current) {
      clearTimeout(messageTimeoutRef.current);
    }
    setMessage(msg);
    setMessageType(type);
    messageTimeoutRef.current = setTimeout(() => {
      setMessage(null);
    }, duration);
  }, []);

  // Socket connection and event handlers
  useEffect(() => {
    socket.connect();

    socket.on('connect', () => {
      setIsConnected(true);
      socket.emit('getAvatars');
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('avatarList', ({ avatars }) => {
      setAvatars(avatars);
      if (avatars.length > 0) {
        setSelectedAvatar(avatars[0]);
      }
    });

    socket.on('roomCreated', ({ code, state, hand, avatars }) => {
      setRoomCode(code);
      setGameState(state);
      setHand(hand);
      setAvatars(avatars);
      setScreen('lobby');
    });

    socket.on('joinedRoom', ({ code, state, avatars }) => {
      setRoomCode(code);
      setGameState(state);
      setAvatars(avatars);
      setScreen('lobby');
    });

    socket.on('playerJoined', ({ state, newPlayer }) => {
      setGameState(state);
      showMessage(`${newPlayer.name} ${newPlayer.avatar?.emoji || ''} joined!`, 'success');
    });

    socket.on('playerLeft', ({ state }) => {
      setGameState(state);
      showMessage('A player left the game', 'warning');
    });

    socket.on('gameStarted', ({ state, hand }) => {
      setGameState(state);
      setHand(hand);
      setScreen('game');
      showMessage("Let's Play! 🎮", 'success');
    });

    socket.on('gameUpdate', ({ state, hand: newHand, lastPlay, drewCard, botPlayed, botDrew }) => {
      setGameState(state);
      if (newHand) {
        // Detect new cards
        if (newHand.length > hand.length) {
          const newCard = newHand.find(c => !hand.some(h => h.id === c.id));
          if (newCard) {
            setNewCardId(newCard.id);
            setTimeout(() => setNewCardId(null), 500);
          }
        }
        setHand(newHand);
      }
      
      if (lastPlay && state.lastAction) {
        const action = state.lastAction;
        if (action.type === 'skip') {
          showMessage(`${action.player} skipped ${action.skipped}! ⊘`, 'action');
        } else if (action.type === 'reverse') {
          showMessage(`${action.player} reversed! ⟲`, 'action');
        } else if (action.type === 'draw2') {
          showMessage(`${action.player} made ${action.target} draw 2! 😱`, 'warning');
        } else if (action.type === 'wild4') {
          showMessage(`${action.player} made ${action.target} draw 4! 🔥`, 'warning');
        }
      }

      if (botPlayed) {
        showMessage(`${botPlayed.name} ${botPlayed.avatar?.emoji || '🤖'} played!`, 'info');
      }

      if (botDrew) {
        showMessage(`${botDrew.name} ${botDrew.avatar?.emoji || '🤖'} drew a card`, 'info');
      }
    });

    socket.on('chooseColor', ({ cardId }) => {
      setPendingCardId(cardId);
      setShowColorPicker(true);
    });

    socket.on('unoCalled', ({ playerName, avatar, state }) => {
      if (state) setGameState(state);
      showMessage(`${playerName} ${avatar?.emoji || ''} says UNO! 🎉`, 'success');
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 3000);
    });

    socket.on('unoCaught', ({ catcher, caught, state, hand: newHand }) => {
      setGameState(state);
      if (newHand) setHand(newHand);
      showMessage(`${catcher.name} ${catcher.avatar?.emoji || ''} caught ${caught.name}! +2 cards! 😱`, 'warning', 4000);
    });

    socket.on('gameOver', ({ winner, state }) => {
      setGameState(state);
      setShowConfetti(true);
      showMessage(`${winner.name} ${winner.avatar?.emoji || ''} WINS! 🏆`, 'success', 10000);
    });

    socket.on('error', ({ message }) => {
      setError(message);
      setTimeout(() => setError(''), 3000);
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('avatarList');
      socket.off('roomCreated');
      socket.off('joinedRoom');
      socket.off('playerJoined');
      socket.off('playerLeft');
      socket.off('gameStarted');
      socket.off('gameUpdate');
      socket.off('chooseColor');
      socket.off('unoCalled');
      socket.off('unoCaught');
      socket.off('gameOver');
      socket.off('error');
    };
  }, [hand, showMessage]);

  const createRoom = () => {
    if (!playerName.trim()) {
      setError('Please enter your name!');
      return;
    }
    socket.emit('createRoom', { name: playerName, avatar: selectedAvatar });
  };

  const joinRoom = () => {
    if (!playerName.trim()) {
      setError('Please enter your name!');
      return;
    }
    if (!roomCode.trim()) {
      setError('Please enter a room code!');
      return;
    }
    socket.emit('joinRoom', { code: roomCode.toUpperCase(), name: playerName, avatar: selectedAvatar });
  };

  const addBot = () => {
    socket.emit('addBot', { code: roomCode });
  };

  const startGame = () => {
    socket.emit('startGame', { code: roomCode });
  };

  const playCard = (cardId, color = null) => {
    socket.emit('playCard', { code: roomCode, cardId, color });
  };

  const drawCard = () => {
    socket.emit('drawCard', { code: roomCode });
  };

  const callUno = () => {
    socket.emit('callUno', { code: roomCode });
  };

  const catchUno = () => {
    socket.emit('catchUno', { code: roomCode });
  };

  const handleColorSelect = (color) => {
    setShowColorPicker(false);
    if (pendingCardId) {
      playCard(pendingCardId, color);
      setPendingCardId(null);
    }
  };

  const playAgain = () => {
    socket.emit('playAgain', { code: roomCode });
  };

  const canPlayCard = (card) => {
    if (!gameState?.topCard) return false;
    if (card.type === 'wild' || card.type === 'wild4') return true;
    if (card.color === gameState.currentColor) return true;
    if (card.value === gameState.topCard.value && card.type === gameState.topCard.type) return true;
    return false;
  };

  const isMyTurn = gameState?.currentPlayerId === socket.id;
  const myPlayer = gameState?.players.find(p => p.id === socket.id);
  const otherPlayers = gameState?.players.filter(p => p.id !== socket.id) || [];

  // UNO button logic
  const iHaveOneCard = hand.length === 1;
  const iCalledUno = myPlayer?.calledUno;
  const myGraceRemaining = myPlayer?.unoGraceRemaining || 0;
  
  // Find catchable players (others who have 1 card, didn't call UNO, and grace period expired)
  const catchablePlayers = gameState?.players.filter(p => 
    p.id !== socket.id && p.canBeCaught
  ) || [];
  const canCatchSomeone = catchablePlayers.length > 0;

  // Find players in grace period (for timer display)
  const playersInGracePeriod = gameState?.players.filter(p => 
    p.id !== socket.id && 
    p.cardCount === 1 && 
    !p.calledUno && 
    p.unoGraceRemaining > 0
  ) || [];

  // ============================================================================
  // RENDER SCREENS
  // ============================================================================

  // Home Screen
  if (screen === 'home') {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'system-ui, sans-serif',
        padding: '20px'
      }}>
        <link href="https://fonts.googleapis.com/css2?family=Fredoka+One&display=swap" rel="stylesheet" />
        
        <h1 style={{
          fontFamily: '"Fredoka One", cursive',
          fontSize: '80px',
          color: 'white',
          textShadow: '4px 4px 0 #FF6B6B, 8px 8px 0 rgba(0,0,0,0.2)',
          marginBottom: '20px',
          animation: 'bounce 2s infinite'
        }}>
          UNO! 🎴
        </h1>

        <p style={{
          color: 'white',
          fontSize: '24px',
          fontFamily: '"Fredoka One", cursive',
          marginBottom: '50px',
          textShadow: '2px 2px 4px rgba(0,0,0,0.3)'
        }}>
          The Super Fun Card Game!
        </p>

        <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', justifyContent: 'center' }}>
          <button
            onClick={() => setScreen('create')}
            style={{
              padding: '25px 50px',
              fontSize: '28px',
              fontFamily: '"Fredoka One", cursive',
              background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
              color: 'white',
              border: '4px solid white',
              borderRadius: '25px',
              cursor: 'pointer',
              boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
              transition: 'all 0.2s ease',
              textShadow: '2px 2px 4px rgba(0,0,0,0.3)'
            }}
            onMouseOver={e => e.target.style.transform = 'scale(1.1) rotate(-2deg)'}
            onMouseOut={e => e.target.style.transform = 'scale(1)'}
          >
            Create Game 🎮
          </button>

          <button
            onClick={() => setScreen('join')}
            style={{
              padding: '25px 50px',
              fontSize: '28px',
              fontFamily: '"Fredoka One", cursive',
              background: 'linear-gradient(135deg, #FF6B6B 0%, #EE5A5A 100%)',
              color: 'white',
              border: '4px solid white',
              borderRadius: '25px',
              cursor: 'pointer',
              boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
              transition: 'all 0.2s ease',
              textShadow: '2px 2px 4px rgba(0,0,0,0.3)'
            }}
            onMouseOver={e => e.target.style.transform = 'scale(1.1) rotate(2deg)'}
            onMouseOut={e => e.target.style.transform = 'scale(1)'}
          >
            Join Game 🚀
          </button>
        </div>

        <div style={{
          position: 'fixed',
          bottom: '20px',
          color: 'white',
          opacity: 0.7,
          fontFamily: '"Fredoka One", cursive'
        }}>
          {isConnected ? '🟢 Connected' : '🔴 Connecting...'}
        </div>

        <style>{`
          @keyframes bounce {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-20px); }
          }
        `}</style>
      </div>
    );
  }

  // Create/Join Screen
  if (screen === 'create' || screen === 'join') {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '40px 20px',
        fontFamily: 'system-ui, sans-serif'
      }}>
        <link href="https://fonts.googleapis.com/css2?family=Fredoka+One&display=swap" rel="stylesheet" />

        <button
          onClick={() => setScreen('home')}
          style={{
            position: 'absolute',
            top: '20px',
            left: '20px',
            padding: '10px 20px',
            fontSize: '18px',
            fontFamily: '"Fredoka One", cursive',
            background: 'rgba(255,255,255,0.2)',
            color: 'white',
            border: '2px solid white',
            borderRadius: '15px',
            cursor: 'pointer'
          }}
        >
          ← Back
        </button>

        <h2 style={{
          fontFamily: '"Fredoka One", cursive',
          fontSize: '40px',
          color: 'white',
          textShadow: '3px 3px 0 rgba(0,0,0,0.2)',
          marginBottom: '30px'
        }}>
          {screen === 'create' ? 'Create a Game! 🎮' : 'Join a Game! 🚀'}
        </h2>

        <div style={{
          background: 'rgba(255,255,255,0.1)',
          padding: '40px',
          borderRadius: '30px',
          backdropFilter: 'blur(10px)',
          border: '3px solid rgba(255,255,255,0.2)',
          maxWidth: '500px',
          width: '100%'
        }}>
          <label style={{
            display: 'block',
            fontFamily: '"Fredoka One", cursive',
            color: 'white',
            fontSize: '20px',
            marginBottom: '10px'
          }}>
            What's your name? 😊
          </label>
          <input
            type="text"
            value={playerName}
            onChange={e => setPlayerName(e.target.value)}
            placeholder="Type your name..."
            maxLength={15}
            style={{
              width: '100%',
              padding: '20px',
              fontSize: '24px',
              fontFamily: '"Fredoka One", cursive',
              border: '3px solid white',
              borderRadius: '15px',
              background: 'rgba(255,255,255,0.9)',
              marginBottom: '30px',
              boxSizing: 'border-box'
            }}
          />

          {screen === 'join' && (
            <>
              <label style={{
                display: 'block',
                fontFamily: '"Fredoka One", cursive',
                color: 'white',
                fontSize: '20px',
                marginBottom: '10px'
              }}>
                Room Code 🔑
              </label>
              <input
                type="text"
                value={roomCode}
                onChange={e => setRoomCode(e.target.value.toUpperCase())}
                placeholder="ABCD"
                maxLength={4}
                style={{
                  width: '100%',
                  padding: '20px',
                  fontSize: '32px',
                  fontFamily: '"Fredoka One", cursive',
                  border: '3px solid white',
                  borderRadius: '15px',
                  background: 'rgba(255,255,255,0.9)',
                  marginBottom: '30px',
                  textAlign: 'center',
                  letterSpacing: '10px',
                  boxSizing: 'border-box'
                }}
              />
            </>
          )}

          <label style={{
            display: 'block',
            fontFamily: '"Fredoka One", cursive',
            color: 'white',
            fontSize: '20px',
            marginBottom: '15px'
          }}>
            Pick your buddy! 🐾
          </label>
          <AvatarPicker
            avatars={avatars}
            selected={selectedAvatar}
            onSelect={setSelectedAvatar}
          />

          {error && (
            <div style={{
              background: '#FF6B6B',
              color: 'white',
              padding: '15px',
              borderRadius: '10px',
              marginTop: '20px',
              fontFamily: '"Fredoka One", cursive',
              textAlign: 'center'
            }}>
              {error}
            </div>
          )}

          <button
            onClick={screen === 'create' ? createRoom : joinRoom}
            style={{
              width: '100%',
              padding: '20px',
              fontSize: '28px',
              fontFamily: '"Fredoka One", cursive',
              background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
              color: 'white',
              border: '4px solid white',
              borderRadius: '20px',
              cursor: 'pointer',
              marginTop: '30px',
              boxShadow: '0 8px 25px rgba(0,0,0,0.3)',
              textShadow: '2px 2px 4px rgba(0,0,0,0.3)'
            }}
          >
            {screen === 'create' ? "Let's Go! 🎉" : 'Join! 🚀'}
          </button>
        </div>
      </div>
    );
  }

  // Lobby Screen
  if (screen === 'lobby') {
    const isHost = myPlayer?.isHost;

    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%)',
        padding: '40px 20px',
        fontFamily: 'system-ui, sans-serif'
      }}>
        <link href="https://fonts.googleapis.com/css2?family=Fredoka+One&display=swap" rel="stylesheet" />

        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
          <h2 style={{
            fontFamily: '"Fredoka One", cursive',
            fontSize: '36px',
            color: 'white',
            textShadow: '3px 3px 0 rgba(0,0,0,0.2)'
          }}>
            Room Code:
          </h2>
          <div style={{
            fontFamily: '"Fredoka One", cursive',
            fontSize: '72px',
            color: 'white',
            textShadow: '4px 4px 0 #FF6B6B',
            letterSpacing: '15px',
            background: 'rgba(0,0,0,0.2)',
            padding: '20px 40px',
            borderRadius: '20px',
            display: 'inline-block'
          }}>
            {roomCode}
          </div>
          <p style={{
            fontFamily: '"Fredoka One", cursive',
            color: 'white',
            fontSize: '18px',
            marginTop: '15px',
            opacity: 0.8
          }}>
            Share this code with friends to play! 📱
          </p>
        </div>

        <div style={{
          background: 'rgba(255,255,255,0.1)',
          padding: '30px',
          borderRadius: '25px',
          maxWidth: '600px',
          margin: '0 auto',
          backdropFilter: 'blur(10px)',
          border: '3px solid rgba(255,255,255,0.2)'
        }}>
          <h3 style={{
            fontFamily: '"Fredoka One", cursive',
            color: 'white',
            fontSize: '24px',
            marginBottom: '20px'
          }}>
            Players ({gameState?.players.length}/4) 👥
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            {gameState?.players.map((player, i) => (
              <div
                key={player.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '15px',
                  background: player.id === socket.id 
                    ? 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)'
                    : 'rgba(255,255,255,0.1)',
                  padding: '20px',
                  borderRadius: '15px',
                  border: player.id === socket.id ? '3px solid white' : '2px solid transparent'
                }}
              >
                <div style={{ fontSize: '50px' }}>{player.avatar?.emoji || '👤'}</div>
                <div>
                  <div style={{
                    fontFamily: '"Fredoka One", cursive',
                    color: 'white',
                    fontSize: '22px'
                  }}>
                    {player.name}
                    {player.isHost && ' 👑'}
                    {player.isBot && ' 🤖'}
                    {player.id === socket.id && ' (You!)'}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {isHost && gameState?.players.length < 4 && (
            <button
              onClick={addBot}
              style={{
                width: '100%',
                padding: '15px',
                fontSize: '20px',
                fontFamily: '"Fredoka One", cursive',
                background: 'rgba(255,255,255,0.2)',
                color: 'white',
                border: '3px dashed white',
                borderRadius: '15px',
                cursor: 'pointer',
                marginTop: '20px'
              }}
            >
              + Add Smart Bot 🤖
            </button>
          )}

          {isHost && gameState?.players.length >= 2 && (
            <button
              onClick={startGame}
              style={{
                width: '100%',
                padding: '25px',
                fontSize: '28px',
                fontFamily: '"Fredoka One", cursive',
                background: 'linear-gradient(135deg, #FF6B6B 0%, #EE5A5A 100%)',
                color: 'white',
                border: '4px solid white',
                borderRadius: '20px',
                cursor: 'pointer',
                marginTop: '30px',
                boxShadow: '0 8px 25px rgba(0,0,0,0.3)',
                textShadow: '2px 2px 4px rgba(0,0,0,0.3)'
              }}
            >
              Start Game! 🎮
            </button>
          )}

          {!isHost && (
            <p style={{
              textAlign: 'center',
              fontFamily: '"Fredoka One", cursive',
              color: 'white',
              fontSize: '18px',
              marginTop: '30px',
              opacity: 0.8
            }}>
              Waiting for the host to start... ⏳
            </p>
          )}
        </div>
      </div>
    );
  }

  // Game Screen
  if (screen === 'game') {
    const positions = ['top', 'left', 'right'];

    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
        position: 'relative',
        overflow: 'hidden',
        fontFamily: 'system-ui, sans-serif'
      }}>
        <link href="https://fonts.googleapis.com/css2?family=Fredoka+One&display=swap" rel="stylesheet" />

        <Confetti active={showConfetti} />
        <MessageToast message={message} type={messageType} />
        {showColorPicker && <ColorPicker onSelect={handleColorSelect} />}

        {/* Other players */}
        {otherPlayers.map((player, i) => (
          <PlayerDisplay
            key={player.id}
            player={player}
            isCurrentTurn={gameState?.currentPlayerId === player.id}
            position={positions[i % 3]}
          />
        ))}

        {/* Center play area */}
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          display: 'flex',
          alignItems: 'center',
          gap: '40px'
        }}>
          {/* Draw pile */}
          <div
            onClick={isMyTurn && !gameState?.winner ? drawCard : undefined}
            style={{
              cursor: isMyTurn && !gameState?.winner ? 'pointer' : 'default',
              transition: 'transform 0.2s ease'
            }}
            onMouseOver={e => isMyTurn && (e.currentTarget.style.transform = 'scale(1.1)')}
            onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'}
          >
            <Card card={{}} faceDown />
            <div style={{
              textAlign: 'center',
              fontFamily: '"Fredoka One", cursive',
              color: 'white',
              marginTop: '10px',
              fontSize: '14px'
            }}>
              Draw ({gameState?.deckCount})
            </div>
          </div>

          {/* Discard pile / Top card */}
          <div>
            <Card card={gameState?.topCard} />
            {/* Current color indicator */}
            <div style={{
              marginTop: '15px',
              textAlign: 'center',
              padding: '8px 20px',
              background: COLOR_STYLES[gameState?.currentColor]?.bg || 'gray',
              borderRadius: '20px',
              fontFamily: '"Fredoka One", cursive',
              color: gameState?.currentColor === 'yellow' ? '#333' : 'white',
              fontSize: '16px',
              textTransform: 'capitalize',
              boxShadow: `0 0 20px ${COLOR_STYLES[gameState?.currentColor]?.glow || 'gray'}`
            }}>
              {gameState?.currentColor}
            </div>
          </div>

          {/* Direction indicator */}
          <div style={{
            fontSize: '60px',
            animation: 'spin 3s linear infinite',
            animationDirection: gameState?.direction === 1 ? 'normal' : 'reverse'
          }}>
            🔄
          </div>
        </div>

        {/* Winner overlay */}
        {gameState?.winner && (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.8)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 500,
            flexDirection: 'column'
          }}>
            <div style={{ fontSize: '100px', marginBottom: '20px' }}>
              {gameState.winner.avatar?.emoji || '🎉'}
            </div>
            <h1 style={{
              fontFamily: '"Fredoka One", cursive',
              fontSize: '48px',
              color: 'white',
              textShadow: '4px 4px 0 #FF6B6B',
              marginBottom: '20px'
            }}>
              {gameState.winner.name} Wins! 🏆
            </h1>
            {myPlayer?.isHost && (
              <button
                onClick={playAgain}
                style={{
                  padding: '20px 50px',
                  fontSize: '28px',
                  fontFamily: '"Fredoka One", cursive',
                  background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
                  color: 'white',
                  border: '4px solid white',
                  borderRadius: '25px',
                  cursor: 'pointer',
                  boxShadow: '0 8px 25px rgba(0,0,0,0.3)'
                }}
              >
                Play Again! 🎮
              </button>
            )}
          </div>
        )}

        {/* Your turn indicator */}
        {isMyTurn && !gameState?.winner && (
          <div style={{
            position: 'fixed',
            top: '20px',
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
            padding: '15px 40px',
            borderRadius: '30px',
            fontFamily: '"Fredoka One", cursive',
            fontSize: '24px',
            color: 'white',
            boxShadow: '0 0 30px rgba(56, 239, 125, 0.5)',
            animation: 'pulse 1.5s infinite',
            zIndex: 50
          }}>
            Your Turn! 🎯
          </div>
        )}

        {/* Timer for players in grace period */}
        {playersInGracePeriod.map(p => (
          <UnoTimer 
            key={p.id} 
            timeRemaining={p.unoGraceRemaining} 
            playerName={p.name} 
          />
        ))}

        {/* Player's hand */}
        <div style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          background: 'linear-gradient(to top, rgba(26,26,46,0.98), rgba(26,26,46,0.9))',
          padding: '20px',
          borderTop: '4px solid rgba(255,215,0,0.3)'
        }}>
          {/* Player info bar */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '15px'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '15px'
            }}>
              <div style={{ fontSize: '40px' }}>{myPlayer?.avatar?.emoji || '👤'}</div>
              <div style={{
                fontFamily: '"Fredoka One", cursive',
                color: 'white',
                fontSize: '20px'
              }}>
                {myPlayer?.name} • {hand.length} cards
                {iHaveOneCard && !iCalledUno && (
                  <span style={{
                    marginLeft: '10px',
                    background: '#FFE66D',
                    color: '#333',
                    padding: '4px 12px',
                    borderRadius: '15px',
                    fontSize: '14px',
                    animation: 'blink 0.5s infinite'
                  }}>
                    ⚠️ CALL UNO!
                  </span>
                )}
                {iHaveOneCard && iCalledUno && (
                  <span style={{
                    marginLeft: '10px',
                    background: '#11998e',
                    color: 'white',
                    padding: '4px 12px',
                    borderRadius: '15px',
                    fontSize: '14px'
                  }}>
                    ✓ UNO!
                  </span>
                )}
              </div>
            </div>

            {hand.length <= 2 && !gameState?.winner && (
              <UnoButton 
                onClick={callUno} 
                disabled={hand.length !== 1 || iCalledUno} 
                mode="call"
              />
            )}

            {canCatchSomeone && !gameState?.winner && (
              <UnoButton 
                onClick={catchUno} 
                disabled={false}
                mode="catch"
                targetName={catchablePlayers[0]?.name}
              />
            )}
          </div>

          {/* Cards */}
          <div style={{
            display: 'flex',
            gap: '10px',
            overflowX: 'auto',
            padding: '10px 0',
            justifyContent: hand.length <= 8 ? 'center' : 'flex-start'
          }}>
            {hand.map(card => {
              const playable = isMyTurn && canPlayCard(card) && !gameState?.winner;
              return (
                <div key={card.id} style={{ flexShrink: 0 }}>
                  <Card
                    card={card}
                    onClick={() => playable && playCard(card.id)}
                    disabled={!playable}
                    highlight={playable}
                    isNew={newCardId === card.id}
                  />
                </div>
              );
            })}
          </div>
        </div>

        <style>{`
          @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
          @keyframes pulse {
            0%, 100% { box-shadow: 0 0 30px rgba(56, 239, 125, 0.5); }
            50% { box-shadow: 0 0 50px rgba(56, 239, 125, 0.8); }
          }
          @keyframes blink {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.5; }
          }
        `}</style>
      </div>
    );
  }

  return null;
}
