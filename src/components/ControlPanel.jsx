import React from 'react';
import { Play, RotateCcw, Map as MapIcon, Hexagon, Route, Network, Zap } from 'lucide-react';

const StepButton = ({ icon, title, desc, active, completed, onClick, disabled }) => {
  let bgClass = "bg-gray-800 border-gray-700 hover:bg-gray-750 text-gray-400";
  if (active) bgClass = "bg-blue-900/40 border-blue-500/50 text-blue-300 ring-1 ring-blue-500/50";
  if (completed) bgClass = "bg-emerald-900/20 border-emerald-800/50 text-emerald-400";
  
  return (
    <button 
      onClick={onClick} disabled={disabled}
      className={`p-3 rounded-xl border flex items-start gap-3 text-left transition-all ${bgClass} ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
    >
      <div className={`mt-0.5 ${active ? 'text-blue-400' : completed ? 'text-emerald-500' : 'text-gray-500'}`}>
        {icon}
      </div>
      <div>
        <div className={`text-sm font-medium ${active ? 'text-white' : completed ? 'text-emerald-100' : 'text-gray-300'}`}>{title}</div>
        <div className="text-[11px] opacity-70 mt-0.5">{desc}</div>
      </div>
    </button>
  );
}

const ControlPanel = ({ 
  config, setConfig, 
  step, runStep1, runStep2, runStep3, runStep4, runAll, 
  generateRandomPoints, isProcessing 
}) => {
  return (
    <div className="absolute top-4 left-4 z-10 w-96 flex flex-col gap-4">
      {/* Header */}
      <div className="bg-gray-900/80 backdrop-blur-md border border-gray-700/50 p-5 rounded-2xl shadow-2xl">
        <h1 className="text-xl font-bold bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent flex items-center gap-2">
          <Hexagon size={24} className="text-blue-400" />
          HHTSP Algorithm Demo
        </h1>
        <p className="text-sm text-gray-400 mt-2">
          Hexagonal Hierarchical Spatial Decomposition for O(n log n) practical TSP solving.
        </p>
        
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-gray-400 mb-1 block">Points (N)</label>
            <input 
              type="range" min="50" max="1000" step="50" 
              value={config.points} 
              onChange={e => setConfig({...config, points: parseInt(e.target.value)})}
              className="w-full accent-blue-500"
              disabled={isProcessing}
            />
            <div className="text-right text-xs text-blue-300 font-mono">{config.points}</div>
          </div>
          <div>
            <label className="text-xs text-gray-400 mb-1 block">H3 Res (r)</label>
            <input 
              type="range" min="6" max="9" step="1" 
              value={config.resolution} 
              onChange={e => setConfig({...config, resolution: parseInt(e.target.value)})}
              className="w-full accent-blue-500"
              disabled={isProcessing}
            />
            <div className="text-right text-xs text-blue-300 font-mono">Level {config.resolution}</div>
          </div>
        </div>
        
        <button 
          onClick={generateRandomPoints}
          disabled={isProcessing}
          className="mt-4 w-full py-2 bg-gray-800 hover:bg-gray-700 border border-gray-600 rounded-lg flex items-center justify-center gap-2 transition-colors text-sm"
        >
          <RotateCcw size={16} /> Regenerate Points
        </button>
      </div>

      {/* Algorithm Steps */}
      <div className="bg-gray-900/80 backdrop-blur-md border border-gray-700/50 p-3 rounded-2xl shadow-2xl flex flex-col gap-2">
        <StepButton 
          active={step === 1} completed={step > 1} 
          icon={<MapIcon size={16} />} title="1. Spatial Indexing" 
          desc="O(N): Map points to H3 cells" 
          onClick={runStep1} disabled={step !== 0 || isProcessing} 
        />
        <StepButton 
          active={step === 2} completed={step > 2} 
          icon={<Network size={16} />} title="2. Inter-cell Routing" 
          desc="O(K²): Connect populated hexes" 
          onClick={runStep2} disabled={step !== 1 || isProcessing} 
        />
        <StepButton 
          active={step === 3} completed={step > 3} 
          icon={<Route size={16} />} title="3. Intra-cell & Stitch" 
          desc="K·O(M²): Solve locally & merge" 
          onClick={runStep3} disabled={step !== 2 || isProcessing} 
        />
        <StepButton 
          active={step === 4} completed={step > 4} 
          icon={<Zap size={16} />} title="4. Boundary Smoothing" 
          desc="O(N log N): Local 2-opt refinement" 
          onClick={runStep4} disabled={step !== 3 || isProcessing} 
        />
        
        <div className="h-px bg-gray-700 my-1"></div>
        
        <button 
          onClick={runAll} disabled={isProcessing}
          className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg flex items-center justify-center gap-2 font-medium transition-colors shadow-lg shadow-blue-900/50"
        >
          <Play size={18} fill="currentColor" /> Play Full Pipeline
        </button>
      </div>
    </div>
  );
};

export default ControlPanel;
