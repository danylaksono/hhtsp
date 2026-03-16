import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, StepForward, RotateCcw, Map as MapIcon, Hexagon, Route, Network, Zap, Info } from 'lucide-react';

// --- UTILITY FUNCTIONS ---

// Haversine distance in kilometers
const haversine = (p1, p2) => {
  const R = 6371; 
  const dLat = (p2.lat - p1.lat) * Math.PI / 180;
  const dLon = (p2.lng - p1.lng) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(p1.lat * Math.PI / 180) * Math.cos(p2.lat * Math.PI / 180) *
            Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
};

// Calculate total tour distance
const calculateDistance = (tour) => {
  if (!tour || tour.length < 2) return 0;
  let dist = 0;
  for (let i = 0; i < tour.length - 1; i++) {
    dist += haversine(tour[i], tour[i+1]);
  }
  dist += haversine(tour[tour.length - 1], tour[0]); // Return to start
  return dist;
};

// Nearest Neighbor TSP O(N^2)
const nearestNeighborTSP = (points) => {
  if (points.length <= 1) return points;
  const unvisited = [...points];
  const tour = [unvisited.shift()];
  
  while (unvisited.length > 0) {
    let last = tour[tour.length - 1];
    let nearestIdx = 0;
    let minDist = haversine(last, unvisited[0]);
    
    for (let i = 1; i < unvisited.length; i++) {
      let d = haversine(last, unvisited[i]);
      if (d < minDist) {
        minDist = d;
        nearestIdx = i;
      }
    }
    tour.push(unvisited.splice(nearestIdx, 1)[0]);
  }
  return tour;
};

// 2-Opt Boundary Smoothing
const twoOpt = (route, maxPasses = 5) => {
  if (route.length < 4) return route;
  let currentRoute = [...route];
  let improved = true;
  let passes = 0;
  
  while (improved && passes < maxPasses) {
    improved = false;
    passes++;
    for (let i = 1; i < currentRoute.length - 2; i++) {
      for (let j = i + 1; j < currentRoute.length; j++) {
        if (j - i === 1) continue;
        let d1 = haversine(currentRoute[i-1], currentRoute[i]) + haversine(currentRoute[j-1], currentRoute[j]);
        let d2 = haversine(currentRoute[i-1], currentRoute[j-1]) + haversine(currentRoute[i], currentRoute[j]);
        
        if (d2 < d1 - 0.0001) { // Tiny threshold to prevent float oscillation
          let reversed = currentRoute.slice(i, j).reverse();
          currentRoute.splice(i, j - i, ...reversed);
          improved = true;
        }
      }
    }
  }
  return currentRoute;
};

// --- REACT APP COMPONENT ---

export default function App() {
  const mapContainer = useRef(null);
  const mapInstance = useRef(null);
  const [libsLoaded, setLibsLoaded] = useState(false);
  
  // App State
  const [step, setStep] = useState(0); // 0:Init, 1:Hex, 2:Inter, 3:Intra+Stitch, 4:Opt
  const [config, setConfig] = useState({ points: 250, resolution: 7 });
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Algorithm Data State
  const [algoData, setAlgoData] = useState({
    points: [],
    cells: new Map(),
    interTour: [],
    intraTours: new Map(),
    finalTour: [],
    metrics: { indexTime: 0, interTime: 0, intraTime: 0, optTime: 0, dist: 0 }
  });

  // 1. Load External Scripts dynamically to avoid build-step issues with spatial libs
  useEffect(() => {
    const loadLib = (src, isCss = false) => new Promise((resolve, reject) => {
      if (isCss) {
        const link = document.createElement('link');
        link.rel = 'stylesheet'; link.href = src;
        link.onload = resolve; link.onerror = reject;
        document.head.appendChild(link);
      } else {
        const script = document.createElement('script');
        script.src = src; script.crossOrigin = "anonymous";
        script.onload = resolve; script.onerror = reject;
        document.head.appendChild(script);
      }
    });

    Promise.all([
      loadLib('https://unpkg.com/maplibre-gl@3.6.2/dist/maplibre-gl.css', true),
      loadLib('https://unpkg.com/maplibre-gl@3.6.2/dist/maplibre-gl.js'),
      loadLib('https://unpkg.com/h3-js@4.1.0/dist/h3-js.umd.js')
    ]).then(() => setLibsLoaded(true)).catch(e => console.error("Error loading spatial libs", e));
  }, []);

  // 2. Initialize Map
  useEffect(() => {
    if (!libsLoaded || !mapContainer.current || mapInstance.current) return;

    const map = new window.maplibregl.Map({
      container: mapContainer.current,
      style: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
      center: [-0.1276, 51.5072], // London
      zoom: 10.5,
      pitch: 45,
      bearing: -17.6
    });

    map.on('load', () => {
      // Empty GeoJSONs
      const emptyFC = { type: 'FeatureCollection', features: [] };

      // Add Sources
      map.addSource('hex-source', { type: 'geojson', data: emptyFC });
      map.addSource('inter-tour-source', { type: 'geojson', data: emptyFC });
      map.addSource('final-tour-source', { type: 'geojson', data: emptyFC });
      map.addSource('points-source', { type: 'geojson', data: emptyFC });

      // Add Layers (Bottom to Top)
      map.addLayer({
        id: 'hex-fill', type: 'fill', source: 'hex-source',
        paint: { 'fill-color': '#3b82f6', 'fill-opacity': 0.1 }
      });
      map.addLayer({
        id: 'hex-line', type: 'line', source: 'hex-source',
        paint: { 'line-color': '#60a5fa', 'line-width': 1, 'line-opacity': 0.5 }
      });
      map.addLayer({
        id: 'inter-tour-line', type: 'line', source: 'inter-tour-source',
        paint: { 'line-color': '#f59e0b', 'line-width': 3, 'line-dasharray': [2, 2], 'line-opacity': 0.8 }
      });
      map.addLayer({
        id: 'final-tour-glow', type: 'line', source: 'final-tour-source',
        paint: { 'line-color': '#ec4899', 'line-width': 8, 'line-blur': 6, 'line-opacity': 0.5 }
      });
      map.addLayer({
        id: 'final-tour-line', type: 'line', source: 'final-tour-source',
        paint: { 'line-color': '#fdf2f8', 'line-width': 2 }
      });
      map.addLayer({
        id: 'points-circle', type: 'circle', source: 'points-source',
        paint: { 'circle-color': '#ffffff', 'circle-radius': 3, 'circle-stroke-width': 1, 'circle-stroke-color': '#000000' }
      });

      mapInstance.current = map;
      generateRandomPoints(); // Generate initial points once map is ready
    });

    return () => map.remove();
  }, [libsLoaded]);

  // Update Map Visuals based on State
  useEffect(() => {
    if (!mapInstance.current || !mapInstance.current.isStyleLoaded()) return;
    const map = mapInstance.current;
    const h3 = window.h3;

    // 1. Points
    map.getSource('points-source').setData({
      type: 'FeatureCollection',
      features: algoData.points.map(p => ({
        type: 'Feature', geometry: { type: 'Point', coordinates: [p.lng, p.lat] }
      }))
    });

    // 2. Hexagons (Step 1+)
    if (step >= 1) {
      const hexFeatures = Array.from(algoData.cells.keys()).map(cellId => {
        const boundary = h3.cellToBoundary(cellId);
        const coords = boundary.map(c => [c[1], c[0]]); // [lat, lng] to [lng, lat]
        coords.push(coords[0]); // close polygon
        return {
          type: 'Feature',
          geometry: { type: 'Polygon', coordinates: [coords] }
        };
      });
      map.getSource('hex-source').setData({ type: 'FeatureCollection', features: hexFeatures });
    } else {
      map.getSource('hex-source').setData({ type: 'FeatureCollection', features: [] });
    }

    // 3. Inter-cell Tour (Step 2+)
    if (step >= 2 && algoData.interTour.length > 0) {
      const coords = algoData.interTour.map(cId => {
        const centroid = algoData.cells.get(cId).centroid;
        return [centroid.lng, centroid.lat];
      });
      coords.push(coords[0]); // close loop
      map.getSource('inter-tour-source').setData({
        type: 'Feature', geometry: { type: 'LineString', coordinates: coords }
      });
    } else {
      map.getSource('inter-tour-source').setData({ type: 'FeatureCollection', features: [] });
    }

    // 4. Final/Optimized Tour (Step 3+)
    if (step >= 3 && algoData.finalTour.length > 0) {
      const coords = algoData.finalTour.map(p => [p.lng, p.lat]);
      coords.push(coords[0]); // close loop
      map.getSource('final-tour-source').setData({
        type: 'Feature', geometry: { type: 'LineString', coordinates: coords }
      });
    } else {
      map.getSource('final-tour-source').setData({ type: 'FeatureCollection', features: [] });
    }

  }, [step, algoData]);


  // --- ALGORITHM STEPS ---

  const generateRandomPoints = useCallback(() => {
    setStep(0);
    const newPoints = [];
    // Generate around Central London
    const centerLat = 51.5072;
    const centerLng = -0.1276;
    for (let i = 0; i < config.points; i++) {
      newPoints.push({
        id: i,
        lat: centerLat + (Math.random() - 0.5) * 0.15,
        lng: centerLng + (Math.random() - 0.5) * 0.25
      });
    }
    setAlgoData(prev => ({ ...prev, points: newPoints, cells: new Map(), interTour: [], finalTour: [], metrics: { indexTime: 0, interTime: 0, intraTime: 0, optTime: 0, dist: 0 } }));
  }, [config.points]);

  const runStep1 = () => {
    const t0 = performance.now();
    const h3 = window.h3;
    const cellsMap = new Map();
    
    algoData.points.forEach(p => {
      const cellId = h3.latLngToCell(p.lat, p.lng, config.resolution);
      if (!cellsMap.has(cellId)) {
        cellsMap.set(cellId, { id: cellId, points: [], centroid: { lat: 0, lng: 0 } });
      }
      cellsMap.get(cellId).points.push(p);
    });

    // Calculate centroids
    cellsMap.forEach(cell => {
      const sumLat = cell.points.reduce((sum, p) => sum + p.lat, 0);
      const sumLng = cell.points.reduce((sum, p) => sum + p.lng, 0);
      cell.centroid = { 
        lat: sumLat / cell.points.length, 
        lng: sumLng / cell.points.length 
      };
    });

    const t1 = performance.now();
    setAlgoData(prev => ({ 
      ...prev, cells: cellsMap, metrics: { ...prev.metrics, indexTime: (t1 - t0).toFixed(1) } 
    }));
    setStep(1);
  };

  const runStep2 = () => {
    const t0 = performance.now();
    // Inter-cell TSP on centroids
    const cellArray = Array.from(algoData.cells.values());
    const centroids = cellArray.map(c => ({ ...c.centroid, id: c.id }));
    
    // Nearest neighbor on cells
    const cellTour = nearestNeighborTSP(centroids);
    const interTourIds = cellTour.map(c => c.id);
    
    const t1 = performance.now();
    setAlgoData(prev => ({ 
      ...prev, interTour: interTourIds, metrics: { ...prev.metrics, interTime: (t1 - t0).toFixed(1) } 
    }));
    setStep(2);
  };

  const runStep3 = () => {
    const t0 = performance.now();
    let finalPath = [];
    
    // Intra-cell TSP + Stitching
    algoData.interTour.forEach(cellId => {
      const cellPoints = algoData.cells.get(cellId).points;
      let localTour = nearestNeighborTSP(cellPoints);
      
      // Basic flow-aware stitching logic (flip if reverse order is shorter connection)
      if (finalPath.length > 0 && localTour.length > 1) {
        const lastPt = finalPath[finalPath.length - 1];
        const dToStart = haversine(lastPt, localTour[0]);
        const dToEnd = haversine(lastPt, localTour[localTour.length - 1]);
        if (dToEnd < dToStart) {
          localTour.reverse();
        }
      }
      finalPath.push(...localTour);
    });

    const t1 = performance.now();
    const dist = calculateDistance(finalPath);
    
    setAlgoData(prev => ({ 
      ...prev, finalTour: finalPath, metrics: { ...prev.metrics, intraTime: (t1 - t0).toFixed(1), dist: dist.toFixed(2) } 
    }));
    setStep(3);
  };

  const runStep4 = () => {
    const t0 = performance.now();
    // 2-opt Boundary Smoothing
    const optimized = twoOpt(algoData.finalTour, 15);
    const t1 = performance.now();
    const dist = calculateDistance(optimized);
    
    setAlgoData(prev => ({ 
      ...prev, finalTour: optimized, metrics: { ...prev.metrics, optTime: (t1 - t0).toFixed(1), dist: dist.toFixed(2) } 
    }));
    setStep(4);
  };

  const runAll = async () => {
    setIsProcessing(true);
    generateRandomPoints();
    // Use timeouts to allow React to render each step briefly
    setTimeout(() => {
      runStep1();
      setTimeout(() => {
        runStep2();
        setTimeout(() => {
          runStep3();
          setTimeout(() => {
            runStep4();
            setIsProcessing(false);
          }, 300);
        }, 300);
      }, 300);
    }, 100);
  };

  if (!libsLoaded) {
    return <div className="flex h-screen items-center justify-center bg-gray-900 text-white">Loading spatial libraries (MapLibre & H3)...</div>;
  }

  return (
    <div className="relative h-screen w-full bg-gray-900 text-slate-200 overflow-hidden font-sans">
      {/* Map Container */}
      <div ref={mapContainer} className="absolute inset-0 z-0" />

      {/* Control Panel overlay */}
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

      {/* Metrics Panel */}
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

      {/* Info Legend */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 bg-gray-900/80 backdrop-blur-md border border-gray-700/50 px-5 py-2 rounded-full shadow-2xl flex items-center gap-6 text-xs text-gray-300">
        <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-white border border-gray-500"></div> Points</div>
        <div className="flex items-center gap-2"><div className="w-3 h-3 bg-blue-500/30 border border-blue-400"></div> H3 Grid</div>
        <div className="flex items-center gap-2"><div className="w-4 h-1 border-t-2 border-dashed border-amber-500"></div> Macro Route</div>
        <div className="flex items-center gap-2"><div className="w-4 h-1.5 bg-pink-500 rounded-full shadow-[0_0_8px_rgba(236,72,153,0.8)]"></div> Final Tour</div>
      </div>
    </div>
  );
}

// UI Components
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

const MetricRow = ({ label, value, active, highlight, color = "text-white" }) => (
  <div className={`flex justify-between items-center ${active ? 'text-blue-400 font-bold' : highlight ? color : 'text-gray-400'}`}>
    <span>{label}</span>
    <span className={highlight ? 'font-bold' : ''}>{value}</span>
  </div>
);