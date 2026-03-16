import { haversine } from './geo';

// Nearest Neighbor TSP O(N^2)
export const nearestNeighborTSP = (points) => {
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
export const twoOpt = (route, maxPasses = 5) => {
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
