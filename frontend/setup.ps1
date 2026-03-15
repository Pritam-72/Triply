# Setup script for frontend

Write-Host "🚀 Setting up Group Navigation Frontend..." -ForegroundColor Green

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
    Write-Host "   - Set your VITE_MAPBOX_TOKEN" -ForegroundColor Yellow
    Write-Host "   - Verify VITE_API_URL (default: http://localhost:5000)" -ForegroundColor Yellow
    Write-Host "   - Verify VITE_SOCKET_URL (default: http://localhost:5000)" -ForegroundColor Yellow
} else {
    Write-Host "`n✅ .env file already exists" -ForegroundColor Green
}

Write-Host "`n🎉 Frontend setup complete!" -ForegroundColor Green
Write-Host "`nTo start the development server, run:" -ForegroundColor Cyan
Write-Host "  npm run dev" -ForegroundColor White
Write-Host "`nMake sure the backend is running on port 5000!" -ForegroundColor Yellow
