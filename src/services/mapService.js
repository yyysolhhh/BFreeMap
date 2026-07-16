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

// Google Geocoding API 기반 지명 주소 검색 호출
export function geocodeAddress(query) {
  return new Promise((resolve, reject) => {
    if (typeof google === "undefined" || !google.maps || !google.maps.Geocoder) {
      reject(new Error("구글 지도 SDK가 활성화되지 않았습니다."));
      return;
    }
    const geocoder = new google.maps.Geocoder();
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
        reject(new Error("구글 주소 변환에 실패했습니다. (상태: " + status + ")"));
      }
    });
  });
}

// Google Directions API 기반 보행자(Walking) 경로 찾기 호출
// 일반 차량 엔진 대신 도보(WALKING) 모드를 활용하여 일방통행 제한이 없고 인도망과 계단을 반영한 최단거리 탐색
export function fetchGoogleRoute(waypoints) {
  return new Promise((resolve, reject) => {
    if (typeof google === "undefined" || !google.maps || !google.maps.DirectionsService) {
      reject(new Error("구글 지도 SDK가 활성화되지 않았습니다."));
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
        reject(new Error("구글 경로 검색 실패. (상태: " + status + ")"));
      }
    });
  });
}
