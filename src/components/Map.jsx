import React, { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import * as h3 from 'h3-js';

const Map = ({ algoData, step, config }) => {
  const mapContainer = useRef(null);
  const mapInstance = useRef(null);

  useEffect(() => {
    if (!mapContainer.current || mapInstance.current) return;

    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
      center: [-0.1276, 51.5072], // London
      zoom: 10.5,
      pitch: 45,
      bearing: -17.6
    });

    map.on('load', () => {
      const emptyFC = { type: 'FeatureCollection', features: [] };

      map.addSource('hex-source', { type: 'geojson', data: emptyFC });
      map.addSource('inter-tour-source', { type: 'geojson', data: emptyFC });
      map.addSource('final-tour-source', { type: 'geojson', data: emptyFC });
      map.addSource('points-source', { type: 'geojson', data: emptyFC });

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
    });

    return () => map.remove();
  }, []);

  useEffect(() => {
    if (!mapInstance.current || !mapInstance.current.isStyleLoaded()) return;
    const map = mapInstance.current;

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
        const cell = algoData.cells.get(cId);
        if (!cell) return null;
        const centroid = cell.centroid;
        return [centroid.lng, centroid.lat];
      }).filter(c => c !== null);
      
      if (coords.length > 0) {
        coords.push(coords[0]); // close loop
        map.getSource('inter-tour-source').setData({
          type: 'Feature', geometry: { type: 'LineString', coordinates: coords }
        });
      }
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

  return <div ref={mapContainer} className="absolute inset-0 z-0" />;
};

export default Map;
