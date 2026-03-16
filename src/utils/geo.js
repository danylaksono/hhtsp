// Haversine distance in kilometers
export const haversine = (p1, p2) => {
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
export const calculateDistance = (tour) => {
  if (!tour || tour.length < 2) return 0;
  let dist = 0;
  for (let i = 0; i < tour.length - 1; i++) {
    dist += haversine(tour[i], tour[i+1]);
  }
  dist += haversine(tour[tour.length - 1], tour[0]); // Return to start
  return dist;
};
