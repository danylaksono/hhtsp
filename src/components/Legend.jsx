import React from 'react';

const Legend = () => {
  return (
    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 bg-gray-900/80 backdrop-blur-md border border-gray-700/50 px-5 py-2 rounded-full shadow-2xl flex items-center gap-6 text-xs text-gray-300">
      <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-white border border-gray-500"></div> Points</div>
      <div className="flex items-center gap-2"><div className="w-3 h-3 bg-blue-500/30 border border-blue-400"></div> H3 Grid</div>
      <div className="flex items-center gap-2"><div className="w-4 h-1 border-t-2 border-dashed border-amber-500"></div> Macro Route</div>
      <div className="flex items-center gap-2"><div className="w-4 h-1.5 bg-pink-500 rounded-full shadow-[0_0_8px_rgba(236,72,153,0.8)]"></div> Final Tour</div>
    </div>
  );
};

export default Legend;
