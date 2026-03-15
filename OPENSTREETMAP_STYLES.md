# 🗺️ OpenStreetMap Tile Styles Guide

Your app uses OpenStreetMap tiles via Leaflet. Here are different styles you can use:

## Current Default Style

**OpenStreetMap Standard**
```jsx
<TileLayer
  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
/>
```
- Clean, clear street map
- Good for navigation
- Best overall readability

## Alternative Free Styles

### 1. Dark Mode (CartoDB Dark Matter)
Perfect for apps with dark themes or night mode.

```jsx
<TileLayer
  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
  url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
/>
```

**Preview:** Dark background, light street names  
**Best for:** Night mode, modern UI, less eye strain

### 2. Light/Positron (CartoDB)
Minimalist light theme with subtle details.

```jsx
<TileLayer
  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
  url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
/>
```

**Preview:** Very light, clean design  
**Best for:** Data visualization overlays

### 3. Voyager (CartoDB)
Balanced style with more visual details.

```jsx
<TileLayer
  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
  url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
/>
```

**Preview:** Colorful, detailed  
**Best for:** General purpose, tourism apps

### 4. Satellite Imagery (ESRI)
Real satellite/aerial imagery.

```jsx
<TileLayer
  attribution='Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
  url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
/>
```

**Preview:** Actual satellite photos  
**Best for:** Outdoor navigation, hiking apps

### 5. Terrain/Topographic (OpenTopoMap)
Shows elevation and terrain features.

```jsx
<TileLayer
  attribution='Map data: &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, <a href="http://viewfinderpanoramas.org">SRTM</a> | Map style: &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC-BY-SA</a>)'
  url="https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png"
/>
```

**Preview:** Hiking/topographic style with contour lines  
**Best for:** Outdoor activities, elevation awareness

### 6. Humanitarian (HOT Style)
Optimized for crisis/emergency response.

```jsx
<TileLayer
  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, Tiles style by <a href="https://www.hotosm.org/" target="_blank">Humanitarian OpenStreetMap Team</a> hosted by <a href="https://openstreetmap.fr/" target="_blank">OpenStreetMap France</a>'
  url="https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png"
/>
```

**Preview:** Clear labels, important features highlighted  
**Best for:** Emergency services, disaster response

### 7. Black & White
Simple monochrome style.

```jsx
<TileLayer
  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
  url="https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png"
/>
```

**Preview:** Grayscale, no labels  
**Best for:** Background for heavy data visualization

### 8. Watercolor (Stamen)
Artistic watercolor-style map.

```jsx
<TileLayer
  attribution='Map tiles by <a href="http://stamen.com">Stamen Design</a>, <a href="http://creativecommons.org/licenses/by/3.0">CC BY 3.0</a> &mdash; Map data &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  url="https://stamen-tiles-{s}.a.ssl.fastly.net/watercolor/{z}/{x}/{y}.jpg"
/>
```

**Preview:** Artistic, hand-painted look  
**Best for:** Unique aesthetic, less serious apps

## How to Change Styles

### Option 1: Direct Edit

Edit `frontend/src/components/Map.jsx`, find the `<TileLayer>` component and replace the `url` prop.

### Option 2: Dynamic Style Switcher

Add a style selector to your app:

```jsx
import { useState } from 'react';

const MAP_STYLES = {
  standard: {
    name: 'Standard',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors'
  },
  dark: {
    name: 'Dark Mode',
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap &copy; CARTO'
  },
  satellite: {
    name: 'Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri'
  }
};

export default function Map({ friends, myLocation, destination, route }) {
  const [mapStyle, setMapStyle] = useState('standard');
  const currentStyle = MAP_STYLES[mapStyle];

  return (
    <>
      {/* Style Selector */}
      <div style={{ position: 'absolute', top: 10, left: 10, zIndex: 1000 }}>
        <select 
          value={mapStyle} 
          onChange={(e) => setMapStyle(e.target.value)}
          style={{ padding: '8px', borderRadius: '4px' }}
        >
          {Object.entries(MAP_STYLES).map(([key, style]) => (
            <option key={key} value={key}>{style.name}</option>
          ))}
        </select>
      </div>

      <MapContainer center={[17.385, 78.486]} zoom={13} style={{ width: '100%', height: '100vh' }}>
        <TileLayer
          attribution={currentStyle.attribution}
          url={currentStyle.url}
        />
        {/* Rest of your map components */}
      </MapContainer>
    </>
  );
}
```

### Option 3: Theme-Based Auto Switch

Auto-switch between light and dark based on user's system theme:

```jsx
const [isDarkMode, setIsDarkMode] = useState(
  window.matchMedia('(prefers-color-scheme: dark)').matches
);

useEffect(() => {
  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  const handler = (e) => setIsDarkMode(e.matches);
  mediaQuery.addEventListener('change', handler);
  return () => mediaQuery.removeEventListener('change', handler);
}, []);

const tileUrl = isDarkMode
  ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
  : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
```

## Performance Considerations

### Tile Caching
Browsers automatically cache tiles. Consider:
- Tiles are cached by URL
- Users on slow connections benefit from caching
- Clearing cache re-downloads all tiles

### Rate Limiting

OpenStreetMap tile servers have usage policies:

**Requirements:**
- ✅ Valid HTTP User-Agent header
- ✅ Clear attribution on map
- ✅ Don't hammer servers (use caching)

**Limits (OSM Standard tiles):**
- Fair use for small/medium apps
- ~250k tile requests/day is acceptable
- For higher usage, consider:
  - Hosting your own tile server
  - Using commercial providers

### Best Practices

1. **Include Proper Attribution**
   ```jsx
   attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
   ```

2. **Set Appropriate Zoom Limits**
   ```jsx
   <MapContainer 
     minZoom={3}
     maxZoom={19}
     // ...
   />
   ```

3. **Use Tile Server Subdomains**
   ```
   https://{s}.tile.openstreetmap.org/
   // {s} rotates between a, b, c subdomains for parallel loading
   ```

## Self-Hosting Tiles (Advanced)

For production apps with high traffic, consider self-hosting:

### Option 1: OpenMapTiles
- Docker-based tile server
- Host your own OSM tiles
- Full control, no rate limits

### Option 2: Tileserver GL
```bash
docker run -d -p 8080:8080 -v $(pwd)/data:/data maptiler/tileserver-gl
```

### Option 3: Tegola
- Go-based tile server
- Works with PostGIS database
- Good for custom data

## Recommended Styles by Use Case

| Use Case | Recommended Style | Why |
|----------|------------------|-----|
| General Navigation | OSM Standard | Clear, familiar, detailed |
| Night Driving | CartoDB Dark | Easier on eyes at night |
| Hiking/Outdoor | OpenTopoMap | Shows terrain & elevation |
| Emergency Response | HOT Humanitarian | Optimized for crisis info |
| Data Visualization | CartoDB Positron | Subtle, doesn't compete with data |
| Unique Aesthetic | Stamen Watercolor | Artistic, memorable |

## Testing Different Styles

Try out all providers at:
- **Leaflet Provider Preview**: https://leaflet-extras.github.io/leaflet-providers/preview/
- Interactive preview of 100+ tile providers

## Current Implementation

Your app (`frontend/src/components/Map.jsx`) uses:
- **OSM Standard tiles** - Best general-purpose choice
- **Free & unlimited** - No API key needed
- **Reliable** - CDN-backed, fast loading

## Need Help?

- **OSM Tile Usage Policy**: https://operations.osmfoundation.org/policies/tiles/
- **Leaflet Providers**: https://github.com/leaflet-extras/leaflet-providers
- **OpenStreetMap Wiki**: https://wiki.openstreetmap.org/wiki/Tiles

---

**Current Status:** ✅ Your app is using OpenStreetMap Standard tiles (best default choice!)
