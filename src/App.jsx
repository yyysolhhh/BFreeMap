import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import SidebarLeft from './components/SidebarLeft';
import MapArea from './components/MapArea';
import SidebarRight from './components/SidebarRight';
import SettingsModal from './components/SettingsModal';
import { DEMO_ROUTES } from './constants/routes';

const STORAGE_MAPS_KEY = 'bf_google_maps_api_key';
const STORAGE_GEMINI_KEY = 'bf_gemini_api_key';

export default function App() {
  const [mapsKey, setMapsKey] = useState('');
  const [geminiKey, setGeminiKey] = useState('');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const [currentRouteId, setCurrentRouteId] = useState('route1');
  const [profiles, setProfiles] = useState({
    wheelchair: false,
    noEscalator: false,
    stroller: false,
    lowVision: false
  });
  const [reportedObstacles, setReportedObstacles] = useState([]);
  
  // Track underlying map instance references for centering and panning
  const [mapObj, setMapObj] = useState({ instance: null, type: 'leaflet' });

  useEffect(() => {
    const initializeKeys = () => {
      // a) Load compile-time injected process.env keys or fallback to standard Vite env
      let finalMapsKey = (typeof process !== 'undefined' && process.env ? process.env.GOOGLE_MAPS_API_KEY : '') || import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
      let finalGeminiKey = (typeof process !== 'undefined' && process.env ? process.env.GEMINI_API_KEY : '') || import.meta.env.VITE_GEMINI_API_KEY || '';

      // b) Fallback to localStorage
      const storedMaps = localStorage.getItem(STORAGE_MAPS_KEY);
      const storedGemini = localStorage.getItem(STORAGE_GEMINI_KEY);
      if (storedMaps && !finalMapsKey) finalMapsKey = storedMaps;
      if (storedGemini && !finalGeminiKey) finalGeminiKey = storedGemini;

      // Update states
      setMapsKey(finalMapsKey);
      setGeminiKey(finalGeminiKey);
    };

    initializeKeys();
  }, []);

  // 2. Profile checkbox changed callback
  const handleProfileChange = (key, value) => {
    setProfiles((prev) => ({
      ...prev,
      [key]: value
    }));
  };

  // 3. Save developer configuration
  const handleSaveSettings = (newMapsKey, newGeminiKey) => {
    if (newMapsKey) {
      localStorage.setItem(STORAGE_MAPS_KEY, newMapsKey);
    } else {
      localStorage.removeItem(STORAGE_MAPS_KEY);
    }

    if (newGeminiKey) {
      localStorage.setItem(STORAGE_GEMINI_KEY, newGeminiKey);
    } else {
      localStorage.removeItem(STORAGE_GEMINI_KEY);
    }

    setMapsKey(newMapsKey);
    setGeminiKey(newGeminiKey);
    setIsSettingsOpen(false);

    // Refresh page to trigger clean reload of maps script with new key
    window.location.reload();
  };

  // 4. Custom route generated callback
  const handleCustomRouteCreated = (customRouteData) => {
    DEMO_ROUTES['custom'] = customRouteData;
    
    // Automatically turn on wheelchair & noEscalator profiles to reveal custom detour route
    setProfiles({
      wheelchair: true,
      noEscalator: true,
      stroller: false,
      lowVision: false
    });
    setCurrentRouteId('custom');
  };

  // 5. Dynamic Obstacle reporting callback
  const handleObstacleReported = (newObstacle, location) => {
    setReportedObstacles((prev) => [newObstacle, ...prev]);

    // Force wheelchair & noEscalator profiles to recalculate detours immediately
    setProfiles({
      wheelchair: true,
      noEscalator: true,
      stroller: false,
      lowVision: false
    });

    // Pan underlying map view to the reported GPS point
    const { instance, type } = mapObj;
    if (type === 'google' && instance) {
      instance.panTo(location);
    } else if (type === 'leaflet' && instance) {
      instance.panTo([location.lat, location.lng]);
    }
  };

  return (
    <div className="app-container">
      {/* Top Header */}
      <Header onOpenSettings={() => setIsSettingsOpen(true)} />

      {/* Main Multi-Sidebar Layout */}
      <main className="app-main">
        {/* Left Controls & Hazards uploading */}
        <SidebarLeft
          profiles={profiles}
          onProfileChange={handleProfileChange}
          currentRouteId={currentRouteId}
          reportedObstacles={reportedObstacles}
          onObstacleReported={handleObstacleReported}
          geminiApiKey={geminiKey}
          mapInstance={mapObj.instance}
          mapType={mapObj.type}
        />

        {/* Central interactive Map Area */}
        <MapArea
          mapsKey={mapsKey}
          currentRouteId={currentRouteId}
          onChangeRouteId={setCurrentRouteId}
          profiles={profiles}
          reportedObstacles={reportedObstacles}
          onCustomRouteCreated={handleCustomRouteCreated}
          onMapLoaded={(instance, type) => setMapObj({ instance, type })}
        />

        {/* Right Subway Elevator route steps */}
        <SidebarRight 
          currentRouteId={currentRouteId}
          profiles={profiles}
        />
      </main>

      {/* Compliance footer */}
      <footer className="app-footer">
        <p className="gmp-compliance-text">
          Usage of Google Maps Platform products and services may incur costs against your Google Cloud project billing account. 
          Google-sourced code snippets are provided 'as-is' under the Apache 2.0 License. 
          Use of this code is subject to the <a href="https://cloud.google.com/maps-platform/terms" target="_blank" rel="noopener noreferrer">Google Maps Platform Terms of Service</a>.
        </p>
      </footer>

      {/* Modal overlays */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onSave={handleSaveSettings}
        savedMapsKey={mapsKey}
        savedGeminiKey={geminiKey}
      />
    </div>
  );
}
