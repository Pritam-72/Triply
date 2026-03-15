# 🚀 Quick Start Guide

Follow these steps to get the Group Navigation app running on your local machine.

## ⚡ Step-by-Step Setup

### Step 1: Install Prerequisites

```bash
# Check Node.js (needs v18+)
node -v

# Check npm
npm -v

# Check PostgreSQL
psql --version

# Check Redis (or skip if using Upstash)
redis-server --version
```

If any are missing, install them:
- **Node.js**: https://nodejs.org
- **PostgreSQL**: https://www.postgresql.org/download/
- **Redis**: https://redis.io/download

### Step 2: Get API Keys (Optional)

**Good news**: Maps work out of the box with free OpenStreetMap tiles - no API key needed!

**For Routing** (optional, OSRM works by default without any setup):

1. **Option A: Keep using OSRM** (default, no setup needed)
   - Already configured
   - Completely free public instance
   
2. **Option B: Use Mapbox** (optional, 50k requests/month free):
   - Go to https://mapbox.com
   - Sign up for free
   - Add token to backend .env: `MAPBOX_TOKEN=pk.your_token`

3. **Option C: Use OpenRouteService** (optional):
   - Go to https://openrouteservice.org
   - Get free API key
   - Add to backend .env: `OPENROUTE_API_KEY=your_key`

2. **Setup PostgreSQL Database**:
   ```bash
   # Create database
   createdb groupnav
   ```

3. **Start Redis** (or use Upstash for cloud Redis):
   ```bash
   redis-server
   ```

### Step 3: Setup Backend

```bash
# Navigate to backend
cd backend

# Install dependencies
npm install

# Create .env file
cp .env.example .env
```

**Edit `backend/.env`**:
```env
PORT=5000
DATABASE_URL=postgresql://YOUR_USERNAME@localhost:5432/groupnav
JWT_SECRET=my_super_secret_jwt_key_change_me
REDIS_URL=redis://localhost:6379
# Optional: Only needed if you want to use Mapbox instead of OSRM for routing
# MAPBOX_TOKEN=pk.eyJ1... 
```

**Run migrations**:
```bash
npx prisma migrate dev --name init
npx prisma generate
```

**Start backend**:
```bash
npm run dev
```

✅ Backend should be running on `http://localhost:5000`

### Step 4: Setup Frontend (New Terminal)

```bash
# Navigate to frontend
cd frontend

# Install dependencies
npm install

# Create .env file
cp .env.example .env
```

**Edit `frontend/.env`**:
```env
VITE_API_URL=http://localhost:5000
VITE_SOCKET_URL=http://localhost:5000
# No token needed - uses free OpenStreetMap tiles!
```

**Start frontend**:
```bash
npm run dev
```

✅ Frontend should be running on `http://localhost:3000`

### Step 5: Test the App

1. Open browser to `http://localhost:3000`
2. Click "Sign up" and create an account
3. Click "Create New Trip"
4. Open another browser tab (incognito mode)
5. Sign up with a different account
6. Use the Trip ID to join the trip
7. Grant location permissions
8. Watch live locations update! 🎉

## 🔧 Troubleshooting

### Backend won't start
```bash
# Check if port 5000 is already in use
lsof -i :5000  # macOS/Linux
netstat -ano | findstr :5000  # Windows

# Kill the process or change PORT in .env
```

### Database connection error
```bash
# Make sure PostgreSQL is running
sudo service postgresql start  # Linux
brew services start postgresql  # macOS

# Verify your DATABASE_URL format
# postgresql://USERNAME:PASSWORD@HOST:PORT/DATABASE
```

### Redis connection error
```bash
# Start Redis
redis-server

# Or use Upstash (cloud Redis)
# Update REDIS_URL in .env with Upstash URL
```

### Map not showing
- Leaflet CSS should auto-load
- Check browser console for errors
- Verify internet connection (for OpenStreetMap tiles)

### Location not updating
- Grant location permissions in browser
- For HTTPS in production, geolocation API requires secure context
- Check browser console for geolocation errors

## 📦 Production Deployment

### Quick Deploy Options

**Backend**:
- Railway: https://railway.app
- Render: https://render.com
- Heroku: https://heroku.com

**Frontend**:
- Vercel: https://vercel.com
- Netlify: https://netlify.com

**Database**:
- Neon (PostgreSQL): https://neon.tech
- Supabase: https://supabase.com

**Redis**:
- Upstash: https://upstash.com

## 🎯 Next Steps

Once your app is running:

1. ✅ Test with multiple users
2. ✅ Try creating different trips
3. ✅ Check real-time location updates
4. ✅ Test route calculation
5. ✅ Customize the destination in Dashboard.jsx
6. ✅ Add more features from the roadmap!

## 💡 Tips

- Keep both backend and frontend terminals open
- Check browser console for frontend errors
- Check backend terminal for server logs
- Use Prisma Studio to view database: `npx prisma studio`
- Test with 2-3 browser tabs/windows for multiple users

## 📚 Documentation

- Detailed roadmap: See `ROADMAP.md`
- Full guide: See original markdown file
- API reference: Check `README.md`

---

Need help? Check the troubleshooting section or open an issue on GitHub!
