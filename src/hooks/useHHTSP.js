import { useState, useCallback, useEffect } from 'react';
import * as h3 from 'h3-js';
import { nearestNeighborTSP, twoOpt } from '../utils/tsp';
import { haversine, calculateDistance } from '../utils/geo';

export const useHHTSP = (config) => {
  const [step, setStep] = useState(0); // 0:Init, 1:Hex, 2:Inter, 3:Intra+Stitch, 4:Opt
  const [isProcessing, setIsProcessing] = useState(false);
  const [algoData, setAlgoData] = useState({
    points: [],
    cells: new Map(),
    interTour: [],
    intraTours: new Map(),
    finalTour: [],
    metrics: { indexTime: 0, interTime: 0, intraTime: 0, optTime: 0, dist: 0 }
  });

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
    setAlgoData({
      points: newPoints,
      cells: new Map(),
      interTour: [],
      intraTours: new Map(),
      finalTour: [],
      metrics: { indexTime: 0, interTime: 0, intraTime: 0, optTime: 0, dist: 0 }
    });
  }, [config.points]);

  const runStep1 = useCallback(() => {
    const t0 = performance.now();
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
  }, [algoData.points, config.resolution]);

  const runStep2 = useCallback(() => {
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
  }, [algoData.cells]);

  const runStep3 = useCallback(() => {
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
  }, [algoData.interTour, algoData.cells]);

  const runStep4 = useCallback(() => {
    const t0 = performance.now();
    // 2-opt Boundary Smoothing
    const optimized = twoOpt(algoData.finalTour, 15);
    const t1 = performance.now();
    const dist = calculateDistance(optimized);
    
    setAlgoData(prev => ({ 
      ...prev, finalTour: optimized, metrics: { ...prev.metrics, optTime: (t1 - t0).toFixed(1), dist: dist.toFixed(2) } 
    }));
    setStep(4);
  }, [algoData.finalTour]);

  const [autoMode, setAutoMode] = useState(false);

  const runAll = useCallback(() => {
    setIsProcessing(true);
    setAutoMode(true);
    generateRandomPoints();
  }, [generateRandomPoints]);

  // Handle auto-stepping
  useEffect(() => {
    if (!autoMode) return;

    const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));
    
    const sequence = async () => {
      if (step === 0 && algoData.points.length > 0) {
        await sleep(400);
        runStep1();
      } else if (step === 1) {
        await sleep(400);
        runStep2();
      } else if (step === 2) {
        await sleep(400);
        runStep3();
      } else if (step === 3) {
        await sleep(400);
        runStep4();
      } else if (step === 4) {
        setAutoMode(false);
        setIsProcessing(false);
      }
    };

    sequence();
  }, [autoMode, step, algoData.points.length, runStep1, runStep2, runStep3, runStep4]);

  return {
    step,
    setStep,
    isProcessing,
    setIsProcessing,
    algoData,
    setAlgoData,
    generateRandomPoints,
    runStep1,
    runStep2,
    runStep3,
    runStep4,
    runAll
  };
};
