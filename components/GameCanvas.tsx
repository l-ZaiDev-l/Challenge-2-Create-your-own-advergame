import React, { useRef, useEffect, useState, useCallback } from 'react';
import { GameState, GameStats, Player, Obstacle, Collectible } from '../types';
import { UIOverlay } from './UIOverlay';

const GAME_WIDTH = 600;
const GAME_HEIGHT = 800;
const PLAYER_WIDTH = 40;
const PLAYER_HEIGHT = 60;
const INITIAL_SPEED = 5;
const BOOST_SPEED_MULTIPLIER = 2.5;
const OBSTACLE_SPAWN_RATE = 60; // Frames

export const GameCanvas = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>();
  const frameRef = useRef<number>(0);
  
  // Game State Refs (Mutable for performance in loop)
  const gameStateRef = useRef<GameState>(GameState.MENU);
  const playerRef = useRef<Player>({
    x: GAME_WIDTH / 2,
    y: GAME_HEIGHT - 100,
    width: PLAYER_WIDTH,
    height: PLAYER_HEIGHT,
    speed: INITIAL_SPEED,
    isBoosting: false,
    boostMeter: 0,
    active: true,
    id: 0
  });
  const obstaclesRef = useRef<Obstacle[]>([]);
  const collectiblesRef = useRef<Collectible[]>([]);
  const statsRef = useRef<GameStats>({ score: 0, distance: 0, highScore: 0 });
  const mouseXRef = useRef<number>(GAME_WIDTH / 2);
  const lastCommentaryEventRef = useRef<string | null>(null);
  const blitzTimerRef = useRef<number>(0);
  const particlesRef = useRef<Array<{x: number, y: number, vx: number, vy: number, life: number, color: string}>>([]);

  // React State for UI updates
  const [uiState, setUiState] = useState<GameState>(GameState.MENU);
  const [uiStats, setUiStats] = useState<GameStats>({ score: 0, distance: 0, highScore: 0 });
  const [uiBoost, setUiBoost] = useState(0);
  const [lastEvent, setLastEvent] = useState<string | null>(null);

  // Helper: Mouse Handler
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = GAME_WIDTH / rect.width;
    const rawX = (e.clientX - rect.left) * scaleX;
    // Clamp mouse X within bounds
    mouseXRef.current = Math.max(PLAYER_WIDTH/2, Math.min(GAME_WIDTH - PLAYER_WIDTH/2, rawX));
  }, []);

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [handleMouseMove]);

  // Helper: Spawn Entities
  const spawnEntity = () => {
    if (Math.random() < 0.05 + (statsRef.current.distance * 0.00001)) {
      // Spawn Obstacle
      const width = 60 + Math.random() * 100;
      obstaclesRef.current.push({
        id: Date.now() + Math.random(),
        x: Math.random() * (GAME_WIDTH - width),
        y: -100,
        width,
        height: 40,
        type: Math.random() > 0.8 ? 'DEBRIS' : 'WALL',
        active: true,
        speed: playerRef.current.speed * (Math.random() * 0.5 + 0.8)
      });
    }

    if (Math.random() < 0.03) {
      // Spawn Collectible
      const type = Math.random() > 0.7 ? 'BOOST' : 'SCORE';
      collectiblesRef.current.push({
        id: Date.now() + Math.random(),
        x: Math.random() * (GAME_WIDTH - 30),
        y: -50,
        width: 30,
        height: 30,
        type,
        value: type === 'BOOST' ? 20 : 100,
        active: true
      });
    }
  };

  // Helper: Particle System
  const spawnParticles = (x: number, y: number, color: string, count: number) => {
      for(let i=0; i<count; i++) {
          particlesRef.current.push({
              x, y,
              vx: (Math.random() - 0.5) * 10,
              vy: (Math.random() - 0.5) * 10,
              life: 1.0,
              color
          });
      }
  }

  // Core Update Loop
  const update = () => {
    if (gameStateRef.current !== GameState.PLAYING) return;

    const player = playerRef.current;
    const speedMultiplier = player.isBoosting ? BOOST_SPEED_MULTIPLIER : 1 + (statsRef.current.distance * 0.0001);
    const currentSpeed = INITIAL_SPEED * speedMultiplier;
    player.speed = currentSpeed;

    // 1. Move Player (Lerp towards mouse X)
    player.x += (mouseXRef.current - player.x) * 0.15;

    // 2. Boost Logic
    if (player.isBoosting) {
        blitzTimerRef.current -= 1;
        player.boostMeter = (blitzTimerRef.current / 300) * 100; // Visual decay
        
        // Spawn speed particles
        if (frameRef.current % 2 === 0) {
             particlesRef.current.push({
                x: player.x + (Math.random() * player.width - player.width/2),
                y: player.y + player.height,
                vx: 0,
                vy: 10,
                life: 0.5,
                color: '#facc15'
            });
        }

        if (blitzTimerRef.current <= 0) {
            player.isBoosting = false;
            player.boostMeter = 0;
            setLastEvent('Blitz Ended');
            lastCommentaryEventRef.current = 'Blitz Ended';
        }
    } else if (player.boostMeter >= 100) {
        player.isBoosting = true;
        blitzTimerRef.current = 300; // 5 seconds at 60fps
        setLastEvent('BOOST BLITZ ACTIVATED!');
        lastCommentaryEventRef.current = 'BOOST BLITZ ACTIVATED';
        
        // Explosion effect
        spawnParticles(player.x, player.y, '#facc15', 50);
    }

    // 3. Move Obstacles
    obstaclesRef.current.forEach(obs => {
      obs.y += currentSpeed;
      if (obs.y > GAME_HEIGHT) obs.active = false;

      // Collision
      if (
        obs.active &&
        player.x < obs.x + obs.width &&
        player.x + player.width > obs.x &&
        player.y < obs.y + obs.height &&
        player.y + player.height > obs.y
      ) {
        if (player.isBoosting) {
          // Destroy obstacle in boost mode
          obs.active = false;
          statsRef.current.score += 50;
          spawnParticles(obs.x + obs.width/2, obs.y + obs.height/2, '#ef4444', 20);
        } else {
          // Game Over
          gameStateRef.current = GameState.GAME_OVER;
          setUiState(GameState.GAME_OVER);
          setLastEvent('CRITICAL FAILURE');
          lastCommentaryEventRef.current = 'CRITICAL FAILURE';
          spawnParticles(player.x, player.y, '#cyan', 100);
        }
      }
    });

    // 4. Move Collectibles
    collectiblesRef.current.forEach(col => {
      col.y += currentSpeed;
      if (col.y > GAME_HEIGHT) col.active = false;

      // Collection
      const dist = Math.hypot(player.x - col.x, player.y - col.y);
      if (col.active && dist < player.width) {
        col.active = false;
        if (col.type === 'SCORE') {
            statsRef.current.score += col.value * (player.isBoosting ? 2 : 1);
            spawnParticles(col.x, col.y, '#22d3ee', 10);
        } else if (col.type === 'BOOST' && !player.isBoosting) {
            player.boostMeter = Math.min(100, player.boostMeter + col.value);
            spawnParticles(col.x, col.y, '#facc15', 15);
        }
      }
    });

    // Cleanup
    obstaclesRef.current = obstaclesRef.current.filter(o => o.active);
    collectiblesRef.current = collectiblesRef.current.filter(c => c.active);
    
    // Particles Update
    particlesRef.current.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.02;
    });
    particlesRef.current = particlesRef.current.filter(p => p.life > 0);

    // Stats Update
    statsRef.current.distance += currentSpeed * 0.01;
    statsRef.current.score += 0.1 * speedMultiplier;

    // Spawn logic
    spawnEntity();

    // Sync State to UI occasionally (every 10 frames) to avoid React render spam
    if (frameRef.current % 5 === 0) {
       setUiStats({ ...statsRef.current });
       setUiBoost(player.boostMeter);
    }

    // Event triggering for commentary
    if (frameRef.current % 600 === 0 && gameStateRef.current === GameState.PLAYING) {
         // Every 10 seconds trigger a random commentary if nothing else happened
         setLastEvent(`Checkpoint: ${Math.floor(statsRef.current.distance)}m`);
    }

    frameRef.current++;
  };

  // Rendering
  const draw = (ctx: CanvasRenderingContext2D) => {
    // Clear
    ctx.fillStyle = '#050505';
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Draw Moving Grid (Retro effect)
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const gridOffset = (frameRef.current * playerRef.current.speed) % 50;
    for(let x=0; x<=GAME_WIDTH; x+=50) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, GAME_HEIGHT);
    }
    for(let y=gridOffset; y<=GAME_HEIGHT; y+=50) {
        ctx.moveTo(0, y);
        ctx.lineTo(GAME_WIDTH, y);
    }
    ctx.stroke();

    // Draw Particles
    particlesRef.current.forEach(p => {
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI*2);
        ctx.fill();
        ctx.globalAlpha = 1.0;
    });

    // Draw Obstacles
    obstaclesRef.current.forEach(obs => {
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#ef4444';
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
      // Detail
      ctx.fillStyle = '#fee2e2';
      ctx.fillRect(obs.x + 2, obs.y + 2, obs.width - 4, 4);
      ctx.shadowBlur = 0;
    });

    // Draw Collectibles
    collectiblesRef.current.forEach(col => {
      ctx.shadowBlur = 15;
      const color = col.type === 'SCORE' ? '#22d3ee' : '#facc15';
      ctx.shadowColor = color;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(col.x, col.y, col.width/2, 0, Math.PI * 2);
      ctx.fill();
      
      // Inner glow
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(col.x, col.y, col.width/4, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    });

    // Draw Player
    const p = playerRef.current;
    ctx.save();
    ctx.translate(p.x, p.y);
    
    // Shake effect if boosting
    if (p.isBoosting) {
        ctx.translate((Math.random()-0.5)*5, (Math.random()-0.5)*5);
        ctx.shadowBlur = 30;
        ctx.shadowColor = '#facc15';
    } else {
        ctx.shadowBlur = 15;
        ctx.shadowColor = '#06b6d4';
    }

    // Ship Body
    ctx.fillStyle = p.isBoosting ? '#fef08a' : '#06b6d4';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(p.width/2, p.height);
    ctx.lineTo(0, p.height - 10);
    ctx.lineTo(-p.width/2, p.height);
    ctx.closePath();
    ctx.fill();

    // Engine Thruster
    ctx.fillStyle = p.isBoosting ? '#f59e0b' : '#ec4899';
    ctx.beginPath();
    const flicker = Math.random() * 10;
    ctx.moveTo(-5, p.height - 5);
    ctx.lineTo(5, p.height - 5);
    ctx.lineTo(0, p.height + 15 + flicker + (p.isBoosting ? 30 : 0));
    ctx.fill();

    ctx.restore();
  };

  // Main Loop
  const loop = useCallback(() => {
    update();
    if (canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) draw(ctx);
    }
    requestRef.current = requestAnimationFrame(loop);
  }, []);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(loop);
    return () => {
        if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [loop]);

  // Game Control Handlers
  const startGame = () => {
    // Reset State
    playerRef.current = {
        x: GAME_WIDTH / 2,
        y: GAME_HEIGHT - 100,
        width: PLAYER_WIDTH,
        height: PLAYER_HEIGHT,
        speed: INITIAL_SPEED,
        isBoosting: false,
        boostMeter: 0,
        active: true,
        id: 0
    };
    obstaclesRef.current = [];
    collectiblesRef.current = [];
    particlesRef.current = [];
    statsRef.current = {
        score: 0,
        distance: 0,
        highScore: statsRef.current.highScore
    };
    frameRef.current = 0;
    
    gameStateRef.current = GameState.PLAYING;
    setUiState(GameState.PLAYING);
    setLastEvent('GAME START');
  };

  return (
    <div className="relative w-full h-full flex justify-center items-center bg-black overflow-hidden">
      {/* Canvas Container */}
      <div className="relative" style={{ width: GAME_WIDTH, height: GAME_HEIGHT }}>
         <canvas 
            ref={canvasRef}
            width={GAME_WIDTH}
            height={GAME_HEIGHT}
            className="block bg-black shadow-2xl shadow-cyan-900"
         />
         {/* Overlay UI matches Canvas dimensions strictly */}
         <UIOverlay 
            gameState={uiState} 
            stats={uiStats} 
            boostMeter={uiBoost}
            onStart={startGame}
            onRestart={startGame}
            lastEvent={lastEvent}
         />
         {/* CRT Scanline Effect */}
         <div className="absolute inset-0 crt-overlay pointer-events-none z-50 opacity-50"></div>
      </div>
    </div>
  );
};