import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Navigation, AlertCircle } from 'lucide-react';
import { DEMO_ROUTES } from '../constants/routes';
import { geocodeAddress, fetchGoogleRoute, checkPathObstacleCollision } from '../services/mapService';

export default function MapArea({
  mapsKey,
  currentRouteId,
  onChangeRouteId,
  profiles,
  reportedObstacles,
  onCustomRouteCreated,
  onMapLoaded
}) {
  const [startInput, setStartInput] = useState('신도림역 1번출구');
  const [endInput, setEndInput] = useState('디큐브시티');
  const [isSearching, setIsAnalyzing] = useState(false);
  const [mapType, setMapType] = useState('leaflet'); // 'google' | 'leaflet'

  const mapContainerRef = useRef(null);
  
  // Keep mutable references to maps objects for cleanup
  const googleMapRef = useRef(null);
  const googleNormalPolylineRef = useRef(null);
  const googleBypassPolylineRef = useRef(null);
  const googleMarkersRef = useRef([]);

  const leafletMapRef = useRef(null);
  const leafletNormalPolylineRef = useRef(null);
  const leafletBypassPolylineRef = useRef(null);
  const leafletMarkersRef = useRef([]);

  const routeData = DEMO_ROUTES[currentRouteId] || DEMO_ROUTES.route1;
  const showBypassOnly = profiles.wheelchair || profiles.noEscalator || profiles.stroller || profiles.lowVision;

  // ----------------------------------------------------
  // Dynamic Route stats calculations
  // ----------------------------------------------------
  const getRouteStats = () => {
    const normalText = routeData.stats.normal.split(' ')[0];
    let bypassText = routeData.stats.wheelchair;
    let bypassColor = 'var(--bypass-color)';

    if (profiles.wheelchair) {
      bypassText = routeData.stats.wheelchair;
      bypassColor = 'var(--bypass-color)';
    } else if (profiles.noEscalator) {
      bypassText = routeData.stats.noEscalator;
      bypassColor = 'var(--elevator-color)';
    } else if (profiles.stroller) {
      bypassText = routeData.stats.stroller;
      bypassColor = '#84cc16';
    } else if (profiles.lowVision) {
      bypassText = routeData.stats.lowVision;
      bypassColor = '#818cf8';
    }

    return {
      normalDist: normalText,
      bypassDist: bypassText.split(' ')[0],
      bypassColor
    };
  };

  const { normalDist, bypassDist, bypassColor } = getRouteStats();

  // ----------------------------------------------------
  // Resource Loaders
  // ----------------------------------------------------
  const loadLeafletResources = (callback) => {
    if (window.L) {
      callback();
      return;
    }
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    document.head.appendChild(link);

    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.onload = callback;
    script.onerror = () => {
      console.error("Leaflet 리소스 로드 실패. 지도를 표시할 수 없습니다.");
    };
    document.head.appendChild(script);
  };

  const loadGoogleMapsScript = (apiKey, callback) => {
    const existing = document.getElementById('google-maps-script');
    if (existing) existing.remove();

    window.initGoogleMapCallback = () => {
      callback();
    };

    const script = document.createElement('script');
    script.id = 'google-maps-script';
    script.src = `https://maps.googleapis.com/maps/api/js?v=weekly&key=${apiKey}&libraries=marker&callback=initGoogleMapCallback`;
    script.async = true;
    script.defer = true;
    script.onerror = () => {
      console.warn("Google Maps 로딩 실패. Leaflet 지도로 전환합니다.");
      loadLeafletResources(() => {
        setMapType('leaflet');
      });
    };
    document.head.appendChild(script);
  };

  // ----------------------------------------------------
  // Initial Map Mount and Key Switch
  // ----------------------------------------------------
  useEffect(() => {
    if (mapsKey) {
      setMapType('google');
      loadGoogleMapsScript(mapsKey, () => {
        initGoogleMap();
      });
    } else {
      setMapType('leaflet');
      loadLeafletResources(() => {
        initLeafletMap();
      });
    }

    return () => {
      // Clean up leaflet
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
    };
  }, [mapsKey]);

  // ----------------------------------------------------
  // Sync Layers on Change of Data/Route/Profiles
  // ----------------------------------------------------
  useEffect(() => {
    if (mapType === 'google' && googleMapRef.current) {
      renderGoogleRoutesAndMarkers();
    } else if (mapType === 'leaflet' && leafletMapRef.current) {
      renderLeafletRoutesAndMarkers();
    }
  }, [currentRouteId, profiles, reportedObstacles, mapType]);

  // ----------------------------------------------------
  // Google Map Inits & Renders
  // ----------------------------------------------------
  const initGoogleMap = () => {
    if (!mapContainerRef.current) return;
    mapContainerRef.current.innerHTML = '';

    const instance = new window.google.maps.Map(mapContainerRef.current, {
      center: routeData.center,
      zoom: routeData.zoom,
      mapId: "DEMO_MAP_ID",
      disableDefaultUI: true,
      zoomControl: true,
      styles: [
        { elementType: "geometry", stylers: [{ color: "#1d2c4d" }] },
        { elementType: "labels.text.string", stylers: [{ color: "#244376" }] },
        { elementType: "labels.text.fill", stylers: [{ color: "#746855" }] },
        { featureType: "administrative.locality", elementType: "labels.text.fill", stylers: [{ color: "#d59563" }] },
        { featureType: "poi", elementType: "labels.text.fill", stylers: [{ color: "#d59563" }] },
        { featureType: "poi.park", elementType: "geometry", stylers: [{ color: "#263c3f" }] },
        { featureType: "road", elementType: "geometry", stylers: [{ color: "#17263c" }] },
        { featureType: "road", elementType: "geometry.stroke", stylers: [{ color: "#21354e" }] },
        { featureType: "transit", elementType: "geometry", stylers: [{ color: "#2f3948" }] },
        { featureType: "water", elementType: "geometry", stylers: [{ color: "#0e1626" }] },
      ],
    });

    googleMapRef.current = instance;
    onMapLoaded(instance, 'google');
    renderGoogleRoutesAndMarkers();
  };

  const addGoogleLandmarkMarker = (land) => {
    let iconName = 'arrow-up-down';
    let pinBg = 'var(--elevator-color)';
    let pinGlow = 'var(--elevator-glow)';
    
    if (land.type === 'slope') {
      iconName = 'trending-up';
      pinBg = 'var(--bypass-color)';
      pinGlow = 'var(--bypass-glow)';
    } else if (land.type === 'crosswalk') {
      iconName = 'footprints';
      pinBg = 'var(--accent-color)';
      pinGlow = 'rgba(99, 102, 241, 0.25)';
    }

    const markerEl = document.createElement('div');
    markerEl.className = 'custom-pin';
    markerEl.style.background = pinBg;
    markerEl.style.border = '2px solid white';
    markerEl.style.boxShadow = `0 0 10px ${pinGlow}`;
    markerEl.innerHTML = `<i data-lucide="${iconName}" style="width:14px;height:14px"></i>`;

    const infoWindow = new window.google.maps.InfoWindow({
      content: `
        <div style="color:#ffffff; font-family:var(--font-family); background:#121826; padding:8px; border-radius:8px; border:1px solid rgba(255,255,255,0.08)">
          <h4 style="margin:0 0 4px 0; font-size:13px; color:#10b981; display:flex; align-items:center; gap:4px;">
            ${land.title}
          </h4>
          <p style="margin:0; font-size:11px; color:#9ca3af; line-height:1.4">${land.desc}</p>
          <span style="font-size:9px; color:var(--text-secondary); display:block; margin-top:4px;">구분: 무장애 편의 시설</span>
        </div>
      `,
    });

    const marker = new window.google.maps.marker.AdvancedMarkerElement({
      map: googleMapRef.current,
      position: { lat: land.lat, lng: land.lng },
      content: markerEl,
      title: land.title
    });

    marker.addListener('click', () => {
      infoWindow.open({
        anchor: marker,
        map: googleMapRef.current
      });
    });

    googleMarkersRef.current.push(marker);
  };

  const addGoogleObstacleMarker = (obs) => {
    const markerEl = document.createElement('div');
    const severityClass = obs.severity === 'high' ? 'pin-hazard' : 'pin-elevator';
    markerEl.className = `custom-pin ${severityClass}`;
    markerEl.innerHTML = `<i data-lucide="alert-triangle" style="width:14px;height:14px"></i>`;

    const infoWindow = new window.google.maps.InfoWindow({
      content: `
        <div style="color:#ffffff; font-family:var(--font-family); background:#121826; padding:8px; border-radius:8px; border:1px solid rgba(255,255,255,0.08)">
          <h4 style="margin:0 0 4px 0; font-size:13px; color:#ef4444;">${obs.title}</h4>
          <p style="margin:0; font-size:11px; color:#9ca3af; line-height:1.4">${obs.desc}</p>
          <span style="font-size:9px; color:#6366f1; font-weight:bold; display:block; margin-top:4px;">위험 등급: ${obs.severity.toUpperCase()}</span>
        </div>
      `,
    });

    const marker = new window.google.maps.marker.AdvancedMarkerElement({
      map: googleMapRef.current,
      position: { lat: obs.lat, lng: obs.lng },
      content: markerEl,
      title: obs.title
    });

    marker.addListener('click', () => {
      infoWindow.open({
        anchor: marker,
        map: googleMapRef.current
      });
    });

    googleMarkersRef.current.push(marker);
  };

  const renderGoogleRoutesAndMarkers = () => {
    const mapObj = googleMapRef.current;
    if (!mapObj) return;

    if (googleNormalPolylineRef.current) googleNormalPolylineRef.current.setMap(null);
    if (googleBypassPolylineRef.current) googleBypassPolylineRef.current.setMap(null);
    googleMarkersRef.current.forEach(m => m.setMap(null));
    googleMarkersRef.current = [];

    // 1. Normal path
    googleNormalPolylineRef.current = new window.google.maps.Polyline({
      path: routeData.normalPath,
      geodesic: true,
      strokeColor: "#ef4444",
      strokeOpacity: showBypassOnly ? 0.25 : 0.85,
      strokeWeight: 4,
    });
    googleNormalPolylineRef.current.setMap(mapObj);

    // 2. Bypass route and color mapping
    let activeBypassPath = routeData.wheelchairPath;
    let strokeColor = "#10b981";

    if (profiles.wheelchair) {
      activeBypassPath = routeData.wheelchairPath;
      strokeColor = "#10b981";
    } else if (profiles.noEscalator) {
      activeBypassPath = routeData.noEscalatorPath;
      strokeColor = "#06b6d4";
    } else if (profiles.stroller) {
      activeBypassPath = routeData.strollerPath;
      strokeColor = "#84cc16";
    } else if (profiles.lowVision) {
      activeBypassPath = routeData.lowVisionPath;
      strokeColor = "#818cf8";
    }

    googleBypassPolylineRef.current = new window.google.maps.Polyline({
      path: activeBypassPath,
      geodesic: true,
      strokeColor,
      strokeOpacity: showBypassOnly ? 0.95 : 0.35,
      strokeWeight: showBypassOnly ? 6 : 4,
    });
    googleBypassPolylineRef.current.setMap(mapObj);

    // Pan to center
    mapObj.setCenter(routeData.center);
    mapObj.setZoom(routeData.zoom);

    // Static obstacles
    routeData.obstacles.forEach(addGoogleObstacleMarker);

    // Reported obstacles
    reportedObstacles.forEach(addGoogleObstacleMarker);

    // Landmarks
    if (routeData.landmarks) {
      routeData.landmarks.forEach(addGoogleLandmarkMarker);
    }

    // Refresh lucide markers
    setTimeout(() => {
      window.lucide?.createIcons();
    }, 100);
  };

  // ----------------------------------------------------
  // Leaflet Inits & Renders
  // ----------------------------------------------------
  const initLeafletMap = () => {
    if (!mapContainerRef.current) return;
    mapContainerRef.current.innerHTML = '';

    const L = window.L;
    const instance = L.map(mapContainerRef.current).setView([routeData.center.lat, routeData.center.lng], routeData.zoom - 1);

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
      subdomains: 'abcd',
      maxZoom: 20
    }).addTo(instance);

    leafletMapRef.current = instance;
    onMapLoaded(instance, 'leaflet');
    renderLeafletRoutesAndMarkers();
  };

  const addLeafletLandmarkMarker = (land) => {
    const L = window.L;
    let iconName = 'arrow-up-down';
    let pinBg = 'var(--elevator-color)';
    let pinGlow = 'var(--elevator-glow)';
    
    if (land.type === 'slope') {
      iconName = 'trending-up';
      pinBg = 'var(--bypass-color)';
      pinGlow = 'var(--bypass-glow)';
    } else if (land.type === 'crosswalk') {
      iconName = 'footprints';
      pinBg = 'var(--accent-color)';
      pinGlow = 'rgba(99, 102, 241, 0.25)';
    }

    const iconMarkup = `
      <div class="custom-pin" style="background:${pinBg}; border:2px solid white; box-shadow: 0 0 10px ${pinGlow};">
        <i data-lucide="${iconName}" style="width:14px;height:14px"></i>
      </div>
    `;
    
    const customIcon = L.divIcon({
      html: iconMarkup,
      className: 'leaflet-custom-marker',
      iconSize: [32, 32],
      iconAnchor: [16, 16]
    });

    const marker = L.marker([land.lat, land.lng], { icon: customIcon }).addTo(leafletMapRef.current);
    
    marker.bindPopup(`
      <div style="color:#ffffff; font-family:var(--font-family); background:#121826; padding:8px; border-radius:8px; border:1px solid rgba(255,255,255,0.05)">
        <h4 style="margin:0 0 4px 0; font-size:13px; color:#10b981; display:flex; align-items:center; gap:4px;">
          ${land.title}
        </h4>
        <p style="margin:0; font-size:11px; color:#9ca3af; line-height:1.4">${land.desc}</p>
        <span style="font-size:9px; color:var(--text-secondary); display:block; margin-top:4px;">구분: 무장애 편의 시설</span>
      </div>
    `, { closeButton: false });

    leafletMarkersRef.current.push(marker);
  };

  const addLeafletObstacleMarker = (obs) => {
    const L = window.L;
    const severityClass = obs.severity === 'high' ? 'pin-hazard' : 'pin-elevator';
    const iconMarkup = `<div class="custom-pin ${severityClass}"><i data-lucide="alert-triangle" style="width:14px;height:14px"></i></div>`;
    
    const customIcon = L.divIcon({
      html: iconMarkup,
      className: 'leaflet-custom-marker',
      iconSize: [32, 32],
      iconAnchor: [16, 16]
    });

    const marker = L.marker([obs.lat, obs.lng], { icon: customIcon }).addTo(leafletMapRef.current);
    
    marker.bindPopup(`
      <div style="color:#ffffff; font-family:var(--font-family); background:#121826; padding:8px; border-radius:8px;">
        <h4 style="margin:0 0 4px 0; font-size:13px; color:#ef4444;">${obs.title}</h4>
        <p style="margin:0; font-size:11px; color:#9ca3af;">${obs.desc}</p>
        <span style="font-size:9px; color:#6366f1; font-weight:bold; display:block; margin-top:4px;">위험 등급: ${obs.severity.toUpperCase()}</span>
      </div>
    `, { closeButton: false });

    leafletMarkersRef.current.push(marker);
  };

  const renderLeafletRoutesAndMarkers = () => {
    const mapObj = leafletMapRef.current;
    if (!mapObj) return;

    if (leafletNormalPolylineRef.current) leafletNormalPolylineRef.current.remove();
    if (leafletBypassPolylineRef.current) leafletBypassPolylineRef.current.remove();
    leafletMarkersRef.current.forEach(m => m.remove());
    leafletMarkersRef.current = [];

    // 1. Normal path
    const normalCoords = routeData.normalPath.map(c => [c.lat, c.lng]);
    leafletNormalPolylineRef.current = window.L.polyline(normalCoords, {
      color: '#ef4444',
      weight: 4,
      opacity: showBypassOnly ? 0.25 : 0.85,
      dashArray: showBypassOnly ? '4, 4' : null
    }).addTo(mapObj);

    // 2. Bypass route
    let activeBypassPath = routeData.wheelchairPath;
    let bypassColor = '#10b981';
    
    if (profiles.wheelchair) {
      activeBypassPath = routeData.wheelchairPath;
      bypassColor = '#10b981';
    } else if (profiles.noEscalator) {
      activeBypassPath = routeData.noEscalatorPath;
      bypassColor = '#06b6d4';
    } else if (profiles.stroller) {
      activeBypassPath = routeData.strollerPath;
      bypassColor = '#84cc16';
    } else if (profiles.lowVision) {
      activeBypassPath = routeData.lowVisionPath;
      bypassColor = '#818cf8';
    }

    const bypassCoords = activeBypassPath.map(c => [c.lat, c.lng]);
    leafletBypassPolylineRef.current = window.L.polyline(bypassCoords, {
      color: bypassColor,
      weight: showBypassOnly ? 6 : 3,
      opacity: showBypassOnly ? 0.95 : 0.3,
      shadowColor: bypassColor,
      shadowBlur: 10
    }).addTo(mapObj);

    // Center view
    mapObj.setView([routeData.center.lat, routeData.center.lng], routeData.zoom);

    // Static obstacles
    routeData.obstacles.forEach(addLeafletObstacleMarker);

    // Reported obstacles
    reportedObstacles.forEach(addLeafletObstacleMarker);

    // Landmarks
    if (routeData.landmarks) {
      routeData.landmarks.forEach(addLeafletLandmarkMarker);
    }

    // Refresh icons
    setTimeout(() => {
      window.lucide?.createIcons();
    }, 100);
  };

  // ----------------------------------------------------
  // Path Search Logic
  // ----------------------------------------------------
  const handleFindPath = async () => {
    const sVal = startInput.trim();
    const eVal = endInput.trim();

    if (!sVal || !eVal) {
      alert("출발지와 도착지를 입력해 주세요.");
      return;
    }

    setIsAnalyzing(true);

    try {
      const startResult = await geocodeAddress(sVal);
      if (!startResult) {
        alert(`출발지 "${sVal}"을(를) 찾을 수 없습니다. 명칭을 확인해 주세요.`);
        return;
      }
      const endResult = await geocodeAddress(eVal);
      if (!endResult) {
        alert(`도착지 "${eVal}"을(를) 찾을 수 없습니다. 명칭을 확인해 주세요.`);
        return;
      }

      const normalRoute = await fetchGoogleRoute([startResult, endResult]);
      if (!normalRoute) {
        alert("출발지와 도착지 간의 보행 경로를 탐색할 수 없습니다.");
        return;
      }

      // Check obstacle collisions
      let allObstacles = [...routeData.obstacles, ...reportedObstacles];
      let collidedObstacles = [];
      allObstacles.forEach(obs => {
        const dist = checkPathObstacleCollision(normalRoute.coordinates, obs);
        if (dist < 100) {
          collidedObstacles.push(obs);
        }
      });

      // Calculate waypoint-based detours
      let wheelchairRoute = null;
      let noEscalatorRoute = null;
      let strollerRoute = null;
      let lowVisionRoute = null;

      if (collidedObstacles.length > 0) {
        console.log(`경로 상 충돌 장애물 감지됨 (${collidedObstacles.length}개). 구글 우회 재라우팅을 시도합니다.`);
        const mainObs = collidedObstacles[0];
        
        const wpWheelchair = { lat: mainObs.lat + 0.00035, lng: mainObs.lng + 0.00035 };
        wheelchairRoute = await fetchGoogleRoute([startResult, wpWheelchair, endResult]);

        const wpNoEsc = { lat: mainObs.lat + 0.00025, lng: mainObs.lng - 0.0003 };
        noEscalatorRoute = await fetchGoogleRoute([startResult, wpNoEsc, endResult]);

        const wpStroller = { lat: mainObs.lat - 0.00025, lng: mainObs.lng + 0.0003 };
        strollerRoute = await fetchGoogleRoute([startResult, wpStroller, endResult]);

        const wpLowVision = { lat: mainObs.lat - 0.0003, lng: mainObs.lng - 0.00025 };
        lowVisionRoute = await fetchGoogleRoute([startResult, wpLowVision, endResult]);
      }

      const latMid = (startResult.lat + endResult.lat) / 2;
      const lngMid = (startResult.lng + endResult.lng) / 2;

      // Jitter fallback
      if (!wheelchairRoute) {
        const wp = { lat: latMid + 0.00025, lng: lngMid + 0.00025 };
        wheelchairRoute = await fetchGoogleRoute([startResult, wp, endResult]) || normalRoute;
      }
      if (!noEscalatorRoute) {
        const wp = { lat: latMid + 0.00015, lng: lngMid - 0.00015 };
        noEscalatorRoute = await fetchGoogleRoute([startResult, wp, endResult]) || normalRoute;
      }
      if (!strollerRoute) {
        const wp = { lat: latMid - 0.0002, lng: lngMid + 0.0002 };
        strollerRoute = await fetchGoogleRoute([startResult, wp, endResult]) || normalRoute;
      }
      if (!lowVisionRoute) {
        const wp = { lat: latMid - 0.0002, lng: lngMid - 0.0002 };
        lowVisionRoute = await fetchGoogleRoute([startResult, wp, endResult]) || normalRoute;
      }

      const customData = {
        name: `[검색] ${sVal} ↔ ${eVal}`,
        center: { lat: latMid, lng: lngMid },
        zoom: 15,
        normalPath: normalRoute.coordinates,
        wheelchairPath: wheelchairRoute.coordinates,
        noEscalatorPath: noEscalatorRoute.coordinates,
        strollerPath: strollerRoute.coordinates,
        lowVisionPath: lowVisionRoute.coordinates,
        obstacles: collidedObstacles,
        landmarks: [
          { title: `출발지: ${sVal}`, lat: startResult.lat, lng: startResult.lng, type: "slope", desc: "검색 시작점" },
          { title: `도착지: ${eVal}`, lat: endResult.lat, lng: endResult.lng, type: "slope", desc: "검색 목적지" }
        ],
        stats: {
          normal: `${normalRoute.distance}m / 도보 ${normalRoute.duration}분`,
          wheelchair: `${wheelchairRoute.distance}m / 휠체어 ${wheelchairRoute.duration}분`,
          noEscalator: `${noEscalatorRoute.distance}m / 도보 ${noEscalatorRoute.duration}분`,
          stroller: `${strollerRoute.distance}m / 도보 ${strollerRoute.duration}분`,
          lowVision: `${lowVisionRoute.distance}m / 도보 ${lowVisionRoute.duration}분`
        }
      };

      onCustomRouteCreated(customData);

      // Autofit view bounds
      if (mapType === 'leaflet' && leafletMapRef.current) {
        const bounds = window.L.latLngBounds([
          [startResult.lat, startResult.lng],
          [endResult.lat, endResult.lng]
        ]);
        leafletMapRef.current.fitBounds(bounds, { padding: [50, 50] });
      } else if (mapType === 'google' && googleMapRef.current) {
        const bounds = new window.google.maps.LatLngBounds();
        bounds.extend(startResult);
        bounds.extend(endResult);
        googleMapRef.current.fitBounds(bounds, 50);
      }

    } catch (err) {
      alert("실시간 경로 탐색 실패: " + err.message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <section className="map-section">
      {/* 1. Map Search Panel */}
      <div className="map-controls">
        <div className="search-box-container">
          <div className="search-box-row">
            <div className="input-with-icon">
              <MapPin size={14} style={{ color: '#ef4444' }} />
              <input 
                type="text" 
                id="route-start" 
                placeholder="출발지 입력 (예: 신도림역)" 
                value={startInput}
                onChange={(e) => setStartInput(e.target.value)}
                disabled={mapType === 'leaflet'}
              />
            </div>
            <div className="input-with-icon">
              <Navigation size={14} style={{ color: '#10b981' }} />
              <input 
                type="text" 
                id="route-end" 
                placeholder="도착지 입력 (예: 신도림동 현대아파트)" 
                value={endInput}
                onChange={(e) => setEndInput(e.target.value)}
                disabled={mapType === 'leaflet'}
              />
            </div>
            <button 
              id="btn-find-path" 
              className="path-search-button"
              onClick={handleFindPath}
              disabled={mapType === 'leaflet' || isSearching}
            >
              {isSearching ? '검색 중...' : '경로 탐색'}
            </button>
          </div>
          <div className="search-box-presets">
            <span className="preset-label">데모 시나리오:</span>
            <select 
              id="route-selector"
              value={currentRouteId}
              onChange={(e) => onChangeRouteId(e.target.value)}
            >
              <option value="route1">경로 1: 신도림역 1번 출구 ↔ 테크노마트 주변 인도</option>
              <option value="route2">경로 2: 강남역 지하 대합실 ↔ 11번 출구 외부 인도</option>
              <option value="route3">경로 3: 홍대입구역 8번 출구 ↔ 걷고싶은거리 보행광장</option>
              {DEMO_ROUTES.custom && <option value="custom">{DEMO_ROUTES.custom.name}</option>}
            </select>
          </div>
        </div>
      </div>

      {/* 2. Google Maps Warning Banner */}
      {mapType === 'leaflet' && (
        <div id="google-api-warning" className="google-api-warning">
          <AlertCircle size={14} style={{ color: '#f59e0b', flexShrink: 0 }} />
          <span>
            Google Maps API Key 미등록 상태입니다. 지도 <strong>기본 데모 버전(Leaflet Fallback)</strong>으로 구동되며 실시간 출발지/도착지 도보 검색이 제한됩니다.
          </span>
        </div>
      )}

      {/* 3. The actual Map element */}
      <div id="map" className="map-canvas-container" ref={mapContainerRef}>
        <div className="map-placeholder">
          <div className="spinner"></div>
          <p>지도를 로딩하고 있습니다...</p>
        </div>
      </div>

      {/* 4. Active HUD Info statistics */}
      <div className="hud-panel">
        <div 
          className={`hud-tile ${!showBypassOnly ? 'active-bypass' : ''}`}
          style={{
            color: !showBypassOnly ? 'var(--normal-color)' : '',
            textShadow: !showBypassOnly ? '0 0 10px var(--normal-glow)' : '',
            opacity: !showBypassOnly ? 1 : 0.5
          }}
        >
          <span className="hud-title">일반 최단 보행 경로</span>
          <span className="hud-value">
            <span id="route-normal-dist">{normalDist}</span>m
          </span>
        </div>

        <div 
          className={`hud-tile ${showBypassOnly ? 'active-bypass' : ''}`}
          style={{
            color: showBypassOnly ? bypassColor : '',
            textShadow: showBypassOnly ? `0 0 10px ${bypassColor}40` : '',
            opacity: showBypassOnly ? 1 : 0.5
          }}
        >
          <span className="hud-title">AI 보행 약자 전용 우회 경로</span>
          <span className="hud-value">
            <span id="route-bypass-dist">{bypassDist}</span>m
          </span>
        </div>
      </div>
    </section>
  );
}
