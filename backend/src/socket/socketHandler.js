const { saveLocation, getLocation, getAllLocations } = require('../services/redisService');
const jwt = require('jsonwebtoken');

const roomState = new Map();

function ensureRoomState(tripId) {
  if (!roomState.has(tripId)) {
    roomState.set(tripId, {
      chat: [],
      readiness: {},
      roles: {},
      waitSignals: {},
      convoyMode: false,
      leaderId: null,
      safePings: {},
      roadFlags: [],
      roadRatings: [],
      arrivals: {},
    });
  }
  return roomState.get(tripId);
}

function initSocket(io) {
  // Authenticate socket connections
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication error'));
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.userId;
      next();
    } catch {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.userId}`);

    // User joins their trip room
    socket.on('join_room', async ({ tripId }) => {
      socket.tripId = tripId;
      socket.join(tripId);

      const state = ensureRoomState(tripId);

      // Send existing locations of all friends to this new joiner
      const existingLocations = await getAllLocations(tripId);
      socket.emit('initial_locations', existingLocations);

      // Send current room state snapshot
      socket.emit('room_state', {
        chat: state.chat,
        readiness: state.readiness,
        roles: state.roles,
        waitSignals: state.waitSignals,
        convoyMode: state.convoyMode,
        leaderId: state.leaderId,
        safePings: state.safePings,
        roadFlags: state.roadFlags,
        roadRatings: state.roadRatings,
        arrivals: state.arrivals,
      });

      // Notify others
      socket.to(tripId).emit('user_joined', { userId: socket.userId });
      console.log(`User ${socket.userId} joined room ${tripId}`);
    });

    // User sends their location update
    socket.on('location_update', async ({ lat, lng, speed, heading }) => {
      if (!socket.tripId) return;

      const locationData = {
        userId: socket.userId,
        lat,
        lng,
        speed: speed || 0,
        heading: heading || 0,
        timestamp: Date.now()
      };

      // Save to Redis
      await saveLocation(socket.tripId, socket.userId, locationData);

      // Broadcast to all others in the room
      socket.to(socket.tripId).emit('friend_location', locationData);
    });

    // Route update - broadcast to all members
    socket.on('route_update', async (routeData) => {
      if (!socket.tripId) return;

      const state = ensureRoomState(socket.tripId);
      if (state.convoyMode && state.leaderId && socket.userId !== state.leaderId) {
        socket.emit('system_notice', {
          level: 'warning',
          message: 'Convoy mode active: only leader can update route.'
        });
        return;
      }

      const { start, destination, routeGeoJSON, distance, duration } = routeData;

      // Broadcast to all members including sender
      io.to(socket.tripId).emit('route_updated', {
        start,
        destination,
        routeGeoJSON,
        distance,
        duration,
        updatedBy: socket.userId,
        timestamp: Date.now()
      });

      console.log(`Route updated in trip ${socket.tripId} by user ${socket.userId}`);
    });

    // ETA update - broadcast to all members
    socket.on('eta_update', async (etaData) => {
      if (!socket.tripId) return;

      const { userId, name, distance, eta, timestamp } = etaData;

      // Broadcast to all members in the trip
      io.to(socket.tripId).emit('eta_updated', {
        userId,
        name,
        distance,
        eta,
        timestamp
      });
    });

    socket.on('chat_message', ({ message, name }) => {
      if (!socket.tripId || !message) return;
      const state = ensureRoomState(socket.tripId);
      const chatEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        userId: socket.userId,
        name: name || socket.userId.slice(0, 8),
        message: String(message).slice(0, 500),
        timestamp: Date.now(),
      };
      state.chat.push(chatEntry);
      state.chat = state.chat.slice(-200);
      io.to(socket.tripId).emit('chat_updated', state.chat);
    });

    socket.on('member_ready_update', ({ ready }) => {
      if (!socket.tripId) return;
      const state = ensureRoomState(socket.tripId);
      state.readiness[socket.userId] = Boolean(ready);
      io.to(socket.tripId).emit('readiness_updated', state.readiness);
    });

    socket.on('member_role_update', ({ userId, role }) => {
      if (!socket.tripId || !userId || !role) return;
      const state = ensureRoomState(socket.tripId);
      state.roles[userId] = role;
      if (!state.leaderId && role === 'LEADER') {
        state.leaderId = userId;
      }
      io.to(socket.tripId).emit('roles_updated', state.roles);
      io.to(socket.tripId).emit('leader_updated', state.leaderId);
    });

    socket.on('convoy_mode_update', ({ enabled, leaderId }) => {
      if (!socket.tripId) return;
      const state = ensureRoomState(socket.tripId);
      state.convoyMode = Boolean(enabled);
      state.leaderId = leaderId || state.leaderId || socket.userId;
      io.to(socket.tripId).emit('convoy_updated', {
        convoyMode: state.convoyMode,
        leaderId: state.leaderId,
      });
    });

    socket.on('wait_signal', ({ waiting, reason }) => {
      if (!socket.tripId) return;
      const state = ensureRoomState(socket.tripId);
      if (waiting) {
        state.waitSignals[socket.userId] = {
          reason: reason || 'Regrouping',
          timestamp: Date.now(),
        };
      } else {
        delete state.waitSignals[socket.userId];
      }
      io.to(socket.tripId).emit('wait_signals_updated', state.waitSignals);
    });

    socket.on('arrival_reached', ({ name }) => {
      if (!socket.tripId) return;
      const state = ensureRoomState(socket.tripId);
      state.arrivals[socket.userId] = {
        name: name || socket.userId.slice(0, 8),
        timestamp: Date.now(),
      };
      io.to(socket.tripId).emit('arrival_notification', {
        userId: socket.userId,
        name: name || socket.userId.slice(0, 8),
        timestamp: Date.now(),
      });
    });

    socket.on('sos_trigger', ({ lat, lng, name }) => {
      if (!socket.tripId) return;
      io.to(socket.tripId).emit('sos_alert', {
        userId: socket.userId,
        name: name || socket.userId.slice(0, 8),
        lat,
        lng,
        timestamp: Date.now(),
      });
    });

    socket.on('safe_ping', ({ name }) => {
      if (!socket.tripId) return;
      const state = ensureRoomState(socket.tripId);
      state.safePings[socket.userId] = {
        name: name || socket.userId.slice(0, 8),
        timestamp: Date.now(),
      };
      io.to(socket.tripId).emit('safe_ping_updated', state.safePings);
    });

    socket.on('road_flag', ({ lat, lng, note, severity }) => {
      if (!socket.tripId || lat === undefined || lng === undefined) return;
      const state = ensureRoomState(socket.tripId);
      const entry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        userId: socket.userId,
        lat,
        lng,
        note: note || 'Road issue flagged',
        severity: severity || 'medium',
        timestamp: Date.now(),
      };
      state.roadFlags.push(entry);
      state.roadFlags = state.roadFlags.slice(-200);
      io.to(socket.tripId).emit('road_flags_updated', state.roadFlags);
    });

    socket.on('road_rate', ({ rating, note }) => {
      if (!socket.tripId) return;
      const state = ensureRoomState(socket.tripId);
      const safeRating = Math.min(5, Math.max(1, Number(rating) || 3));
      state.roadRatings.push({
        userId: socket.userId,
        rating: safeRating,
        note: note || '',
        timestamp: Date.now(),
      });
      state.roadRatings = state.roadRatings.slice(-400);
      io.to(socket.tripId).emit('road_ratings_updated', state.roadRatings);
    });

    // User disconnects
    socket.on('disconnect', () => {
      if (socket.tripId) {
        const state = ensureRoomState(socket.tripId);
        delete state.waitSignals[socket.userId];
        socket.to(socket.tripId).emit('user_left', { userId: socket.userId });
        io.to(socket.tripId).emit('wait_signals_updated', state.waitSignals);
      }
      console.log(`User disconnected: ${socket.userId}`);
    });
  });
}

module.exports = { initSocket };
