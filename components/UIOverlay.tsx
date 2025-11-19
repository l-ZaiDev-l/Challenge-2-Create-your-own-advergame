import React, { useEffect, useState } from 'react';
import { GameStats, GameState, CommentaryMessage } from '../types';
import { generateCommentary, generateTitleScreenData } from '../services/geminiService';

interface UIOverlayProps {
  gameState: GameState;
  stats: GameStats;
  boostMeter: number;
  onStart: () => void;
  onRestart: () => void;
  lastEvent: string | null;
}

export const UIOverlay: React.FC<UIOverlayProps> = ({ 
  gameState, 
  stats, 
  boostMeter, 
  onStart, 
  onRestart,
  lastEvent
}) => {
  const [messages, setMessages] = useState<CommentaryMessage[]>([]);
  const [titleData, setTitleData] = useState({ tagLine: "Initializing...", missionName: "Loading..." });
  const [loading, setLoading] = useState(false);

  // Fetch title data on mount
  useEffect(() => {
    const loadTitle = async () => {
      const data = await generateTitleScreenData();
      setTitleData(data);
    };
    loadTitle();
  }, []);

  // Handle Gemini Commentary Trigger
  useEffect(() => {
    if (lastEvent) {
      const fetchCommentary = async () => {
        const text = await generateCommentary(lastEvent, stats.score);
        const msg: CommentaryMessage = {
          id: Date.now().toString(),
          text,
          type: lastEvent.includes('Crash') ? 'fail' : 'hype'
        };
        setMessages(prev => [msg, ...prev].slice(0, 3));
      };
      fetchCommentary();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastEvent]);

  // Render Menu
  if (gameState === GameState.MENU) {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center z-50 bg-black/80 backdrop-blur-sm">
        <div className="text-center space-y-6 p-8 border-2 border-cyan-500/50 rounded-lg bg-black/90 shadow-[0_0_50px_rgba(6,182,212,0.3)] max-w-md w-full">
            <h1 className="font-display text-6xl font-black italic text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500 drop-shadow-[0_0_10px_rgba(34,211,238,0.8)]">
            BOOST BLITZ
            </h1>
            
            <div className="space-y-1">
                <h2 className="text-xl text-purple-300 font-bold tracking-widest uppercase">{titleData.missionName}</h2>
                <p className="text-sm text-gray-400 font-mono">"{titleData.tagLine}"</p>
            </div>

            <div className="py-6 space-y-4 text-left px-4 bg-gray-900/50 rounded border border-gray-800">
                <p className="text-cyan-400 text-sm font-bold uppercase tracking-wide mb-2">Instructions:</p>
                <ul className="text-gray-300 text-sm space-y-2 list-disc list-inside">
                    <li>Use <span className="text-white font-bold bg-gray-700 px-1 rounded">Mouse</span> to steer.</li>
                    <li>Dodge <span className="text-red-500 font-bold">Red Walls</span>.</li>
                    <li>Collect <span className="text-blue-400 font-bold">Blue Orbs</span> for points.</li>
                    <li>Collect <span className="text-yellow-400 font-bold">Yellow Bolts</span> for BOOST.</li>
                    <li><span className="text-yellow-400 font-bold">FULL BAR = AUTO BLITZ</span> (Invincible + Speed).</li>
                </ul>
            </div>

            <button 
                onClick={onStart}
                className="group relative w-full py-4 px-8 bg-cyan-600 hover:bg-cyan-500 transition-all duration-200 clip-path-polygon"
                style={{ clipPath: 'polygon(10% 0, 100% 0, 90% 100%, 0% 100%)' }}
            >
                <div className="absolute inset-0 bg-cyan-400 opacity-20 group-hover:opacity-40 transition-opacity"></div>
                <span className="font-display text-xl font-bold tracking-widest text-white group-hover:scale-105 inline-block transition-transform">
                    INITIATE RUN
                </span>
            </button>
        </div>
      </div>
    );
  }

  // Render Game Over
  if (gameState === GameState.GAME_OVER) {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center z-50 bg-red-900/30 backdrop-blur-md">
        <div className="text-center space-y-6 p-10 border-4 border-red-600 bg-black/90 shadow-[0_0_80px_rgba(220,38,38,0.5)] rounded-xl max-w-lg w-full transform rotate-1">
          <h2 className="font-display text-6xl text-red-500 font-black animate-pulse">SYSTEM FAILURE</h2>
          
          <div className="grid grid-cols-2 gap-4 py-6">
             <div className="bg-gray-900 p-4 rounded border border-gray-700">
                <div className="text-gray-500 text-xs uppercase">Final Score</div>
                <div className="text-3xl font-mono text-white">{Math.floor(stats.score)}</div>
             </div>
             <div className="bg-gray-900 p-4 rounded border border-gray-700">
                <div className="text-gray-500 text-xs uppercase">High Score</div>
                <div className="text-3xl font-mono text-yellow-500">{Math.floor(stats.highScore)}</div>
             </div>
          </div>

          <div className="bg-black border border-red-900 p-4 rounded text-left relative overflow-hidden">
             <div className="absolute top-0 left-0 w-1 h-full bg-red-600 animate-pulse"></div>
             <p className="text-red-400 font-mono text-sm mb-1">System Op:</p>
             <p className="text-white italic">"{messages[0]?.text || "Critical damage sustained. Pilot error detected."}"</p>
          </div>

          <button 
            onClick={onRestart}
            className="w-full py-4 bg-white text-black font-display font-black text-xl hover:bg-gray-200 hover:scale-105 transition-all uppercase tracking-widest"
          >
            Reboot System
          </button>
        </div>
      </div>
    );
  }

  // Render Playing HUD
  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-6 z-40">
        {/* Top Bar */}
        <div className="flex justify-between items-start">
            <div className="flex flex-col">
                <h1 className="font-display text-2xl text-cyan-400 font-bold drop-shadow-[0_0_5px_rgba(34,211,238,0.8)]">BOOST BLITZ</h1>
                <div className="text-gray-400 text-sm font-mono">D: {Math.floor(stats.distance)}m</div>
            </div>
            
            <div className="flex flex-col items-end">
                <div className="text-4xl font-mono font-bold text-white tabular-nums tracking-tighter">
                    {Math.floor(stats.score).toString().padStart(6, '0')}
                </div>
                <div className="text-xs text-cyan-600 font-bold uppercase tracking-widest">Score</div>
            </div>
        </div>

        {/* Center Messages */}
        <div className="absolute top-24 left-1/2 transform -translate-x-1/2 w-full max-w-lg flex flex-col items-center space-y-2">
           {messages.map((msg, i) => (
               <div 
                key={msg.id} 
                className={`
                    px-4 py-2 rounded bg-black/60 backdrop-blur border-l-4 
                    ${msg.type === 'fail' ? 'border-red-500 text-red-100' : 'border-cyan-500 text-cyan-100'}
                    transition-all duration-500 ease-out text-sm font-mono
                `}
                style={{ opacity: 1 - (i * 0.3), transform: `scale(${1 - (i * 0.05)}) translateY(${i * 5}px)` }}
               >
                   <span className="font-bold opacity-50 mr-2">OP &gt;</span> {msg.text}
               </div>
           ))}
        </div>

        {/* Bottom Boost Bar */}
        <div className="w-full max-w-xl mx-auto mb-8 relative">
            <div className="flex justify-between text-xs font-bold uppercase tracking-widest mb-1">
                <span className={boostMeter >= 100 ? "text-yellow-300 animate-pulse" : "text-gray-400"}>
                    {boostMeter >= 100 ? "BLITZ READY" : "CHARGING..."}
                </span>
                <span className="text-yellow-500">{Math.floor(boostMeter)}%</span>
            </div>
            <div className="h-6 bg-gray-800 skew-x-[-12deg] border border-gray-600 overflow-hidden relative shadow-[0_0_20px_rgba(0,0,0,0.5)]">
                {/* Background Grid in bar */}
                <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'linear-gradient(90deg, transparent 50%, rgba(0,0,0,0.5) 50%)', backgroundSize: '10px 100%' }}></div>
                
                {/* Fill */}
                <div 
                    className={`h-full transition-all duration-100 ease-linear relative ${boostMeter >= 100 ? 'bg-gradient-to-r from-yellow-400 via-red-500 to-yellow-400 animate-pulse' : 'bg-gradient-to-r from-cyan-600 to-cyan-400'}`}
                    style={{ width: `${boostMeter}%` }}
                >
                    {boostMeter >= 100 && (
                         <div className="absolute inset-0 bg-white opacity-50 animate-ping"></div>
                    )}
                </div>
            </div>
        </div>
    </div>
  );
};
