import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../hooks/useSocket';
import { useGeolocation } from '../hooks/useGeolocation';
import Map from '../components/Map';
import TripPanel from '../components/TripPanel';
import API from '../api';
import '../components/trip-ui.css';

const DEAD_ZONES = [
  { name: 'Low Coverage Pocket A', lat: 17.414, lng: 78.43, radiusM: 1200 },
  { name: 'Low Coverage Pocket B', lat: 17.333, lng: 78.55, radiusM: 900 },
];

const ROLE_OPTIONS = ['LEADER', 'NAVIGATOR', 'SWEEP'];

const haversine = (lat1, lon1, lat2, lon2) => {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
};

const pointSegmentDistanceMeters = (point, a, b) => {
  const x = point.lng;
  const y = point.lat;
  const x1 = a[0];
  const y1 = a[1];
  const x2 = b[0];
  const y2 = b[1];

  const dx = x2 - x1;
  const dy = y2 - y1;
  if (dx === 0 && dy === 0) return haversine(y, x, y1, x1);

  const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)));
  const projX = x1 + t * dx;
  const projY = y1 + t * dy;
  return haversine(y, x, projY, projX);
};

const minDistanceToRouteMeters = (point, coordinates) => {
  if (!coordinates || coordinates.length < 2) return Number.POSITIVE_INFINITY;
  let minDist = Number.POSITIVE_INFINITY;
  for (let i = 0; i < coordinates.length - 1; i += 1) {
    const dist = pointSegmentDistanceMeters(point, coordinates[i], coordinates[i + 1]);
    if (dist < minDist) minDist = dist;
  }
  return minDist;
};

const formatDuration = (seconds) => {
  if (!seconds) return '--';
  const totalMinutes = Math.round(seconds / 60);
  if (totalMinutes < 60) return `${totalMinutes}m`;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${minutes}m`;
};

const generateGpx = (routeCoordinates) => {
  if (!routeCoordinates || routeCoordinates.length === 0) return '';
  const trkPts = routeCoordinates
    .map((c) => `<trkpt lat="${c[1]}" lon="${c[0]}"></trkpt>`)
    .join('');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Slipstream">\n<trk><name>Slipstream Route</name><trkseg>${trkPts}</trkseg></trk>\n</gpx>`;
};

export default function Trip() {
  const { tripId } = useParams();
  const [searchParams] = useSearchParams();
  const isSpectatorView = searchParams.get('spectator') === '1';

  const { user, token } = useAuth();
  const socketRef = useSocket(token);
  const { location: myLocation } = useGeolocation();

  const [friends, setFriends] = useState([]);
  const [route, setRoute] = useState(null);
  const [routeInfo, setRouteInfo] = useState(null);
  const [routeAlternatives, setRouteAlternatives] = useState([]);
  const [selectedRouteMode, setSelectedRouteMode] = useState('fastest');
  const [routeDirections, setRouteDirections] = useState([]);

  const [destination, setDestination] = useState(null);
  const [isSelectingDestination, setIsSelectingDestination] = useState(false);
  const [startLocation, setStartLocation] = useState(null);
  const [waypoints, setWaypoints] = useState([]);

  const [amenities, setAmenities] = useState([]);
  const [selectedAmenityTypes, setSelectedAmenityTypes] = useState(['fuel']);
  const [isLoadingAmenities, setIsLoadingAmenities] = useState(false);

  const [isLoadingRoute, setIsLoadingRoute] = useState(false);
  const [routeError, setRouteError] = useState(null);

  const [myETA, setMyETA] = useState(null);
  const [memberETAs, setMemberETAs] = useState({});
  const [lastETAUpdate, setLastETAUpdate] = useState(0);

  const [chatMessages, setChatMessages] = useState([]);
  const [readiness, setReadiness] = useState({});
  const [roles, setRoles] = useState({});
  const [convoyMode, setConvoyMode] = useState(false);
  const [leaderId, setLeaderId] = useState(null);
  const [waitSignals, setWaitSignals] = useState({});
  const [safePings, setSafePings] = useState({});
  const [roadFlags, setRoadFlags] = useState([]);
  const [roadRatings, setRoadRatings] = useState([]);
  const [arrivalNotifications, setArrivalNotifications] = useState([]);
  const [systemNotices, setSystemNotices] = useState([]);
  const [sosAlerts, setSosAlerts] = useState([]);

  const [vehicleType, setVehicleType] = useState('petrol-hatchback');
  const [fuelPrice, setFuelPrice] = useState(105);
  const [weatherSnapshot, setWeatherSnapshot] = useState(null);
  const [deadZoneWarning, setDeadZoneWarning] = useState(null);

  const [tripHistory, setTripHistory] = useState([]);
  const [replayCursor, setReplayCursor] = useState(0);
  const [tripStartedAt] = useState(Date.now());
  const [tripEnded, setTripEnded] = useState(false);

  const [emergencyNumber, setEmergencyNumber] = useState('');
  const geofenceCooldownRef = useRef(0);
  const arrivedRef = useRef(false);

  const tripInviteLink = `${window.location.origin}/trip/${tripId}`;
  const spectatorLink = `${window.location.origin}/trip/${tripId}?spectator=1`;
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(spectatorLink)}`;

  const addSystemNotice = (message, level = 'info') => {
    const entry = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, message, level };
    setSystemNotices((prev) => [entry, ...prev].slice(0, 8));
  };

  useEffect(() => {
    const loadTrip = async () => {
      try {
        const { data } = await API.get(`/api/trips/${tripId}`);
        if (data?.destinationLat && data?.destinationLng) {
          setDestination({
            lat: data.destinationLat,
            lng: data.destinationLng,
            name: data.destinationName || 'Trip destination',
          });
        }

        const roleMap = {};
        (data?.members || []).forEach((m) => {
          roleMap[m.userId] = m.role || 'MEMBER';
        });
        setRoles(roleMap);
      } catch (error) {
        console.error('Failed to load trip', error);
      }
    };

    if (token && tripId) {
      loadTrip();
    }
  }, [token, tripId]);

  // Join room and subscribe to realtime events.
  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !tripId) return;

    socket.emit('join_room', { tripId });

    socket.on('initial_locations', (locations) => {
      setFriends(locations.filter((l) => l.userId !== user.id));
    });

    socket.on('friend_location', (data) => {
      setFriends((prev) => {
        const exists = prev.find((f) => f.userId === data.userId);
        if (exists) return prev.map((f) => (f.userId === data.userId ? data : f));
        return [...prev, data];
      });

      setTripHistory((prev) => [...prev.slice(-4000), { ...data, source: 'friend' }]);
    });

    socket.on('user_left', ({ userId }) => {
      setFriends((prev) => prev.filter((f) => f.userId !== userId));
      setMemberETAs((prev) => {
        const updated = { ...prev };
        delete updated[userId];
        return updated;
      });
    });

    socket.on('eta_updated', (etaData) => {
      setMemberETAs((prev) => ({
        ...prev,
        [etaData.userId]: {
          name: etaData.name,
          distance: etaData.distance,
          eta: etaData.eta,
          timestamp: etaData.timestamp,
        },
      }));
    });

    socket.on('route_updated', (routeData) => {
      setRoute({
        type: 'Feature',
        geometry: {
          type: 'LineString',
          coordinates: routeData.routeGeoJSON,
        },
      });
      setRouteInfo({
        distance: routeData.distance,
        duration: routeData.duration,
      });
      setDestination(routeData.destination);
      setStartLocation(routeData.start);

      if (convoyMode && routeData.updatedBy === leaderId && routeData.updatedBy !== user.id) {
        addSystemNotice('Leader updated convoy route. Synced automatically.', 'info');
      }
    });

    socket.on('room_state', (state) => {
      setChatMessages(state.chat || []);
      setReadiness(state.readiness || {});
      setRoles((prev) => ({ ...prev, ...(state.roles || {}) }));
      setWaitSignals(state.waitSignals || {});
      setConvoyMode(Boolean(state.convoyMode));
      setLeaderId(state.leaderId || null);
      setSafePings(state.safePings || {});
      setRoadFlags(state.roadFlags || []);
      setRoadRatings(state.roadRatings || []);
    });

    socket.on('chat_updated', setChatMessages);
    socket.on('readiness_updated', setReadiness);
    socket.on('roles_updated', setRoles);
    socket.on('leader_updated', setLeaderId);
    socket.on('convoy_updated', ({ convoyMode: enabled, leaderId: nextLeader }) => {
      setConvoyMode(Boolean(enabled));
      setLeaderId(nextLeader || null);
    });
    socket.on('wait_signals_updated', setWaitSignals);
    socket.on('safe_ping_updated', setSafePings);
    socket.on('road_flags_updated', setRoadFlags);
    socket.on('road_ratings_updated', setRoadRatings);

    socket.on('arrival_notification', (arrival) => {
      setArrivalNotifications((prev) => [arrival, ...prev].slice(0, 10));
      addSystemNotice(`${arrival.name} has reached the destination.`, 'success');
    });

    socket.on('system_notice', ({ message, level }) => {
      addSystemNotice(message, level || 'info');
    });

    socket.on('sos_alert', (alert) => {
      setSosAlerts((prev) => [alert, ...prev].slice(0, 8));
      addSystemNotice(`SOS from ${alert.name}.`, 'danger');
    });

    return () => {
      socket.off('initial_locations');
      socket.off('friend_location');
      socket.off('user_left');
      socket.off('route_updated');
      socket.off('eta_updated');
      socket.off('room_state');
      socket.off('chat_updated');
      socket.off('readiness_updated');
      socket.off('roles_updated');
      socket.off('leader_updated');
      socket.off('convoy_updated');
      socket.off('wait_signals_updated');
      socket.off('safe_ping_updated');
      socket.off('road_flags_updated');
      socket.off('road_ratings_updated');
      socket.off('arrival_notification');
      socket.off('system_notice');
      socket.off('sos_alert');
    };
  }, [tripId, user.id, socketRef, convoyMode, leaderId]);

  // Emit my location every 3 seconds.
  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !myLocation || isSpectatorView) return;

    const interval = setInterval(() => {
      socket.emit('location_update', {
        lat: myLocation.lat,
        lng: myLocation.lng,
        speed: myLocation.speed,
        heading: myLocation.heading,
      });

      setTripHistory((prev) => [
        ...prev.slice(-4000),
        {
          userId: user.id,
          lat: myLocation.lat,
          lng: myLocation.lng,
          speed: myLocation.speed || 0,
          heading: myLocation.heading || 0,
          timestamp: Date.now(),
          source: 'self',
        },
      ]);
    }, 3000);

    return () => clearInterval(interval);
  }, [myLocation, socketRef, user.id, isSpectatorView]);

  // Dead-zone warning simulation.
  useEffect(() => {
    if (!myLocation) {
      setDeadZoneWarning(null);
      return;
    }

    const zone = DEAD_ZONES.find((z) => haversine(myLocation.lat, myLocation.lng, z.lat, z.lng) <= z.radiusM);
    setDeadZoneWarning(zone ? `${zone.name}: weak network expected` : null);
  }, [myLocation]);

  // Geofence alerts when member deviates from route.
  useEffect(() => {
    if (!route?.geometry?.coordinates || route.geometry.coordinates.length < 2) return;

    const now = Date.now();
    if (now - geofenceCooldownRef.current < 30000) return;

    const strayedMember = friends.find((friend) => {
      const dist = minDistanceToRouteMeters({ lat: friend.lat, lng: friend.lng }, route.geometry.coordinates);
      return dist > 450;
    });

    if (strayedMember) {
      geofenceCooldownRef.current = now;
      addSystemNotice(`${strayedMember.name || 'A member'} strayed from route.`, 'warning');
    }
  }, [friends, route]);

  // Arrival notification trigger for current user.
  useEffect(() => {
    if (!destination || !myLocation || arrivedRef.current) return;

    const distToDestination = haversine(myLocation.lat, myLocation.lng, destination.lat, destination.lng);
    if (distToDestination < 80) {
      arrivedRef.current = true;
      const socket = socketRef.current;
      if (socket) {
        socket.emit('arrival_reached', { name: user.name });
      }
    }
  }, [destination, myLocation, socketRef, user.name]);

  // Calculate personal ETA to destination.
  useEffect(() => {
    const calculateMyETA = async () => {
      if (!myLocation || !destination || isSpectatorView) {
        setMyETA(null);
        return;
      }

      if (Object.keys(waitSignals || {}).length > 0) {
        return;
      }

      const now = Date.now();
      if (now - lastETAUpdate < 15000) return;

      try {
        const response = await fetch(
          `https://router.project-osrm.org/route/v1/driving/${myLocation.lng},${myLocation.lat};${destination.lng},${destination.lat}?overview=false`
        );

        if (!response.ok) throw new Error('Failed to calculate ETA');

        const data = await response.json();
        if (data.routes && data.routes.length > 0) {
          const etaData = {
            distance: data.routes[0].distance,
            eta: data.routes[0].duration,
          };

          setMyETA(etaData);
          setLastETAUpdate(now);

          const socket = socketRef.current;
          if (socket) {
            socket.emit('eta_update', {
              userId: user.id,
              name: user.name,
              distance: etaData.distance,
              eta: etaData.eta,
              timestamp: now,
            });
          }
        }
      } catch (error) {
        console.error('Error calculating ETA:', error);
      }
    };

    calculateMyETA();
    const interval = setInterval(calculateMyETA, 15000);
    return () => clearInterval(interval);
  }, [myLocation, destination, lastETAUpdate, socketRef, user.id, user.name, waitSignals, isSpectatorView]);

  // Optional safe ping at interval.
  useEffect(() => {
    if (isSpectatorView) return undefined;
    const socket = socketRef.current;
    if (!socket) return undefined;

    const interval = setInterval(() => {
      socket.emit('safe_ping', { name: user.name });
    }, 120000);

    return () => clearInterval(interval);
  }, [socketRef, user.name, isSpectatorView]);

  const chooseRouteByMode = (routes, mode) => {
    if (!routes?.length) return null;
    if (mode === 'shortest') {
      return [...routes].sort((a, b) => a.distance - b.distance)[0];
    }
    if (mode === 'scenic') {
      return [...routes].sort((a, b) => (b.distance - b.duration / 2) - (a.distance - a.duration / 2))[0] || routes[0];
    }
    return [...routes].sort((a, b) => a.duration - b.duration)[0];
  };

  const handleFindRoute = async (start, dest, options = {}) => {
    const mode = options.mode || selectedRouteMode;
    const orderedStops = [start, ...(options.waypoints || waypoints), dest].filter(Boolean);
    if (orderedStops.length < 2) return;

    setIsLoadingRoute(true);
    setRouteError(null);

    try {
      const coords = orderedStops.map((s) => `${s.lng},${s.lat}`).join(';');
      const response = await fetch(
        `https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson&alternatives=true&steps=true`
      );

      if (!response.ok) throw new Error('Route not found');

      const data = await response.json();
      if (!data.routes || data.routes.length === 0) throw new Error('No route available');

      setRouteAlternatives(data.routes);
      const selected = chooseRouteByMode(data.routes, mode);
      const legs = selected.legs || [];
      const instructions = legs.flatMap((leg) => leg.steps || []).map((step, idx) => ({
        id: `step-${idx}`,
        distance: step.distance,
        duration: step.duration,
        maneuver: step.maneuver,
        name: step.name,
      }));

      setRouteDirections(instructions);

      setRoute({ type: 'Feature', geometry: selected.geometry });
      setRouteInfo({ distance: selected.distance, duration: selected.duration });
      setDestination(dest);
      setStartLocation(start);
      setSelectedRouteMode(mode);

      const socket = socketRef.current;
      if (socket) {
        socket.emit('route_update', {
          start,
          destination: dest,
          routeGeoJSON: selected.geometry.coordinates,
          distance: selected.distance,
          duration: selected.duration,
        });
      }

      // Voice navigation announcement (Web Speech API).
      if (instructions.length > 0 && 'speechSynthesis' in window) {
        const firstInstruction = instructions[0];
        const name = firstInstruction.name ? ` on ${firstInstruction.name}` : '';
        const utterance = new SpeechSynthesisUtterance(`Navigation started. First step: proceed${name}.`);
        utterance.rate = 1;
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(utterance);
      }

      setIsLoadingRoute(false);
    } catch (error) {
      console.error('Route finding error:', error);
      setRouteError('Could not find a route for this path.');
      setIsLoadingRoute(false);
    }
  };

  const fetchAmenities = async (routeCoords, amenityTypes) => {
    if (!routeCoords || routeCoords.length === 0 || amenityTypes.length === 0) {
      setAmenities([]);
      return;
    }

    setIsLoadingAmenities(true);

    try {
      const lats = routeCoords.map((coord) => coord[1]);
      const lngs = routeCoords.map((coord) => coord[0]);
      const minLat = Math.min(...lats);
      const maxLat = Math.max(...lats);
      const minLng = Math.min(...lngs);
      const maxLng = Math.max(...lngs);

      const buffer = 0.02;
      const bbox = `${minLat - buffer},${minLng - buffer},${maxLat + buffer},${maxLng + buffer}`;

      const amenityQueries = amenityTypes
        .map((type) => {
          const tagMap = {
            fuel: 'amenity=fuel',
            restaurant: 'amenity=restaurant',
            cafe: 'amenity=cafe',
            hospital: 'amenity=hospital',
            pharmacy: 'amenity=pharmacy',
            atm: 'amenity=atm',
            parking: 'amenity=parking',
            hotel: 'tourism=hotel',
            toilet: 'amenity=toilets',
          };
          return `node[${tagMap[type]}](${bbox});`;
        })
        .join('');

      const overpassQuery = `[out:json][timeout:25];(${amenityQueries});out body;`;

      const response = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        body: overpassQuery,
      });

      if (!response.ok) throw new Error('Failed to fetch amenities');

      const data = await response.json();
      const processedAmenities = data.elements.map((element) => ({
        id: element.id,
        lat: element.lat,
        lon: element.lon,
        name: element.tags?.name || element.tags?.operator || 'Unknown',
        type: element.tags?.amenity || element.tags?.tourism || 'unknown',
        brand: element.tags?.brand,
        address: element.tags?.['addr:street'],
      }));

      setAmenities(processedAmenities);
      setIsLoadingAmenities(false);
    } catch (error) {
      console.error('Error fetching amenities:', error);
      setAmenities([]);
      setIsLoadingAmenities(false);
    }
  };

  useEffect(() => {
    if (route?.geometry?.coordinates) {
      fetchAmenities(route.geometry.coordinates, selectedAmenityTypes);
    } else {
      setAmenities([]);
    }
  }, [route, selectedAmenityTypes]);

  useEffect(() => {
    const loadWeather = async () => {
      if (!destination) {
        setWeatherSnapshot(null);
        return;
      }

      try {
        const weatherRes = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${destination.lat}&longitude=${destination.lng}&current=temperature_2m,precipitation,wind_speed_10m`
        );
        if (!weatherRes.ok) return;
        const weatherData = await weatherRes.json();
        setWeatherSnapshot(weatherData.current || null);
      } catch (error) {
        console.error('Weather fetch failed', error);
      }
    };

    loadWeather();
  }, [destination]);

  const toggleAmenityType = (type) => {
    setSelectedAmenityTypes((prev) => (prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]));
  };

  const handleSetDestination = (newDestination) => {
    setDestination(newDestination);
    setIsSelectingDestination(false);

    if (!startLocation && myLocation) {
      const currentLocationAsStart = {
        lat: myLocation.lat,
        lng: myLocation.lng,
        name: 'My Current Location',
      };
      setStartLocation(currentLocationAsStart);
      handleFindRoute(currentLocationAsStart, newDestination, { mode: selectedRouteMode });
    }
  };

  const toggleDestinationMode = (destinationInput) => {
    if (destinationInput === null) {
      setDestination(null);
      setIsSelectingDestination(false);
      return;
    }

    if (destinationInput && destinationInput.lat && destinationInput.lng) {
      setDestination(destinationInput);
      setIsSelectingDestination(false);
    } else {
      setIsSelectingDestination((prev) => !prev);
    }
  };

  const sendChat = (message) => {
    const socket = socketRef.current;
    if (!socket || !message?.trim()) return;
    socket.emit('chat_message', { message, name: user.name });
  };

  const setReady = (ready) => {
    const socket = socketRef.current;
    if (!socket) return;
    socket.emit('member_ready_update', { ready });
  };

  const updateRole = (role) => {
    const socket = socketRef.current;
    if (!socket) return;
    socket.emit('member_role_update', { userId: user.id, role });
  };

  const updateConvoyMode = (enabled) => {
    const socket = socketRef.current;
    if (!socket) return;
    socket.emit('convoy_mode_update', { enabled, leaderId: leaderId || user.id });
  };

  const triggerWaitSignal = (waiting, reason = 'Regrouping') => {
    const socket = socketRef.current;
    if (!socket) return;
    socket.emit('wait_signal', { waiting, reason });
  };

  const triggerSos = () => {
    const socket = socketRef.current;
    if (!socket || !myLocation) return;
    socket.emit('sos_trigger', {
      lat: myLocation.lat,
      lng: myLocation.lng,
      name: user.name,
    });
  };

  const pushRoadFlag = (note, severity = 'medium') => {
    const socket = socketRef.current;
    if (!socket || !myLocation) return;
    socket.emit('road_flag', {
      lat: myLocation.lat,
      lng: myLocation.lng,
      note,
      severity,
    });
  };

  const rateRoad = (rating, note) => {
    const socket = socketRef.current;
    if (!socket) return;
    socket.emit('road_rate', { rating, note });
  };

  const sendImSafe = () => {
    const socket = socketRef.current;
    if (!socket) return;
    socket.emit('safe_ping', { name: user.name });
  };

  const exportGpx = () => {
    const gpx = generateGpx(route?.geometry?.coordinates);
    if (!gpx) return;
    const blob = new Blob([gpx], { type: 'application/gpx+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trip-${tripId}.gpx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const emergencySmsLink = useMemo(() => {
    if (!emergencyNumber || !myLocation) return null;
    const body = encodeURIComponent(
      `Emergency from ${user.name}. Live location: https://maps.google.com/?q=${myLocation.lat},${myLocation.lng}`
    );
    return `sms:${emergencyNumber}?body=${body}`;
  }, [emergencyNumber, myLocation, user.name]);

  const routeDistanceKm = (routeInfo?.distance || 0) / 1000;
  const vehicleLPer100Km = {
    'petrol-hatchback': 6.5,
    'petrol-suv': 10,
    'diesel-sedan': 5.5,
    'bike': 2.4,
    'ev': 0,
  }[vehicleType] || 7;
  const estimatedLiters = (routeDistanceKm / 100) * vehicleLPer100Km;
  const fuelEstimate = vehicleType === 'ev' ? 0 : estimatedLiters * fuelPrice;

  const aiRestStops = useMemo(() => {
    if (!routeInfo?.distance) return [];
    const suggestions = [];
    const durationHours = routeInfo.duration / 3600;
    if (durationHours > 2) {
      suggestions.push('Take a 10-minute break after ~2 hours of driving.');
    }
    if (routeDistanceKm > 220) {
      suggestions.push('Plan one fuel stop near midpoint.');
    }
    if (selectedAmenityTypes.includes('cafe')) {
      suggestions.push('Cafe stops are enabled along the route for quick refresh.');
    }
    return suggestions.slice(0, 3);
  }, [routeInfo, routeDistanceKm, selectedAmenityTypes]);

  const trafficIndex = useMemo(() => {
    const allSpeeds = [
      myLocation?.speed || 0,
      ...friends.map((f) => f.speed || 0),
    ].filter((s) => s > 0);
    if (!allSpeeds.length) return 'Unknown';
    const avgKmh = (allSpeeds.reduce((a, b) => a + b, 0) / allSpeeds.length) * 3.6;
    if (avgKmh > 45) return 'Low';
    if (avgKmh > 25) return 'Moderate';
    return 'Heavy';
  }, [friends, myLocation]);

  const avgRoadRating = useMemo(() => {
    if (!roadRatings.length) return null;
    return (roadRatings.reduce((sum, r) => sum + r.rating, 0) / roadRatings.length).toFixed(1);
  }, [roadRatings]);

  const tripSummary = useMemo(() => {
    if (!tripEnded) return null;
    const elapsedSec = Math.max(1, Math.round((Date.now() - tripStartedAt) / 1000));
    const avgSpeed = routeDistanceKm > 0 ? (routeDistanceKm / (elapsedSec / 3600)).toFixed(1) : '--';
    return {
      totalDistanceKm: routeDistanceKm.toFixed(1),
      totalTime: formatDuration(elapsedSec),
      avgSpeed,
    };
  }, [tripEnded, tripStartedAt, routeDistanceKm]);

  const leaderboard = useMemo(() => {
    return Object.entries(memberETAs || {})
      .map(([id, eta]) => ({ userId: id, name: eta.name || id.slice(0, 6), eta: eta.eta, distance: eta.distance }))
      .sort((a, b) => (a.eta || Number.MAX_SAFE_INTEGER) - (b.eta || Number.MAX_SAFE_INTEGER));
  }, [memberETAs]);

  return (
    <div style={{ position: 'relative' }}>
      <Map
        myLocation={myLocation}
        friends={friends}
        destination={destination}
        route={route}
        routeMeta={routeInfo}
        onSetDestination={handleSetDestination}
        isSelectingDestination={isSelectingDestination}
        startLocation={startLocation}
        amenities={amenities}
        isLoadingRoute={isLoadingRoute}
      />
      <TripPanel
        readOnly={isSpectatorView}
        tripId={tripId}
        tripInviteLink={tripInviteLink}
        spectatorLink={spectatorLink}
        qrCodeUrl={qrCodeUrl}
        roleOptions={ROLE_OPTIONS}
        roles={roles}
        convoyMode={convoyMode}
        leaderId={leaderId}
        waitSignals={waitSignals}
        chatMessages={chatMessages}
        systemNotices={systemNotices}
        arrivalNotifications={arrivalNotifications}
        sosAlerts={sosAlerts}
        roadFlags={roadFlags}
        avgRoadRating={avgRoadRating}
        safePings={safePings}
        deadZoneWarning={deadZoneWarning}
        weatherSnapshot={weatherSnapshot}
        trafficIndex={trafficIndex}
        aiRestStops={aiRestStops}
        fuelEstimate={fuelEstimate}
        vehicleType={vehicleType}
        onVehicleTypeChange={setVehicleType}
        fuelPrice={fuelPrice}
        onFuelPriceChange={setFuelPrice}
        tripSummary={tripSummary}
        onEndTrip={() => setTripEnded(true)}
        onExportGpx={exportGpx}
        emergencyNumber={emergencyNumber}
        onEmergencyNumberChange={setEmergencyNumber}
        emergencySmsLink={emergencySmsLink}
        directions={routeDirections}
        routeAlternatives={routeAlternatives}
        selectedRouteMode={selectedRouteMode}
        onSetRouteMode={setSelectedRouteMode}
        waypoints={waypoints}
        onSetWaypoints={setWaypoints}
        onSendChat={sendChat}
        onSetReady={setReady}
        readiness={readiness}
        onUpdateRole={updateRole}
        onToggleConvoy={updateConvoyMode}
        onWaitSignal={triggerWaitSignal}
        onTriggerSos={triggerSos}
        onImSafe={sendImSafe}
        onFlagRoad={pushRoadFlag}
        onRateRoad={rateRoad}
        leaderboard={leaderboard}
        replayCursor={replayCursor}
        onReplayCursorChange={setReplayCursor}
        replayMax={Math.max(0, tripHistory.length - 1)}
        friends={friends}
        myLocation={myLocation}
        destination={destination}
        route={routeInfo}
        onSetDestinationMode={toggleDestinationMode}
        isSelectingDestination={isSelectingDestination}
        onFindRoute={handleFindRoute}
        isLoadingRoute={isLoadingRoute}
        routeError={routeError}
        selectedAmenityTypes={selectedAmenityTypes}
        onToggleAmenityType={toggleAmenityType}
        amenitiesCount={amenities.length}
        isLoadingAmenities={isLoadingAmenities}
        myETA={myETA}
        memberETAs={memberETAs}
        currentUserId={user.id}
      />
    </div>
  );
}
