import React from 'react';
import { GameCanvas } from './components/GameCanvas';

const App: React.FC = () => {
  return (
    <div className="w-screen h-screen bg-neutral-950 flex items-center justify-center overflow-hidden">
      {/* Background Elements for aesthetic depth */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-900 via-[#000] to-black opacity-80 z-0"></div>
      
      <div className="z-10 w-full h-full flex items-center justify-center">
        <GameCanvas />
      </div>
    </div>
  );
};

export default App;