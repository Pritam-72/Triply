import axios from 'axios';

const API = axios.create({ baseURL: import.meta.env.VITE_API_URL });

API.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Fetch route from backend (avoids exposing token client-side)
export async function fetchRoute(origin, destination) {
  const res = await API.get('/api/trips/route/calculate', {
    params: {
      originLat: origin.lat,
      originLng: origin.lng,
      destLat: destination.lat,
      destLng: destination.lng
    }
  });
  // Return route data with geometry, distance, and duration
  return {
    type: 'Feature',
    geometry: res.data.geometry,
    distance: res.data.distance,
    duration: res.data.duration
  };
}

export default API;
