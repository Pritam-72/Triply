// Make Redis completely optional for development
// If Redis URL is not set or connection fails, use in-memory cache
const LOCATION_TTL = 30; // seconds

// In-memory fallback cache
const memoryCache = new Map();

console.log('Location caching: Using in-memory storage (Redis disabled for development)');

// Save user location in a trip room
async function saveLocation(tripId, userId, data) {
  const key = `location:${tripId}:${userId}`;
  memoryCache.set(key, { data, timestamp: Date.now() });
  
  // Clean up old entries after TTL
  setTimeout(() => memoryCache.delete(key), LOCATION_TTL * 1000);
}

// Get a single user's location
async function getLocation(tripId, userId) {
  const key = `location:${tripId}:${userId}`;
  const cached = memoryCache.get(key);
  if (cached && (Date.now() - cached.timestamp) < LOCATION_TTL * 1000) {
    return cached.data;
  }
  return null;
}

// Get all members' locations in a trip room
async function getAllLocations(tripId) {
  const pattern = `location:${tripId}:`;
  const results = [];
  const now = Date.now();
  
  for (const [key, value] of memoryCache.entries()) {
    if (key.startsWith(pattern) && (now - value.timestamp) < LOCATION_TTL * 1000) {
      results.push(value.data);
    }
  }
  return results;
}

module.exports = { saveLocation, getLocation, getAllLocations };
