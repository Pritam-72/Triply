import { useEffect, useMemo, useRef, useState } from 'react';
import ThemeToggle from './ThemeToggle';

const amenityItems = [
  { type: 'fuel', icon: '⛽', label: 'Fuel' },
  { type: 'restaurant', icon: '🍽', label: 'Food' },
  { type: 'cafe', icon: '☕', label: 'Cafe' },
  { type: 'hospital', icon: '✚', label: 'Hospital' },
  { type: 'pharmacy', icon: '💊', label: 'Pharmacy' },
  { type: 'atm', icon: '💳', label: 'ATM' },
  { type: 'parking', icon: '🅿', label: 'Parking' },
  { type: 'hotel', icon: '🛏', label: 'Hotel' },
  { type: 'toilet', icon: '🚻', label: 'Toilet' },
];

const modeItems = [
  { id: 'fastest', label: 'Fastest' },
  { id: 'shortest', label: 'Shortest' },
  { id: 'scenic', label: 'Scenic' },
];

const formatDistance = (meters) => {
  if (!meters) return '--';
  if (meters < 1000) return `${Math.round(meters)}m`;
  return `${(meters / 1000).toFixed(1)}km`;
};

const formatDuration = (seconds) => {
  if (!seconds) return '--';
  const totalMinutes = Math.round(seconds / 60);
  if (totalMinutes < 60) return `${totalMinutes}m`;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${minutes}m`;
};

const getInitials = (name, fallback = 'U') => {
  if (!name) return fallback;
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0].toUpperCase()).join('') || fallback;
};

export default function TripPanel(props) {
  const {
    readOnly,
    tripId,
    tripInviteLink,
    spectatorLink,
    qrCodeUrl,
    roleOptions,
    roles,
    convoyMode,
    leaderId,
    waitSignals,
    chatMessages,
    systemNotices,
    arrivalNotifications,
    sosAlerts,
    roadFlags,
    avgRoadRating,
    safePings,
    deadZoneWarning,
    weatherSnapshot,
    trafficIndex,
    aiRestStops,
    fuelEstimate,
    vehicleType,
    onVehicleTypeChange,
    fuelPrice,
    onFuelPriceChange,
    tripSummary,
    onEndTrip,
    onExportGpx,
    emergencyNumber,
    onEmergencyNumberChange,
    emergencySmsLink,
    directions,
    selectedRouteMode,
    onSetRouteMode,
    waypoints,
    onSetWaypoints,
    onSendChat,
    onSetReady,
    readiness,
    onUpdateRole,
    onToggleConvoy,
    onWaitSignal,
    onTriggerSos,
    onImSafe,
    onFlagRoad,
    onRateRoad,
    leaderboard,
    replayCursor,
    onReplayCursorChange,
    replayMax,
    friends,
    myLocation,
    destination,
    route,
    onSetDestinationMode,
    isSelectingDestination,
    onFindRoute,
    isLoadingRoute,
    routeError,
    selectedAmenityTypes,
    onToggleAmenityType,
    amenitiesCount,
    isLoadingAmenities,
    myETA,
    memberETAs,
    currentUserId,
  } = props;

  const [startSearch, setStartSearch] = useState('');
  const [destSearch, setDestSearch] = useState('');
  const [startSuggestions, setStartSuggestions] = useState([]);
  const [destSuggestions, setDestSuggestions] = useState([]);
  const [selectedStart, setSelectedStart] = useState(null);
  const [selectedDest, setSelectedDest] = useState(null);
  const [isSearchingStart, setIsSearchingStart] = useState(false);
  const [isSearchingDest, setIsSearchingDest] = useState(false);

  const [chatInput, setChatInput] = useState('');
  const [waitMode, setWaitMode] = useState(false);
  const [roadRating, setRoadRating] = useState(4);
  const [roadNote, setRoadNote] = useState('');
  const [waypointInput, setWaypointInput] = useState('');

  const startDebounceRef = useRef(null);
  const destDebounceRef = useRef(null);

  const allMembers = useMemo(
    () => [
      { userId: currentUserId, name: 'You', speed: myLocation?.speed || 0, isSelf: true },
      ...friends.map((friend) => ({
        userId: friend.userId,
        name: friend.name || `User ${friend.userId.slice(0, 6)}`,
        speed: friend.speed || 0,
        isSelf: false,
      })),
    ],
    [currentUserId, friends, myLocation]
  );

  const searchLocation = async (query, setResults, setLoading) => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&addressdetails=1&limit=5`
      );
      const data = await response.json();
      setResults(data);
    } catch (error) {
      console.error('Location search error:', error);
      setResults([]);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (startDebounceRef.current) clearTimeout(startDebounceRef.current);
    if (startSearch && !selectedStart) {
      startDebounceRef.current = setTimeout(() => {
        searchLocation(startSearch, setStartSuggestions, setIsSearchingStart);
      }, 280);
    } else {
      setStartSuggestions([]);
    }

    return () => {
      if (startDebounceRef.current) clearTimeout(startDebounceRef.current);
    };
  }, [startSearch, selectedStart]);

  useEffect(() => {
    if (destDebounceRef.current) clearTimeout(destDebounceRef.current);
    if (destSearch && !selectedDest) {
      destDebounceRef.current = setTimeout(() => {
        searchLocation(destSearch, setDestSuggestions, setIsSearchingDest);
      }, 280);
    } else {
      setDestSuggestions([]);
    }

    return () => {
      if (destDebounceRef.current) clearTimeout(destDebounceRef.current);
    };
  }, [destSearch, selectedDest]);

  const handleSelectStart = (result) => {
    const parsed = {
      lat: parseFloat(result.lat),
      lng: parseFloat(result.lon),
      name: result.display_name,
    };
    setSelectedStart(parsed);
    setStartSearch(result.display_name.split(',')[0]);
    setStartSuggestions([]);
  };

  const handleSelectDest = (result) => {
    const parsed = {
      lat: parseFloat(result.lat),
      lng: parseFloat(result.lon),
      name: result.display_name,
    };
    setSelectedDest(parsed);
    setDestSearch(result.display_name.split(',')[0]);
    setDestSuggestions([]);
  };

  const useMyLocation = () => {
    if (!myLocation) return;
    setSelectedStart({ lat: myLocation.lat, lng: myLocation.lng, name: 'Current Location' });
    setStartSearch('Current Location');
    setStartSuggestions([]);
  };

  const handleFindRoute = () => {
    if (selectedStart && selectedDest && onFindRoute) {
      onFindRoute(selectedStart, selectedDest, { mode: selectedRouteMode, waypoints });
    }
  };

  const addWaypoint = async () => {
    if (!waypointInput.trim()) return;
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(waypointInput)}&format=json&addressdetails=1&limit=1`
      );
      const data = await response.json();
      if (!data?.length) return;
      const wp = {
        lat: parseFloat(data[0].lat),
        lng: parseFloat(data[0].lon),
        name: data[0].display_name,
      };
      onSetWaypoints([...(waypoints || []), wp]);
      setWaypointInput('');
    } catch (error) {
      console.error('Failed to add waypoint', error);
    }
  };

  const removeWaypoint = (index) => {
    onSetWaypoints((waypoints || []).filter((_, idx) => idx !== index));
  };

  const sendChat = () => {
    if (!chatInput.trim()) return;
    onSendChat(chatInput.trim());
    setChatInput('');
  };

  return (
    <aside className="sr-panel">
      <div className="sr-panel-header">
        <div>
          <p className="sr-panel-kicker">Slipstream</p>
          <h2>Route Console</h2>
          <p className="sr-meta">Trip {tripId.slice(0, 8)}</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="sr-panel-badge">LIVE</span>
          <ThemeToggle />
        </div>
      </div>

      <section className="sr-section">
        <div className="sr-section-title-row">
          <h3 className="sr-section-title">Trip Lobby</h3>
          <button className="sr-invite-btn" onClick={() => navigator.clipboard.writeText(tripInviteLink)}>
            Copy Invite
          </button>
        </div>
        <p className="sr-empty-text">Spectator link: <code>{spectatorLink}</code></p>
        <img src={qrCodeUrl} alt="Trip QR Invite" style={{ width: 84, height: 84, borderRadius: 6, border: '1px solid var(--sr-border)', marginTop: 8 }} />
        {!readOnly && (
          <div className="sr-members-actions" style={{ marginTop: 10 }}>
            <button className="sr-invite-btn" onClick={() => onSetReady(true)}>Ready</button>
            <button className="sr-invite-btn" onClick={() => onSetReady(false)}>Not Ready</button>
            <select className="sr-mini-btn" value={roles[currentUserId] || 'LEADER'} onChange={(e) => onUpdateRole(e.target.value)}>
              {roleOptions.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
        )}
        <div className="sr-member-eta-list" style={{ marginTop: 8 }}>
          {Object.entries(readiness || {}).length === 0 && <p className="sr-empty-text">No readiness updates yet.</p>}
          {Object.entries(readiness || {}).map(([userId, ready]) => (
            <div className="sr-member-eta" key={userId}>
              <span>{userId === currentUserId ? 'You' : userId.slice(0, 6)}</span>
              <span>{ready ? 'Ready' : 'Not Ready'}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="sr-section">
        <h3 className="sr-section-title">Route Planner</h3>
        <div className="sr-section-title-row">
          {modeItems.map((item) => (
            <button
              key={item.id}
              className={`sr-invite-btn ${selectedRouteMode === item.id ? 'active' : ''}`}
              onClick={() => onSetRouteMode(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <label className="sr-field-label" htmlFor="start-input">START</label>
        <div className="sr-input-row">
          <input
            id="start-input"
            className="sr-input"
            type="text"
            placeholder="Search start"
            value={startSearch}
            onChange={(e) => {
              setStartSearch(e.target.value);
              setSelectedStart(null);
            }}
          />
          <button className="sr-mini-btn" onClick={useMyLocation} disabled={!myLocation || readOnly}>GPS</button>
        </div>

        {startSuggestions.length > 0 && (
          <div className="sr-suggestions">
            {startSuggestions.map((result, idx) => (
              <button key={`${result.place_id}-${idx}`} className="sr-suggestion-item" onClick={() => handleSelectStart(result)}>
                <span>{result.display_name.split(',')[0]}</span>
                <small>{result.display_name}</small>
              </button>
            ))}
          </div>
        )}

        <label className="sr-field-label" htmlFor="destination-input">DESTINATION</label>
        <input
          id="destination-input"
          className="sr-input"
          type="text"
          placeholder="Search destination"
          value={destSearch}
          onChange={(e) => {
            setDestSearch(e.target.value);
            setSelectedDest(null);
          }}
        />

        {destSuggestions.length > 0 && (
          <div className="sr-suggestions">
            {destSuggestions.map((result, idx) => (
              <button key={`${result.place_id}-${idx}`} className="sr-suggestion-item" onClick={() => handleSelectDest(result)}>
                <span>{result.display_name.split(',')[0]}</span>
                <small>{result.display_name}</small>
              </button>
            ))}
          </div>
        )}

        <label className="sr-field-label" htmlFor="waypoint-input">WAYPOINTS</label>
        <div className="sr-input-row">
          <input
            id="waypoint-input"
            className="sr-input"
            type="text"
            placeholder="Add pit stop"
            value={waypointInput}
            onChange={(e) => setWaypointInput(e.target.value)}
          />
          <button className="sr-mini-btn" onClick={addWaypoint} disabled={readOnly}>Add</button>
        </div>
        {(waypoints || []).length > 0 && (
          <div className="sr-member-eta-list" style={{ marginTop: 8 }}>
            {waypoints.map((wp, idx) => (
              <div className="sr-member-eta" key={`${wp.lat}-${wp.lng}-${idx}`}>
                <span title={wp.name}>{wp.name.split(',')[0]}</span>
                <button className="sr-mini-btn" onClick={() => removeWaypoint(idx)} disabled={readOnly}>X</button>
              </div>
            ))}
          </div>
        )}

        {(isSearchingStart || isSearchingDest) && <p className="sr-muted-row">Querying map index...</p>}

        <button className="sr-primary-btn" onClick={handleFindRoute} disabled={!selectedStart || !selectedDest || isLoadingRoute || readOnly}>
          {isLoadingRoute ? 'Calculating Route...' : 'Find Best Route'}
        </button>

        <button className={`sr-map-click-btn ${isSelectingDestination ? 'active' : ''}`} onClick={onSetDestinationMode} disabled={readOnly}>
          {isSelectingDestination ? 'Cancel Map Targeting' : 'Pick Destination On Map'}
        </button>

        {routeError && <p className="sr-error">{routeError}</p>}
      </section>

      <section className="sr-section">
        <div className="sr-section-title-row">
          <h3 className="sr-section-title">Amenities & AI Stops</h3>
          <span className="sr-meta">
            {route ? (isLoadingAmenities ? 'Loading...' : amenitiesCount > 0 ? `${amenitiesCount} found` : '') : ''}
          </span>
        </div>
        {route ? (
          <div className="sr-amenity-grid">
            {amenityItems.map((amenity) => {
              const active = selectedAmenityTypes.includes(amenity.type);
              return (
                <button
                  key={amenity.type}
                  className={`sr-amenity-pill ${active ? 'active' : ''}`}
                  onClick={() => onToggleAmenityType(amenity.type)}
                  title={amenity.label}
                  aria-label={amenity.label}
                >
                  <span className="sr-amenity-icon">{amenity.icon}</span>
                  <span className="sr-amenity-label">{amenity.label}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <p className="sr-empty-text">Plan a route to reveal nearby amenities.</p>
        )}
        <div className="sr-member-eta-list" style={{ marginTop: 10 }}>
          {aiRestStops?.length ? aiRestStops.map((stop, idx) => (
            <div className="sr-member-eta" key={`rest-${idx}`}><span>{stop}</span></div>
          )) : <p className="sr-empty-text">No rest-stop suggestions yet.</p>}
        </div>
      </section>

      <section className="sr-section">
        <h3 className="sr-section-title">Turn-by-Turn</h3>
        <div className="sr-member-eta-list">
          {directions?.length ? directions.slice(0, 8).map((step) => (
            <div className="sr-member-eta" key={step.id}>
              <span>{step.maneuver?.instruction || step.name || 'Continue'}</span>
              <span>{formatDistance(step.distance)}</span>
            </div>
          )) : <p className="sr-empty-text">Route instructions appear after planning.</p>}
        </div>
      </section>

      <section className="sr-section">
        <h3 className="sr-section-title">Status</h3>
        <div className="sr-stats-grid">
          <div>
            <p className="sr-stat-label">ROUTE</p>
            <p className="sr-stat-value">{formatDistance(route?.distance)}</p>
          </div>
          <div>
            <p className="sr-stat-label">ETA</p>
            <p className="sr-stat-value">{formatDuration(route?.duration)}</p>
          </div>
          <div>
            <p className="sr-stat-label">TRAFFIC</p>
            <p className="sr-stat-value">{trafficIndex}</p>
          </div>
          <div>
            <p className="sr-stat-label">YOUR ETA</p>
            <p className="sr-stat-value">{myETA ? formatDuration(myETA.eta) : 'Share location to track'}</p>
          </div>
        </div>

        {destination && memberETAs && Object.keys(memberETAs).length > 0 && (
          <div className="sr-member-eta-list">
            {Object.entries(memberETAs).map(([userId, etaData]) => (
              <div className="sr-member-eta" key={userId}>
                <span>{userId === currentUserId ? 'You' : etaData.name || `User ${userId.slice(0, 6)}`}</span>
                <span>{formatDistance(etaData.distance)} | {formatDuration(etaData.eta)}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="sr-section">
        <div className="sr-section-title-row">
          <h3 className="sr-section-title">Convoy</h3>
          <button className="sr-invite-btn" onClick={() => onToggleConvoy(!convoyMode)} disabled={readOnly}>
            {convoyMode ? 'Disable' : 'Enable'}
          </button>
        </div>
        <p className="sr-empty-text">Leader: {leaderId ? (leaderId === currentUserId ? 'You' : leaderId.slice(0, 6)) : 'Unset'}</p>
        <div className="sr-members-actions" style={{ marginTop: 8 }}>
          <button className="sr-invite-btn" onClick={() => { setWaitMode(!waitMode); onWaitSignal(!waitMode, 'Regrouping convoy'); }} disabled={readOnly}>
            {waitMode ? 'Resume' : 'Wait for me'}
          </button>
          <button className="sr-invite-btn" onClick={onImSafe} disabled={readOnly}>I am safe</button>
        </div>
        {!!Object.keys(waitSignals || {}).length && (
          <div className="sr-member-eta-list" style={{ marginTop: 8 }}>
            {Object.entries(waitSignals).map(([id, signal]) => (
              <div className="sr-member-eta" key={id}><span>{id === currentUserId ? 'You' : id.slice(0, 6)}</span><span>{signal.reason}</span></div>
            ))}
          </div>
        )}
      </section>

      <section className="sr-section">
        <h3 className="sr-section-title">Safety & Emergency</h3>
        <div className="sr-members-actions">
          <button className="sr-invite-btn" onClick={onTriggerSos} disabled={readOnly}>SOS</button>
          <button className="sr-invite-btn" onClick={() => onFlagRoad('Bad road stretch ahead', 'high')} disabled={readOnly}>Flag Road</button>
        </div>
        <label className="sr-field-label" htmlFor="emergency-input">EMERGENCY CONTACT</label>
        <input id="emergency-input" className="sr-input" placeholder="Phone number" value={emergencyNumber} onChange={(e) => onEmergencyNumberChange(e.target.value)} />
        {emergencySmsLink && <a className="sr-empty-text" href={emergencySmsLink}>Send emergency SMS with live location</a>}
        {deadZoneWarning && <p className="sr-error">{deadZoneWarning}</p>}
        <div className="sr-member-eta-list" style={{ marginTop: 8 }}>
          {sosAlerts?.slice(0, 2).map((alert) => (
            <div className="sr-member-eta" key={`${alert.userId}-${alert.timestamp}`}><span>SOS: {alert.name}</span><span>Now</span></div>
          ))}
          {Object.keys(safePings || {}).slice(0, 3).map((id) => (
            <div className="sr-member-eta" key={`safe-${id}`}><span>{safePings[id].name}</span><span>Safe ping</span></div>
          ))}
        </div>
      </section>

      <section className="sr-section">
        <h3 className="sr-section-title">Trip Intelligence</h3>
        <div className="sr-stats-grid">
          <div>
            <p className="sr-stat-label">WEATHER</p>
            <p className="sr-stat-value">{weatherSnapshot ? `${Math.round(weatherSnapshot.temperature_2m)}C` : '--'}</p>
          </div>
          <div>
            <p className="sr-stat-label">WIND</p>
            <p className="sr-stat-value">{weatherSnapshot ? `${Math.round(weatherSnapshot.wind_speed_10m)} km/h` : '--'}</p>
          </div>
          <div>
            <p className="sr-stat-label">FUEL EST</p>
            <p className="sr-stat-value">{vehicleType === 'ev' ? 'EV mode' : `INR ${Math.round(fuelEstimate || 0)}`}</p>
          </div>
          <div>
            <p className="sr-stat-label">TOLL EST</p>
            <p className="sr-stat-value">{route?.distance ? `INR ${Math.round((route.distance / 1000) * 1.9)}` : '--'}</p>
          </div>
        </div>
        <div className="sr-members-actions">
          <select className="sr-mini-btn" value={vehicleType} onChange={(e) => onVehicleTypeChange(e.target.value)}>
            <option value="petrol-hatchback">Petrol Hatchback</option>
            <option value="petrol-suv">Petrol SUV</option>
            <option value="diesel-sedan">Diesel Sedan</option>
            <option value="bike">Bike</option>
            <option value="ev">EV</option>
          </select>
          <input className="sr-input" style={{ maxWidth: 110 }} value={fuelPrice} onChange={(e) => onFuelPriceChange(Number(e.target.value) || 0)} placeholder="Fuel INR/L" />
        </div>
      </section>

      <section className="sr-section">
        <h3 className="sr-section-title">Social & History</h3>
        <div className="sr-members-actions">
          <button className="sr-invite-btn" onClick={onExportGpx}>Export GPX</button>
          <button className="sr-invite-btn" onClick={onEndTrip}>End Trip</button>
        </div>
        <label className="sr-field-label" htmlFor="replay">REPLAY</label>
        <input id="replay" type="range" min={0} max={Math.max(0, replayMax)} value={Math.min(replayCursor, Math.max(0, replayMax))} onChange={(e) => onReplayCursorChange(Number(e.target.value))} />
        {tripSummary && (
          <div className="sr-member-eta-list" style={{ marginTop: 8 }}>
            <div className="sr-member-eta"><span>Distance</span><span>{tripSummary.totalDistanceKm} km</span></div>
            <div className="sr-member-eta"><span>Time</span><span>{tripSummary.totalTime}</span></div>
            <div className="sr-member-eta"><span>Avg speed</span><span>{tripSummary.avgSpeed} km/h</span></div>
          </div>
        )}

        <label className="sr-field-label" htmlFor="rate-road">RATE ROAD</label>
        <div className="sr-members-actions">
          <input id="rate-road" type="range" min={1} max={5} value={roadRating} onChange={(e) => setRoadRating(Number(e.target.value))} />
          <input className="sr-input" placeholder="Note" value={roadNote} onChange={(e) => setRoadNote(e.target.value)} />
          <button className="sr-mini-btn" onClick={() => onRateRoad(roadRating, roadNote)}>Submit</button>
        </div>
        <p className="sr-empty-text">Community rating: {avgRoadRating || '--'} / 5 ({roadFlags?.length || 0} flags)</p>
      </section>

      <section className="sr-section">
        <h3 className="sr-section-title">Realtime Feed</h3>
        <div className="sr-member-eta-list">
          {systemNotices?.slice(0, 4).map((notice) => (
            <div className="sr-member-eta" key={notice.id}><span>{notice.message}</span></div>
          ))}
          {arrivalNotifications?.slice(0, 3).map((notice) => (
            <div className="sr-member-eta" key={`${notice.userId}-${notice.timestamp}`}><span>{notice.name} reached destination.</span></div>
          ))}
        </div>
        <h4 className="sr-section-title" style={{ marginTop: 10 }}>Chat</h4>
        <div className="sr-member-eta-list" style={{ maxHeight: 140, overflowY: 'auto' }}>
          {chatMessages?.slice(-20).map((msg) => (
            <div className="sr-member-eta" key={msg.id}><span><strong>{msg.userId === currentUserId ? 'You' : msg.name}:</strong> {msg.message}</span></div>
          ))}
        </div>
        <div className="sr-input-row" style={{ marginTop: 8 }}>
          <input className="sr-input" placeholder="Message squad" value={chatInput} onChange={(e) => setChatInput(e.target.value)} />
          <button className="sr-mini-btn" onClick={sendChat} disabled={readOnly}>Send</button>
        </div>
      </section>

      <section className="sr-section">
        <div className="sr-section-title-row">
          <h3 className="sr-section-title">Members</h3>
          <span className="sr-meta">{allMembers.length} active</span>
        </div>
        <div className="sr-member-list">
          {allMembers.map((member) => (
            <div className="sr-member-row" key={member.userId}>
              <div className="sr-avatar">{getInitials(member.name, member.isSelf ? 'Y' : 'U')}</div>
              <div className="sr-member-text">
                <strong>{member.name}</strong>
                <span>
                  {Math.round((member.speed || 0) * 3.6)} km/h
                  {leaderboard?.length ? ` | #${Math.max(1, leaderboard.findIndex((l) => l.userId === member.userId) + 1 || 1)}` : ''}
                </span>
              </div>
              <span className="sr-active-dot" title="active" />
            </div>
          ))}
        </div>
      </section>
    </aside>
  );
}
