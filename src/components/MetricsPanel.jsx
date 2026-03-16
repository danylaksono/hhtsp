import React from 'react';

const MetricRow = ({ label, value, active, highlight, color = "text-white" }) => (
  <div className={`flex justify-between items-center ${active ? 'text-blue-400 font-bold' : highlight ? color : 'text-gray-400'}`}>
    <span>{label}</span>
    <span className={highlight ? 'font-bold' : ''}>{value}</span>
  </div>
);

const MetricsPanel = ({ algoData, step, config }) => {
  return (
    <div className="absolute top-4 right-4 z-10 w-64 bg-gray-900/80 backdrop-blur-md border border-gray-700/50 p-4 rounded-2xl shadow-2xl">
      <h2 className="text-sm font-semibold text-gray-300 border-b border-gray-700 pb-2 mb-3">Performance Metrics</h2>
      
      <div className="space-y-3 font-mono text-xs">
        <MetricRow label="Occupied Cells (k)" value={algoData.cells.size} />
        <MetricRow label="Avg Points/Cell (m)" value={algoData.cells.size ? (config.points / algoData.cells.size).toFixed(1) : 0} />
        <div className="h-px bg-gray-800"></div>
        <MetricRow label="Indexing Time" value={`${algoData.metrics.indexTime}ms`} active={step === 1} />
        <MetricRow label="Inter-TSP Time" value={`${algoData.metrics.interTime}ms`} active={step === 2} />
        <MetricRow label="Intra+Stitch Time" value={`${algoData.metrics.intraTime}ms`} active={step === 3} />
        <MetricRow label="2-Opt Smoothing" value={`${algoData.metrics.optTime}ms`} active={step === 4} />
        <div className="h-px bg-gray-800"></div>
        <MetricRow 
          label="Total Runtime" 
          value={`${(parseFloat(algoData.metrics.indexTime) + parseFloat(algoData.metrics.interTime) + parseFloat(algoData.metrics.intraTime) + parseFloat(algoData.metrics.optTime)).toFixed(1)}ms`} 
          highlight={true} 
        />
        <MetricRow label="Route Distance" value={`${algoData.metrics.dist} km`} highlight={true} color="text-pink-400" />
      </div>
    </div>
  );
};

export default MetricsPanel;
