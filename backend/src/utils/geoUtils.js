// Haversine formula — distance between two GPS coords in meters
function haversineDistance(lat1, lng1, lat2, lng2) {
  const R = 6371000; // Earth radius in meters
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Calculate speed from two location snapshots
function calculateSpeed(prevLoc, currLoc) {
  const dist = haversineDistance(prevLoc.lat, prevLoc.lng, currLoc.lat, currLoc.lng);
  const timeDiff = (currLoc.timestamp - prevLoc.timestamp) / 1000; // seconds
  if (timeDiff === 0) return 0;
  return (dist / timeDiff) * 3.6; // convert m/s to km/h
}

// Format ETA in seconds to human-readable string
function formatETA(seconds) {
  if (seconds < 60) return `${Math.round(seconds)}s`;
  if (seconds < 3600) return `${Math.round(seconds / 60)} min`;
  return `${(seconds / 3600).toFixed(1)} hr`;
}

module.exports = { haversineDistance, calculateSpeed, formatETA };
