import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Navigation, AlertCircle, GripVertical } from 'lucide-react';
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

  const [startSuggestions, setStartSuggestions] = useState([]);
  const [endSuggestions, setEndSuggestions] = useState([]);
  const [showStartDropdown, setShowStartDropdown] = useState(false);
  const [showEndDropdown, setShowEndDropdown] = useState(false);

  const [startCoords, setStartCoords] = useState(null);
  const [endCoords, setEndCoords] = useState(null);
  const debounceTimeoutRef = useRef(null);

  // 드래그 가능한 경로탐색 박스 위치 상태 및 Refs
  const [boxPos, setBoxPos] = useState({ x: 20, y: 20 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const boxStartPosRef = useRef({ x: 20, y: 20 });

  const handleDragStart = (clientX, clientY) => {
    setIsDragging(true);
    dragStartRef.current = { x: clientX, y: clientY };
    boxStartPosRef.current = { ...boxPos };
  };

  const handleMouseDown = (e) => {
    if (e.button !== 0) return; // Left click only
    handleDragStart(e.clientX, e.clientY);
    e.preventDefault();
  };

  const handleTouchStart = (e) => {
    if (e.touches.length === 1) {
      handleDragStart(e.touches[0].clientX, e.touches[0].clientY);
    }
  };

  useEffect(() => {
    const handleMove = (clientX, clientY) => {
      if (!isDragging) return;
      const dx = clientX - dragStartRef.current.x;
      const dy = clientY - dragStartRef.current.y;
      
      let newX = boxStartPosRef.current.x + dx;
      let newY = boxStartPosRef.current.y + dy;

      // 지도 컨테이너 범위 내에서 드래그 오버하지 않게 바운더리 한계 설정
      const mapContainer = mapContainerRef.current;
      if (mapContainer) {
        const rect = mapContainer.getBoundingClientRect();
        // 600px is the max-width, let's keep a robust bound
        newX = Math.max(10, Math.min(rect.width - 250, newX));
        newY = Math.max(10, Math.min(rect.height - 80, newY));
      }

      setBoxPos({ x: newX, y: newY });
    };

    const handleMouseMove = (e) => {
      handleMove(e.clientX, e.clientY);
    };

    const handleTouchMove = (e) => {
      if (e.touches.length === 1) {
        handleMove(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    const handleDragEnd = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove, { passive: true });
      document.addEventListener('mouseup', handleDragEnd);
      document.addEventListener('touchmove', handleTouchMove, { passive: true });
      document.addEventListener('touchend', handleDragEnd);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleDragEnd);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleDragEnd);
    };
  }, [isDragging]);

  // Click outside to close suggestion dropdowns
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (!e.target.closest('#route-start') && !e.target.closest('.autocomplete-dropdown')) {
        setShowStartDropdown(false);
      }
      if (!e.target.closest('#route-end') && !e.target.closest('.autocomplete-dropdown')) {
        setShowEndDropdown(false);
      }
    };
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, []);

  // 데모 시나리오 선택 시 검색창 입력박스 텍스트도 동기화 연동
  useEffect(() => {
    let startVal = '';
    let endVal = '';
    
    if (currentRouteId === 'route1') {
      startVal = '신도림역 1번출구';
      endVal = '디큐브시티';
    } else if (currentRouteId === 'route2') {
      startVal = '강남역 11번출구';
      endVal = '역삼역 방향 보도';
    } else if (currentRouteId === 'route3') {
      startVal = '홍대입구역 8번출구';
      endVal = '연남동 경의선 숲길 초입';
    } else if (currentRouteId === 'route4') {
      startVal = '동대입구역 5번출구';
      endVal = '신라호텔';
    } else if (currentRouteId === 'custom' && DEMO_ROUTES.custom) {
      startVal = DEMO_ROUTES.custom.startName || '커스텀 출발지';
      endVal = DEMO_ROUTES.custom.endName || '커스텀 도착지';
    }

    if (startVal) setStartInput(startVal);
    if (endVal) setEndInput(endVal);
  }, [currentRouteId]);

  // Fetch Autocomplete Suggestions from Google Places primarily, falling back to OSM Nominatim
  const fetchSuggestions = async (query, type) => {
    if (!query || query.trim().length < 2) {
      if (type === 'start') {
        setStartSuggestions([]);
        setShowStartDropdown(false);
      } else {
        setEndSuggestions([]);
        setShowEndDropdown(false);
      }
      return;
    }

    // Google Places Autocomplete (우선순위 1순위: CORS 에러가 없고 한국 지역 장소 검색 완벽 지원)
    if (window.google && window.google.maps && window.google.maps.places) {
      try {
        const service = new window.google.maps.places.AutocompleteService();
        const safeQuery = query.includes("서울") || query.includes("역") ? query : `서울 ${query}`;
        service.getPlacePredictions({
          input: safeQuery,
          componentRestrictions: { country: 'kr' }
        }, (predictions, status) => {
          if (status === window.google.maps.places.PlacesServiceStatus.OK && predictions) {
            const formatted = predictions.map(p => ({
              name: p.structured_formatting.main_text,
              address: p.structured_formatting.secondary_text || p.description,
              fullName: p.description,
              placeId: p.place_id
            }));
            if (type === 'start') {
              setStartSuggestions(formatted);
              setShowStartDropdown(true);
            } else {
              setEndSuggestions(formatted);
              setShowEndDropdown(true);
            }
          } else {
            fetchOSMSuggestions(query, type);
          }
        });
        return;
      } catch (err) {
        console.warn("구글 플레이스 자동완성 오류, OSM Nominatim으로 대체 우회합니다:", err);
      }
    }

    fetchOSMSuggestions(query, type);
  };

  const fetchOSMSuggestions = async (query, type) => {
    try {
      const safeQuery = query.includes("서울") || query.includes("역") ? query : `서울 ${query}`;
      
      // 로컬 개발 환경(Vite Proxy) 우선 지원하여 CORS 및 429 에러 완벽 예방
      let url = `/api/nominatim/search?q=${encodeURIComponent(safeQuery)}&format=json&countrycodes=kr&limit=5&accept-language=ko`;
      
      let response;
      try {
        response = await fetch(url);
        if (!response.ok) {
          throw new Error("Proxy fetch failed");
        }
      } catch (err) {
        // 프록시 경로를 사용할 수 없는 경우(예: 배포 환경) 직접 호출로 폴백
        const directUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(safeQuery)}&format=json&countrycodes=kr&limit=5&accept-language=ko`;
        response = await fetch(directUrl);
      }

      if (response.ok) {
        const data = await response.json();
        const formatted = data.map(item => {
          const parts = item.display_name.split(', ');
          const name = parts[0];
          const address = parts.slice(1, 4).join(', ');
          return {
            name: name,
            address: address || item.display_name,
            fullName: item.display_name,
            lat: parseFloat(item.lat),
            lng: parseFloat(item.lon)
          };
        });

        if (type === 'start') {
          setStartSuggestions(formatted);
          setShowStartDropdown(true);
        } else {
          setEndSuggestions(formatted);
          setShowEndDropdown(true);
        }
      }
    } catch (err) {
      console.error("Failed to fetch OSM suggestions:", err);
    }
  };

  const handleInputKeyDown = (e, type) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const val = type === 'start' ? startInput : endInput;
      fetchSuggestions(val, type);
    }
  };

  const handleStartInputChange = (val) => {
    setStartInput(val);
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }
    if (!val || val.trim().length < 2) {
      setStartSuggestions([]);
      setShowStartDropdown(false);
      return;
    }
    debounceTimeoutRef.current = setTimeout(() => {
      fetchSuggestions(val, 'start');
    }, 350);
  };

  const handleEndInputChange = (val) => {
    setEndInput(val);
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }
    if (!val || val.trim().length < 2) {
      setEndSuggestions([]);
      setShowEndDropdown(false);
      return;
    }
    debounceTimeoutRef.current = setTimeout(() => {
      fetchSuggestions(val, 'end');
    }, 350);
  };

  const handleSelectSuggestion = (suggestion, type) => {
    if (type === 'start') {
      setStartInput(suggestion.name);
      setStartSuggestions([]);
      setShowStartDropdown(false);
      if (suggestion.lat && suggestion.lng) {
        setStartCoords({ lat: suggestion.lat, lng: suggestion.lng, name: suggestion.name });
      } else if (suggestion.placeId && window.google && window.google.maps) {
        const geocoder = new window.google.maps.Geocoder();
        geocoder.geocode({ placeId: suggestion.placeId }, (results, status) => {
          if (status === 'OK' && results && results[0]) {
            const loc = results[0].geometry.location;
            setStartCoords({ lat: loc.lat(), lng: loc.lng(), name: suggestion.name });
          }
        });
      }
    } else {
      setEndInput(suggestion.name);
      setEndSuggestions([]);
      setShowEndDropdown(false);
      if (suggestion.lat && suggestion.lng) {
        setEndCoords({ lat: suggestion.lat, lng: suggestion.lng, name: suggestion.name });
      } else if (suggestion.placeId && window.google && window.google.maps) {
        const geocoder = new window.google.maps.Geocoder();
        geocoder.geocode({ placeId: suggestion.placeId }, (results, status) => {
          if (status === 'OK' && results && results[0]) {
            const loc = results[0].geometry.location;
            setEndCoords({ lat: loc.lat(), lng: loc.lng(), name: suggestion.name });
          }
        });
      }
    }
  };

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
    // Strip trailing 'm' if present to prevent double 'mm' unit suffixing in UI
    const normalText = routeData.stats.normal.split(' ')[0].replace(/m$/, '');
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

    const bypassVal = bypassText.split(' ')[0].replace(/m$/, '');

    return {
      normalDist: normalText,
      bypassDist: bypassVal,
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
    // 만약 이미 구글 맵 객체가 글로벌하게 로드되어 있다면 중복 로드하지 않고 바로 콜백 실행
    if (window.google && window.google.maps) {
      callback();
      return;
    }

    const existing = document.getElementById('google-maps-script');
    if (existing) {
      // 이미 스크립트가 DOM에 있다면 새로운 스크립트를 중복해서 넣지 않고 콜백 핸들러만 등록
      window.initGoogleMapCallback = () => {
        callback();
      };
      return;
    }

    window.initGoogleMapCallback = () => {
      callback();
    };

    const script = document.createElement('script');
    script.id = 'google-maps-script';
    script.src = `https://maps.googleapis.com/maps/api/js?v=weekly&key=${apiKey}&libraries=marker,places&callback=initGoogleMapCallback`;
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
      let startResult = (startCoords && startCoords.name === sVal) ? startCoords : null;
      if (!startResult) {
        startResult = await geocodeAddress(sVal);
      }
      if (!startResult) {
        alert(`출발지 "${sVal}"을(를) 찾을 수 없습니다. 명칭을 확인해 주세요.`);
        return;
      }

      let endResult = (endCoords && endCoords.name === eVal) ? endCoords : null;
      if (!endResult) {
        endResult = await geocodeAddress(eVal);
      }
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
      {/* 1. Map Search Panel (Draggable absolute overlay) */}
      <div 
        className="search-box-container"
        style={{
          left: `${boxPos.x}px`,
          top: `${boxPos.y}px`,
          cursor: isDragging ? 'grabbing' : 'default'
        }}
      >
        <div className="search-box-row">
          {/* 드래그를 위한 핸들 그립 */}
          <div 
            className="drag-handle" 
            onMouseDown={handleMouseDown}
            onTouchStart={handleTouchStart}
            style={{
              cursor: 'grab',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0 6px 0 0',
              color: 'var(--text-secondary)',
              opacity: isDragging ? 1 : 0.6,
              transition: 'opacity 0.2s',
              touchAction: 'none'
            }}
            title="드래그하여 위치 이동"
          >
            <GripVertical size={16} />
          </div>

          <div className="input-with-icon">
            <MapPin size={14} style={{ color: '#ef4444' }} />
            <input 
              type="text" 
              id="route-start" 
              placeholder="출발지 입력 (예: 신도림역)" 
              value={startInput}
              onChange={(e) => handleStartInputChange(e.target.value)}
              onKeyDown={(e) => handleInputKeyDown(e, 'start')}
              disabled={isSearching}
            />
            
            {/* Start Input Suggestions Dropdown */}
            {showStartDropdown && startSuggestions.length > 0 && (
              <div className="autocomplete-dropdown">
                {startSuggestions.map((suggestion, index) => (
                  <div 
                    key={`start-suggest-${index}`} 
                    className="autocomplete-item"
                    onClick={() => handleSelectSuggestion(suggestion, 'start')}
                  >
                    <span className="autocomplete-name">{suggestion.name}</span>
                    <span className="autocomplete-address">{suggestion.address}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          <div className="input-with-icon">
            <Navigation size={14} style={{ color: '#10b981' }} />
            <input 
              type="text" 
              id="route-end" 
              placeholder="도착지 입력 (예: 디큐브시티)" 
              value={endInput}
              onChange={(e) => handleEndInputChange(e.target.value)}
              onKeyDown={(e) => handleInputKeyDown(e, 'end')}
              disabled={isSearching}
            />
            
            {/* End Input Suggestions Dropdown */}
            {showEndDropdown && endSuggestions.length > 0 && (
              <div className="autocomplete-dropdown">
                {endSuggestions.map((suggestion, index) => (
                  <div 
                    key={`end-suggest-${index}`} 
                    className="autocomplete-item"
                    onClick={() => handleSelectSuggestion(suggestion, 'end')}
                  >
                    <span className="autocomplete-name">{suggestion.name}</span>
                    <span className="autocomplete-address">{suggestion.address}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          <button 
            id="btn-find-path" 
            className="path-search-button"
            onClick={handleFindPath}
            disabled={isSearching}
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
            <option value="route4">경로 4: 동대입구역 5번 출구 ↔ 신라호텔 로비 (우회로 자동 단축 검증)</option>
            {DEMO_ROUTES.custom && <option value="custom">{DEMO_ROUTES.custom.name}</option>}
          </select>
        </div>
      </div>

      {/* 2. Google Maps Warning Banner */}
      {mapType === 'leaflet' && (
        <div id="google-api-warning" className="google-api-warning">
          <AlertCircle size={14} style={{ color: '#f59e0b', flexShrink: 0 }} />
          <span>
            구글 지도 API 키가 미등록되어 <strong>OpenStreetMap 오픈소스 지도</strong>로 안전 로드되었습니다. 실시간 장소 자동완성 및 보행로 길찾기 기능이 정상 제공됩니다!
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
