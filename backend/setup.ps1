# Setup script for backend

Write-Host "🚀 Setting up Group Navigation Backend..." -ForegroundColor Green

# Check if Node.js is installed
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "❌ Node.js is not installed. Please install Node.js v18+ from https://nodejs.org" -ForegroundColor Red
    exit 1
}

Write-Host "✅ Node.js version: $(node -v)" -ForegroundColor Green

# Install dependencies
Write-Host "`n📦 Installing dependencies..." -ForegroundColor Cyan
npm install

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Failed to install dependencies" -ForegroundColor Red
    exit 1
}

# Check if .env exists
if (-not (Test-Path .env)) {
    Write-Host "`n📝 Creating .env file from template..." -ForegroundColor Cyan
    Copy-Item .env.example .env
    Write-Host "⚠️  Please edit .env file with your actual credentials!" -ForegroundColor Yellow
    Write-Host "   - Set your DATABASE_URL" -ForegroundColor Yellow
    Write-Host "   - Set your JWT_SECRET" -ForegroundColor Yellow
    Write-Host "   - Set your REDIS_URL" -ForegroundColor Yellow
    Write-Host "   - Set your MAPBOX_TOKEN" -ForegroundColor Yellow
} else {
    Write-Host "`n✅ .env file already exists" -ForegroundColor Green
}

Write-Host "`n🗄️  Running database migrations..." -ForegroundColor Cyan
Write-Host "⚠️  Make sure PostgreSQL is running and DATABASE_URL is set correctly!" -ForegroundColor Yellow

$continue = Read-Host "`nPress Enter to continue with migrations (or Ctrl+C to cancel)"

npx prisma migrate dev --name init

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Database migrations completed" -ForegroundColor Green
} else {
    Write-Host "❌ Database migrations failed. Check your DATABASE_URL in .env" -ForegroundColor Red
}

Write-Host "`n🎉 Backend setup complete!" -ForegroundColor Green
Write-Host "`nTo start the backend server, run:" -ForegroundColor Cyan
Write-Host "  npm run dev" -ForegroundColor White
