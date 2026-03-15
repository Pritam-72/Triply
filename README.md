# � Triply - Real-Time Group Navigation App

A full-stack web application for real-time group trip coordination and navigation. Share your live location with trip members, plan routes together, find amenities along the way, and track everyone's ETA to the destination.

![Tech Stack](https://img.shields.io/badge/Stack-React%2BNode.js-green)
![License](https://img.shields.io/badge/License-MIT-blue)

## ✨ Features

### 🗺️ Real-Time Location Sharing
- Live GPS tracking of all trip members
- WebSocket-based instant location updates
- Interactive map with custom markers for each user

### 🎯 Smart Route Planning
- **Dual Location Search**: Search for both start location and destination
- **Autocomplete**: Powered by Nominatim geocoding API
- **Quick Options**: Use your current location or click directly on the map
- **Route Details**: Distance, duration, and deviation from straight-line path
- **Real-Time Sync**: Routes shared instantly with all trip members

### ⏱️ Live ETA Tracking
- **Personal ETA**: See your real-time distance and time to destination
- **Group ETAs**: View all members' progress in one place
- **Smart Updates**: 15-second debounced calculations to optimize performance
- **Automatic Sync**: Everyone sees everyone else's ETA updates

### 🏪 Amenities Along Route
Find essential stops along your journey:
- ⛽ Fuel Stations
- 🍽️ Restaurants
- ☕ Cafes
- 🏥 Hospitals
- 💊 Pharmacies
- 🏧 ATMs
- 🅿️ Parking
- 🏨 Hotels
- 🚻 Toilets

### 🔐 Authentication & Trip Management
- JWT-based user authentication
- Create and join trips with unique trip codes
- Persistent trip data with SQLite database

## 🛠️ Tech Stack

### Backend
- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Real-time**: Socket.io (WebSocket)
- **Database**: SQLite with Prisma ORM
- **Authentication**: JWT (jsonwebtoken)
- **Caching**: In-memory cache (Redis fallback)

### Frontend
- **Framework**: React 18
- **Build Tool**: Vite
- **Mapping**: Leaflet 1.9.4 + React-Leaflet 4.2.1
- **Tiles**: OpenStreetMap (free, no API key)
- **Routing**: React Router v6
- **HTTP Client**: Axios

### External APIs (All Free!)
- **Nominatim**: Geocoding and location search
- **OSRM**: Route calculation and navigation
- **Overpass API**: Points of interest (amenities)

## 📁 Project Structure

```
group-nav-app/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma
│   ├── src/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── socket/
│   │   ├── utils/
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
│
└── frontend/
    ├── src/
    │   ├── components/
    │   ├── pages/
    │   ├── hooks/
    │   ├── context/
    │   ├── api/
    │   ├── App.jsx
    │   └── main.jsx
    ├── .env.example
    └── package.json
```
## 📋 Prerequisites

- Node.js 18 or higher
- npm or yarn package manager
- Modern web browser with geolocation support

## 🚀 Installation

### 1. Clone the repository
```bash
git clone <repository-url>
cd Triply
```

### 2. Install Backend Dependencies
```bash
cd backend
npm install
```

### 3. Install Frontend Dependencies
```bash
cd ../frontend
npm install
```

### 4. Configure Environment Variables

Create `backend/.env` file:
```env
# Database
DATABASE_URL="file:./dev.db"

# JWT Secret (generate a random secret)
JWT_SECRET=your_secure_random_secret_key_here

# Redis (optional - uses in-memory cache if not provided)
REDIS_URL=redis://localhost:6379

# Server Port
PORT=5000
```

### 5. Initialize Database
```bash
cd backend
npx prisma migrate dev --name init
```

This will:
- Create SQLite database at `backend/prisma/dev.db`
- Run all migrations
- Generate Prisma Client

## 🏃 Running the Application

### Development Mode

**Option 1: Run from root directory**
```bash
# From project root
npm run dev
```

**Option 2: Run servers separately**

Terminal 1 - Backend:
```bash
cd backend
npm run dev
```

Terminal 2 - Frontend:
```bash
cd frontend
npm run dev
```

### Access the Application
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000
- **Socket.io**: ws://localhost:5000
## 📁 Project Structure

```
Triply/
├── backend/
│   ├── src/
│   │   ├── routes/          # API route handlers
│   │   ├── socket/          # Socket.io event handlers
│   │   ├── middleware/      # Express middleware (auth, etc.)
│   │   ├── services/        # Business logic (Redis, routing)
│   │   └── server.js        # Express server setup
│   ├── prisma/
│   │   ├── schema.prisma    # Database schema
│   │   └── dev.db           # SQLite database file
│   ├── .env                 # Environment variables
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/      # React components
│   │   │   ├── Map.jsx      # Leaflet map component
│   │   │   └── TripPanel.jsx # Sidebar control panel
│   │   ├── pages/           # Page components
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   └── Trip.jsx     # Main trip page
│   │   ├── hooks/           # Custom React hooks
│   │   │   ├── useSocket.js
│   │   │   └── useGeolocation.js
│   │   ├── context/         # React context (Auth)
│   │   ├── api.js           # Axios API client
│   │   └── App.jsx          # Main app component
│   └── package.json
│
└── README.md
```

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/register` - Create new user account
- `POST /api/auth/login` - User login (returns JWT token)

### Trips
- `POST /api/trips` - Create a new trip
- `GET /api/trips/:id` - Get trip details
- `POST /api/trips/:id/join` - Join existing trip

### Routes
- `POST /api/routes` - Calculate route between two points

## 🌐 Socket.io Events

### Client → Server
- `join_room` - Join a trip room
- `location_update` - Send location update
- `route_update` - Share route with trip members
- `eta_update` - Broadcast ETA to group

### Server → Client
- `initial_locations` - Receive all member locations on join
- `friend_location` - Receive location update from a member
- `route_updated` - Receive route shared by another member
- `eta_updated` - Receive ETA update from a member
- `user_left` - Notification when a member leaves

## 🎯 Usage Guide

### 1. Create an Account
- Register with name, email, and password
- Login to receive authentication token

### 2. Create or Join a Trip
- **Create**: Click "Create Trip" and share the trip code with friends
- **Join**: Enter the trip code shared by a friend

### 3. Plan Your Route
- **Option A**: Search for start and destination locations
- **Option B**: Click "Use My Location" for start point
- **Option C**: Click "Or Click Map" and select destination on the map
- Click "Find Route" to calculate and share with everyone

### 4. View Amenities
- Toggle amenity types (fuel, food, etc.) in the sidebar
- Markers appear automatically along your route
- Click markers for more details

### 5. Track Progress
- **Your ETA**: Blue card shows your distance and time remaining
- **Group Progress**: Purple card shows all members' ETAs
- Updates automatically every 15 seconds

## 🔧 Configuration

### Database Migration
```bash
cd backend
npx prisma migrate dev --name migration_name
```

### Database Reset
```bash
cd backend
npx prisma migrate reset
```

### View Database
```bash
cd backend
npx prisma studio
```

## 🌍 Environment Support

- Uses free public APIs (no API keys required)
- OpenStreetMap tiles (unlimited usage)
- OSRM public routing server
- Nominatim geocoding (respect fair usage)

## 📱 Browser Compatibility

- Chrome 90+ ✅
- Firefox 88+ ✅
- Safari 14+ ✅
- Edge 90+ ✅

**Required Features:**
- Geolocation API
- WebSocket support
- ES6+ JavaScript

## 🐛 Troubleshooting

### WebSocket Connection Issues
- Ensure backend is running on port 5000
- Check firewall settings
- Verify CORS configuration in backend

### Database Errors
```bash
# Regenerate Prisma Client
cd backend
npx prisma generate
```

### Location Not Working
- Enable browser location permissions
- Ensure HTTPS in production (geolocation requires secure context)
- Check if GPS/location services are enabled on device

### Route Not Calculating
- Verify internet connection
- OSRM public API may have rate limits
- Check browser console for errors

## 🚀 Production Deployment

### Backend
1. Set `NODE_ENV=production`
2. Use PostgreSQL instead of SQLite
3. Enable Redis for caching
4. Configure CORS for your domain
5. Use process manager (PM2, systemd)

### Frontend
```bash
cd frontend
npm run build
# Deploy 'dist' folder to static hosting (Vercel, Netlify, etc.)
```

### Database
Update `DATABASE_URL` in `.env`:
```env
DATABASE_URL="postgresql://user:password@host:5432/dbname"
```

Run migrations:
```bash
npx prisma migrate deploy
```

## 📄 License

MIT License - feel free to use this project for learning or commercial purposes.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📧 Support

For issues or questions, please open an issue on GitHub.

---

**Built with ❤️ using React, Node.js, and Socket.io**
