import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useTheme } from '../context/ThemeContext';

const createCircleIcon = (fillColor, size = 16, content = '') =>
  new L.DivIcon({
    className: 'sr-circle-marker',
    html: `<div style="
      width: ${size}px;
      height: ${size}px;
      border-radius: 50%;
      background: ${fillColor};
      border: 2px solid #ffffff;
      box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.6);
      display: flex;
      align-items: center;
      justify-content: center;
      color: ${fillColor === '#ffffff' ? '#111111' : '#ffffff'};
      font-size: ${Math.max(9, Math.floor(size / 2))}px;
      font-weight: 700;
    ">${content}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });

const myLocationIcon = createCircleIcon('#3b82f6', 18, '•');
const friendIcon = createCircleIcon('#00d4ff', 14);
const destinationIcon = createCircleIcon('#ffffff', 18, '⚑');
const startIcon = createCircleIcon('#3b82f6', 18, '⌁');

const getAmenityIcon = (type) => {
  const iconMap = {
    fuel: { icon: 'F', color: '#64748b' },
    restaurant: { icon: 'R', color: '#64748b' },
    cafe: { icon: 'C', color: '#64748b' },
    hospital: { icon: 'H', color: '#64748b' },
    pharmacy: { icon: 'P', color: '#64748b' },
    atm: { icon: 'A', color: '#64748b' },
    parking: { icon: 'P', color: '#64748b' },
    hotel: { icon: 'H', color: '#64748b' },
    toilets: { icon: 'T', color: '#64748b' },
    toilet: { icon: 'T', color: '#64748b' },
  };

  const config = iconMap[type] || { icon: 'X', color: '#64748b' };

  return new L.DivIcon({
    className: 'sr-amenity-marker',
    html: `<div style="
      width: 20px;
      height: 20px;
      border-radius: 999px;
      border: 1px solid #ffffff;
      background: ${config.color};
      color: #f8fafc;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 10px;
      font-weight: 700;
      font-family: 'JetBrains Mono', 'Inter', sans-serif;
    ">${config.icon}</div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });
};

function MapUpdater({ myLocation }) {
  const map = useMap();

  useEffect(() => {
    if (myLocation) {
      map.setView([myLocation.lat, myLocation.lng], 14, { animate: true });
    }
  }, [myLocation, map]);

  return null;
}

function MapClickHandler({ onMapClick, isSelectingDestination }) {
  useMapEvents({
    click(e) {
      if (isSelectingDestination) {
        onMapClick(e.latlng);
      }
    },
  });
  return null;
}

function RouteBoundsUpdater({ routeCoordinates }) {
  const map = useMap();

  useEffect(() => {
    if (routeCoordinates && routeCoordinates.length > 0) {
      const bounds = L.latLngBounds(routeCoordinates);
      map.fitBounds(bounds, { padding: [60, 60] });
    }
  }, [routeCoordinates, map]);

  return null;
}

const formatDistance = (meters) => {
  if (!meters) return '--';
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
};

const formatDuration = (seconds) => {
  if (!seconds) return '--';
  const totalMinutes = Math.round(seconds / 60);
  if (totalMinutes < 60) return `${totalMinutes}m`;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${minutes}m`;
};

const formatHeading = (heading) => {
  if (heading === null || heading === undefined || Number.isNaN(heading)) return '--';
  return `${Math.round(heading)}°`;
};

export default function Map({
  friends,
  myLocation,
  destination,
  route,
  routeMeta,
  onSetDestination,
  isSelectingDestination,
  startLocation,
  amenities,
  isLoadingRoute,
}) {
  const { isDark } = useTheme();
  const defaultCenter = [17.385, 78.486];
  const defaultZoom = 13;
  const tileUrl = isDark
    ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
    : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';

  const handleMapClick = (latlng) => {
    if (onSetDestination) {
      onSetDestination({
        lat: latlng.lat,
        lng: latlng.lng,
        name: `Location (${latlng.lat.toFixed(4)}, ${latlng.lng.toFixed(4)})`,
      });
    }
  };

  const routeCoordinates = route?.geometry?.coordinates
    ? route.geometry.coordinates.map((coord) => [coord[1], coord[0]])
    : [];

  const startPoint = routeCoordinates.length > 0
    ? routeCoordinates[0]
    : (startLocation ? [startLocation.lat, startLocation.lng] : null);

  const endPoint = routeCoordinates.length > 0
    ? routeCoordinates[routeCoordinates.length - 1]
    : (destination ? [destination.lat, destination.lng] : null);

  const pendingRouteCoordinates =
    isLoadingRoute && destination && (startLocation || myLocation)
      ? [
          [startLocation?.lat || myLocation?.lat, startLocation?.lng || myLocation?.lng],
          [destination.lat, destination.lng],
        ]
      : [];

  const memberCount = (friends?.length || 0) + 1;
  const currentSpeed = myLocation?.speed ? `${Math.round(myLocation.speed * 3.6)} km/h` : '--';
  const emptyStateVisible = !routeCoordinates.length && !isLoadingRoute;

  return (
    <div className="sr-map-shell">
      <MapContainer
        center={myLocation ? [myLocation.lat, myLocation.lng] : defaultCenter}
        zoom={defaultZoom}
        style={{ width: '100%', height: '100vh', cursor: isSelectingDestination ? 'crosshair' : 'grab' }}
        zoomControl
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; CARTO'
          url={tileUrl}
        />

        {myLocation && <MapUpdater myLocation={myLocation} />}

        <MapClickHandler onMapClick={handleMapClick} isSelectingDestination={isSelectingDestination} />

        {routeCoordinates.length > 0 && <RouteBoundsUpdater routeCoordinates={routeCoordinates} />}

        {startPoint && (
          <Marker position={startPoint} icon={startIcon}>
            <Popup>
              Start<br />
              {startLocation?.name || 'Starting Point'}
            </Popup>
          </Marker>
        )}

        {myLocation && (
          <Marker position={[myLocation.lat, myLocation.lng]} icon={myLocationIcon}>
            <Popup>
              You<br />
              Speed: {Math.round((myLocation.speed || 0) * 3.6)} km/h
            </Popup>
          </Marker>
        )}

        {friends.map((friend) => (
          <Marker key={friend.userId} position={[friend.lat, friend.lng]} icon={friendIcon}>
            <Popup>
              {friend.name || friend.userId.slice(0, 8)}<br />
              Speed: {Math.round((friend.speed || 0) * 3.6)} km/h
            </Popup>
          </Marker>
        ))}

        {destination && (
          <Marker position={endPoint || [destination.lat, destination.lng]} icon={destinationIcon}>
            <Popup>
              Destination<br />
              {destination.name || 'Target Location'}
            </Popup>
          </Marker>
        )}

        {pendingRouteCoordinates.length > 0 && (
          <Polyline
            positions={pendingRouteCoordinates}
            color="#00d4ff"
            weight={3}
            opacity={0.95}
            dashArray="8 8"
            className="sr-route-pending"
          />
        )}

        {routeCoordinates.length > 0 && (
          <>
            <Polyline
              positions={routeCoordinates}
              color={isDark ? '#3b82f6' : '#60a5fa'}
              weight={10}
              opacity={isDark ? 0.2 : 0.28}
            />
            <Polyline
              positions={routeCoordinates}
              color={isDark ? '#3b82f6' : '#2563eb'}
              weight={4}
              opacity={0.95}
            />
            <Polyline
              positions={routeCoordinates}
              color={isDark ? '#7dd3fc' : '#1d4ed8'}
              weight={2}
              opacity={0.82}
              dashArray="10 14"
              className="sr-route-directional"
            />
          </>
        )}

        {amenities && amenities.map((amenity) => (
          <Marker
            key={amenity.id}
            position={[amenity.lat, amenity.lon]}
            icon={getAmenityIcon(amenity.type)}
          >
            <Popup>
              <div className="sr-popup-content">
                <strong>{amenity.name}</strong>
                <div>{amenity.type}</div>
                {amenity.brand && <div>{amenity.brand}</div>}
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {emptyStateVisible && (
        <div className="sr-map-empty-overlay">
          <div className="sr-map-empty-card">
            <span className="sr-map-empty-kicker">READY</span>
            <strong>Enter a destination to begin</strong>
            <p>Search in the route console or click on the map to drop a target.</p>
          </div>
        </div>
      )}

      <div className="sr-map-hud">
        <div className="sr-hud-item">
          <span className="sr-hud-label">DIST</span>
          <span className="sr-hud-value">{formatDistance(routeMeta?.distance)}</span>
        </div>
        <div className="sr-hud-item">
          <span className="sr-hud-label">ETA</span>
          <span className="sr-hud-value">{formatDuration(routeMeta?.duration)}</span>
        </div>
        <div className="sr-hud-item">
          <span className="sr-hud-label">MEMBERS</span>
          <span className="sr-hud-value">{memberCount}</span>
        </div>
        <div className="sr-hud-item">
          <span className="sr-hud-label">SPEED / HDG</span>
          <span className="sr-hud-value">{currentSpeed} · {formatHeading(myLocation?.heading)}</span>
        </div>
      </div>
    </div>
  );
}
