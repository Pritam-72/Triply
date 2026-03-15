const axios = require('axios');

/**
 * Routing Services
 * Choose between Mapbox, OpenRouteService, or OSRM
 */

// Option 1: Mapbox Directions API (requires token)
async function getRouteMapbox(originLat, originLng, destLat, destLng) {
  const url = `https://api.mapbox.com/directions/v5/mapbox/driving/${originLng},${originLat};${destLng},${destLat}`;

  const response = await axios.get(url, {
    params: {
      access_token: process.env.MAPBOX_TOKEN,
      geometries: 'geojson',
      overview: 'full',
      steps: false
    }
  });

  const route = response.data.routes[0];
  if (!route) return null;

  return {
    geometry: route.geometry,          // GeoJSON LineString for map
    distance: route.distance,          // meters
    duration: route.duration           // seconds
  };
}

// Option 2: OpenRouteService (free API, requires registration at openrouteservice.org)
async function getRouteOpenRouteService(originLat, originLng, destLat, destLng) {
  const url = 'https://api.openrouteservice.org/v2/directions/driving-car';

  const response = await axios.post(url, {
    coordinates: [[originLng, originLat], [destLng, destLat]]
  }, {
    headers: {
      'Authorization': process.env.OPENROUTE_API_KEY || '',
      'Content-Type': 'application/json'
    }
  });

  const route = response.data.routes[0];
  if (!route) return null;

  return {
    geometry: route.geometry,
    distance: route.summary.distance,
    duration: route.summary.duration
  };
}

// Option 3: OSRM (Open Source Routing Machine - completely free, public instance)
async function getRouteOSRM(originLat, originLng, destLat, destLng) {
  const url = `https://router.project-osrm.org/route/v1/driving/${originLng},${originLat};${destLng},${destLat}`;

  const response = await axios.get(url, {
    params: {
      overview: 'full',
      geometries: 'geojson'
    }
  });

  const route = response.data.routes[0];
  if (!route) return null;

  return {
    geometry: route.geometry,
    distance: route.distance,
    duration: route.duration
  };
}

// Main export - automatically selects available routing service
async function getRoute(originLat, originLng, destLat, destLng) {
  try {
    // Try OSRM first (free, no API key needed)
    return await getRouteOSRM(originLat, originLng, destLat, destLng);
  } catch (osrmError) {
    console.log('OSRM failed, trying fallback:', osrmError.message);
    
    try {
      // Fallback to Mapbox if token is available
      if (process.env.MAPBOX_TOKEN) {
        return await getRouteMapbox(originLat, originLng, destLat, destLng);
      }
    } catch (mapboxError) {
      console.log('Mapbox failed:', mapboxError.message);
    }

    try {
      // Fallback to OpenRouteService if API key is available
      if (process.env.OPENROUTE_API_KEY) {
        return await getRouteOpenRouteService(originLat, originLng, destLat, destLng);
      }
    } catch (orsError) {
      console.log('OpenRouteService failed:', orsError.message);
    }

    throw new Error('All routing services failed');
  }
}

module.exports = { 
  getRoute,
  getRouteMapbox,
  getRouteOpenRouteService,
  getRouteOSRM
};
