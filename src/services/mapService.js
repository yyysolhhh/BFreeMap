// 두 위경도 좌표 간의 거리 계산 (하버사인 공식 - 미터 단위)
export function getDistanceBetweenCoords(c1, c2) {
  const R = 6371e3; // 지구 반지름 (m)
  const phi1 = c1.lat * Math.PI / 180;
  const phi2 = c2.lat * Math.PI / 180;
  const deltaPhi = (c2.lat - c1.lat) * Math.PI / 180;
  const deltaLambda = (c2.lng - c1.lng) * Math.PI / 180;

  const a = Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
            Math.cos(phi1) * Math.cos(phi2) *
            Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

// 경로선과 장애물 간의 최소 거리 검사
export function checkPathObstacleCollision(path, obstacle) {
  let minDistance = Infinity;
  for (let i = 0; i < path.length - 1; i++) {
    const p1 = path[i];
    const p2 = path[i + 1];
    // 세그먼트를 5분할하여 가장 가까운 점의 거리를 근사
    for (let t = 0; t <= 1; t += 0.2) {
      const splitPt = {
        lat: p1.lat + (p2.lat - p1.lat) * t,
        lng: p1.lng + (p2.lng - p1.lng) * t
      };
      const dist = getDistanceBetweenCoords(splitPt, obstacle);
      if (dist < minDistance) minDistance = dist;
    }
  }
  return minDistance;
}

// OpenStreetMap Nominatim API 기반 지명 주소 검색 호출 (무료/공공용 fallback)
export function geocodeOSMAddress(query) {
  return new Promise(async (resolve, reject) => {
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
      
      if (!response.ok) {
        throw new Error("OSM Geocoding API response error");
      }
      const data = await response.json();
      if (data && data.length > 0) {
        resolve({
          lat: parseFloat(data[0].lat),
          lng: parseFloat(data[0].lon),
          displayName: data[0].display_name
        });
      } else {
        throw new Error(`주소 "${query}"에 해당하는 지점을 찾을 수 없습니다.`);
      }
    } catch (err) {
      reject(err);
    }
  });
}

// Google Geocoding API 기반 지명 주소 검색 호출 (실패 시 OSM Geocoding 자동 폴백)
export function geocodeAddress(query) {
  return new Promise((resolve, reject) => {
    if (typeof window.google === "undefined" || !window.google.maps || !window.google.maps.Geocoder) {
      // 구글 SDK가 없는 경우 OSM Nominatim으로 자동 대체 우회
      console.warn("구글 지도 Geocoder를 사용할 수 없어 OpenStreetMap Nominatim으로 자동 우회 탐색합니다.");
      geocodeOSMAddress(query).then(resolve).catch(reject);
      return;
    }
    const geocoder = new window.google.maps.Geocoder();
    const safeQuery = query.includes("서울") || query.includes("역") ? query : `서울 ${query}`;
    geocoder.geocode({ address: safeQuery }, (results, status) => {
      if (status === "OK" && results && results[0]) {
        const loc = results[0].geometry.location;
        resolve({
          lat: loc.lat(),
          lng: loc.lng(),
          displayName: results[0].formatted_address
        });
      } else {
        console.warn(`구글 Geocoder 검색 실패(${status}). OSM Nominatim으로 2차 폴백을 가동합니다.`);
        geocodeOSMAddress(query).then(resolve).catch(reject);
      }
    });
  });
}

// OpenStreetMap OSRM 기반 보행자(Walking) 경로 찾기 호출
export function fetchOSMRoute(waypoints) {
  return new Promise(async (resolve, reject) => {
    try {
      const coordStr = waypoints.map(wp => `${wp.lng},${wp.lat}`).join(';');
      const footUrl = `https://routing.openstreetmap.org/routed-foot/route/v1/walking/${coordStr}?overview=full&geometries=geojson&steps=true`;
      
      // OpenStreetMap foundation official free endpoints fallback
      let response;
      try {
        response = await fetch(`https://routing.openstreetmap.de/routed-foot/route/v1/walking/${coordStr}?overview=full&geometries=geojson&steps=true`);
        if (!response.ok) {
          throw new Error("OSM DE routing failed");
        }
      } catch (e) {
        response = await fetch(`https://router.project-osrm.org/route/v1/foot/${coordStr}?overview=full&geometries=geojson&steps=true`);
      }

      if (!response.ok) {
        throw new Error("OSM OSRM 라우팅 서버 통신 실패");
      }
      
      const data = await response.json();
      if (!data.routes || !data.routes[0]) {
        throw new Error("OSM 보행자 경로가 발견되지 않았습니다.");
      }
      
      let selectedRoute = data.routes[0];

      // [우회 방지 알고리즘] 출발지-목적지 간 직선거리 대비 보행 경로가 너무 크게 우회하는지 체크 (예: 신라호텔, 대학교 등 사유지 게이트 차단 태그 우회)
      if (waypoints.length >= 2) {
        const p1 = waypoints[0];
        const p2 = waypoints[waypoints.length - 1];
        
        // Haversine 직선 거리 계산 (미터 단위)
        const R = 6371000;
        const dLat = (p2.lat - p1.lat) * Math.PI / 180;
        const dLng = (p2.lng - p1.lng) * Math.PI / 180;
        const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                  Math.cos(p1.lat * Math.PI / 180) * Math.cos(p2.lat * Math.PI / 180) *
                  Math.sin(dLng / 2) * Math.sin(dLng / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        const straightDistance = R * c;

        const detourRatio = selectedRoute.distance / straightDistance;
        
        // 직선 거리가 1.5km 이하로 가까운 거리임에도 경로 거리가 직선 거리의 2.5배 이상 심하게 우회하는 경우
        if (straightDistance < 1500 && detourRatio > 2.5) {
          console.warn(`보행자 경로가 직선 거리(${Math.round(straightDistance)}m) 대비 지나치게 우회합니다(${Math.round(selectedRoute.distance)}m). 자동차 경로(routed-car) 탐색으로 최단 거리를 탐색합니다.`);
          try {
            let carResponse;
            try {
              carResponse = await fetch(`https://routing.openstreetmap.de/routed-car/route/v1/driving/${coordStr}?overview=full&geometries=geojson&steps=true`);
            } catch (carErr1) {
              carResponse = await fetch(`https://router.project-osrm.org/route/v1/car/${coordStr}?overview=full&geometries=geojson&steps=true`);
            }
            
            if (carResponse && carResponse.ok) {
              const carData = await carResponse.json();
              if (carData.routes && carData.routes[0]) {
                const carRoute = carData.routes[0];
                // 자동차 경로가 보행 경로보다 현저히 짧고 실용적인 진입로를 포함한 경우 대체
                if (carRoute.distance < selectedRoute.distance) {
                  console.log(`더 직관적이고 가까운 진입로 경로 발견 (${Math.round(carRoute.distance)}m). 경로를 교체합니다.`);
                  selectedRoute = carRoute;
                }
              }
            }
          } catch (carErr) {
            console.error("OSM 자동차 경로 우회 탐색 실패:", carErr);
          }
        }
      }
      
      const coords = selectedRoute.geometry.coordinates.map(pt => ({
        lat: pt[1],
        lng: pt[0]
      }));
      
      resolve({
        coordinates: coords,
        distance: Math.round(selectedRoute.distance),
        duration: Math.round(selectedRoute.duration / 60)
      });
    } catch (err) {
      reject(err);
    }
  });
}

// Google Directions API 기반 보행자(Walking) 경로 찾기 호출 (한국 지역 및 실패 시 OSM OSRM 자동 폴백)
export function fetchGoogleRoute(waypoints) {
  return new Promise((resolve, reject) => {
    if (typeof google === "undefined" || !google.maps || !google.maps.DirectionsService) {
      // 구글 SDK가 없는 경우 OSM OSRM으로 자동 대체 우회
      console.warn("구글 지도 DirectionsService가 준비되지 않아 OpenStreetMap OSRM으로 자동 우회 탐색합니다.");
      fetchOSMRoute(waypoints).then(resolve).catch(reject);
      return;
    }
    const directionsService = new google.maps.DirectionsService();
    const origin = waypoints[0];
    const destination = waypoints[waypoints.length - 1];
    const googleWaypoints = [];
    
    // 경유지 포맷팅
    for (let i = 1; i < waypoints.length - 1; i++) {
      googleWaypoints.push({
        location: new google.maps.LatLng(waypoints[i].lat, waypoints[i].lng),
        stopover: false
      });
    }

    const request = {
      origin: new google.maps.LatLng(origin.lat, origin.lng),
      destination: new google.maps.LatLng(destination.lat, destination.lng),
      waypoints: googleWaypoints,
      travelMode: google.maps.TravelMode.WALKING
    };

    directionsService.route(request, (result, status) => {
      if (status === "OK" && result && result.routes && result.routes[0]) {
        const route = result.routes[0];
        const legs = route.legs;
        const coordinates = [];
        let totalDistance = 0;
        let totalDuration = 0;
        
        legs.forEach(leg => {
          totalDistance += leg.distance.value;
          totalDuration += leg.duration.value;
          leg.steps.forEach(step => {
            step.path.forEach(latLng => {
              coordinates.push({
                lat: latLng.lat(),
                lng: latLng.lng()
              });
            });
          });
        });

        resolve({
          coordinates: coordinates,
          distance: Math.round(totalDistance),
          duration: Math.round(totalDuration / 60)
        });
      } else {
        // 한국 지도의 대표적인 ZERO_RESULTS 제약을 만난 경우 즉각 OSM OSRM으로 우회
        console.warn(`구글 DirectionsService 탐색 불가능 (상태: ${status}). OpenStreetMap OSRM으로 우회 라우팅을 가동합니다.`);
        fetchOSMRoute(waypoints).then(resolve).catch(reject);
      }
    });
  });
}

