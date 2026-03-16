import React, { useState, useEffect } from 'react';
import { useHHTSP } from './hooks/useHHTSP';
import Map from './components/Map';
import ControlPanel from './components/ControlPanel';
import MetricsPanel from './components/MetricsPanel';
import Legend from './components/Legend';

function App() {
  const [config, setConfig] = useState({ points: 250, resolution: 7 });
  const {
    step,
    setStep,
    isProcessing,
    setIsProcessing,
    algoData,
    generateRandomPoints,
    runStep1,
    runStep2,
    runStep3,
    runStep4,
    runAll
  } = useHHTSP(config);

  // Initialize points on mount
  useEffect(() => {
    generateRandomPoints();
  }, []);

  return (
    <div className="relative h-screen w-full bg-gray-900 text-slate-200 overflow-hidden font-sans">
      <Map algoData={algoData} step={step} config={config} />
      
      <ControlPanel 
        config={config} 
        setConfig={setConfig}
        step={step}
        runStep1={runStep1}
        runStep2={runStep2}
        runStep3={runStep3}
        runStep4={runStep4}
        runAll={runAll}
        generateRandomPoints={generateRandomPoints}
        isProcessing={isProcessing}
      />

      <MetricsPanel algoData={algoData} step={step} config={config} />
      
      <Legend />
    </div>
  );
}

export default App;
