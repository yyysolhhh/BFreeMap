// Barrier-Free Navigation Web App Logic

// 로컬 스토리지 키
const STORAGE_MAPS_KEY = 'bf_google_maps_api_key';
const STORAGE_GEMINI_KEY = 'bf_gemini_api_key';

// 전역 변수
let map = null;
let googleMapInstance = null;
let leafletMapInstance = null;
let mapType = 'leaflet'; // 'google' or 'leaflet'
let currentRouteId = 'route1';

// 데모용 정적 경로 데이터 (신도림역 & 강남역)
const DEMO_ROUTES = {
  route1: {
    name: "신도림역 1번 출구 ↔ 테크노마트 주변 인도",
    center: { lat: 37.5081, lng: 126.8905 },
    zoom: 18,
    normalPath: [
      { lat: 37.508823, lng: 126.891244 }, // 신도림역 1번 출구
      { lat: 37.508510, lng: 126.890900 },
      { lat: 37.508100, lng: 126.890450 }, // 계단 구간 (휠체어 진입 불가)
      { lat: 37.507620, lng: 126.889980 },
      { lat: 37.507421, lng: 126.889751 }  // 목적지
    ],
    // 1) 휠체어 우회로: 계단을 피하고 저경사 경사로와 서측 인도 우회
    wheelchairPath: [
      { lat: 37.508823, lng: 126.891244 },
      { lat: 37.508950, lng: 126.890700 }, // 엘리베이터
      { lat: 37.508600, lng: 126.890300 }, // 경사로
      { lat: 37.508100, lng: 126.889800 }, // 신호등
      { lat: 37.507700, lng: 126.889400 },
      { lat: 37.507421, lng: 126.889751 }
    ],
    // 2) 에스컬레이터 불가 우회로: 역사 내부 승강기 연계 및 직선 인도 우선
    noEscalatorPath: [
      { lat: 37.508823, lng: 126.891244 },
      { lat: 37.508750, lng: 126.890950 },
      { lat: 37.508500, lng: 126.890500 },
      { lat: 37.508000, lng: 126.890000 },
      { lat: 37.507500, lng: 126.889600 },
      { lat: 37.507421, lng: 126.889751 }
    ],
    // 3) 유모차 동반 우회로: 폭이 넓고 보도블록 파손이 없는 우측 평탄 우회
    strollerPath: [
      { lat: 37.508823, lng: 126.891244 },
      { lat: 37.508400, lng: 126.891300 }, // 평탄 인도
      { lat: 37.508000, lng: 126.890900 },
      { lat: 37.507700, lng: 126.890500 },
      { lat: 37.507421, lng: 126.889751 }
    ],
    // 4) 시각장애 가이드로: 복잡한 광장을 생략하고 유도 블록이 정렬된 서쪽 직진 대로변 중심
    lowVisionPath: [
      { lat: 37.508823, lng: 126.891244 },
      { lat: 37.508950, lng: 126.890700 }, // 엘리베이터 앞 횡단 유도블록
      { lat: 37.508500, lng: 126.890100 },
      { lat: 37.507900, lng: 126.889500 }, // 음향신호 교차로
      { lat: 37.507421, lng: 126.889751 }
    ],
    obstacles: [
      {
        id: "obs_sindorim_stairs",
        title: "중앙 보행 광장 계단 (단차 1.5m)",
        lat: 37.508100,
        lng: 126.890450,
        severity: "high",
        desc: "에스컬레이터 미설치 및 경사로 유실로 휠체어/유모차 통행 완전 불가능."
      },
      {
        id: "obs_sindorim_road",
        title: "테크노마트 앞 보도블록 유실",
        lat: 37.507620,
        lng: 126.889980,
        severity: "medium",
        desc: "공사로 인해 임시 부직포 포장. 휠체어 진동 유발 및 수동 휠체어 바퀴 빠짐 우려."
      }
    ],
    landmarks: [
      {
        title: "신도림역 1번출구 지상 엘리베이터(7호기)",
        lat: 37.508950,
        lng: 126.890700,
        type: "elevator",
        desc: "대합실(B1F)에서 광장(1F)으로 이동 가능한 무장애 수직 이동 수단."
      },
      {
        title: "테크노마트 광장 진입 완만 경사로",
        lat: 37.508600,
        lng: 126.890300,
        type: "slope",
        desc: "턱이 낮춰진 휠체어/유모차 전용 우회 경사 통로."
      },
      {
        title: "음향신호기 작동 보행 신호등",
        lat: 37.508100,
        lng: 126.889800,
        type: "crosswalk",
        desc: "시각장애인 보조기가 결합되어 소리로 통행 시점을 가이드하는 안전 횡단보도."
      }
    ],
    stats: { 
      normal: "320m / 도보 5분", 
      wheelchair: "450m / 휠체어 7분",
      noEscalator: "380m / 도보 5분",
      stroller: "410m / 도보 6분",
      lowVision: "460m / 도보 7분"
    }
  },
  route2: {
    name: "강남역 11번 출구 ↔ 역삼역 방향 보도",
    center: { lat: 37.4987, lng: 127.0292 },
    zoom: 18,
    normalPath: [
      { lat: 37.498085, lng: 127.027978 }, // 강남역 11번 출구
      { lat: 37.498450, lng: 127.028800 },
      { lat: 37.498800, lng: 127.029600 }, // 진입 차단봉 구간 (휠체어 통과 불가)
      { lat: 37.499312, lng: 127.030465 }  // 목적지
    ],
    // 1) 휠체어 우회로: 강남역 엘리베이터 및 후방 광장 완만 경로 경유
    wheelchairPath: [
      { lat: 37.498085, lng: 127.027978 },
      { lat: 37.498000, lng: 127.028200 }, // 엘리베이터
      { lat: 37.498500, lng: 127.029200 }, // 경사 턱
      { lat: 37.499000, lng: 127.030100 },
      { lat: 37.499312, lng: 127.030465 }
    ],
    // 2) 에스컬레이터 불가 우회로: 내부 동선 최단 엘리베이터 연계 궤적
    noEscalatorPath: [
      { lat: 37.498085, lng: 127.027978 },
      { lat: 37.498200, lng: 127.028400 },
      { lat: 37.498600, lng: 127.029100 },
      { lat: 37.499100, lng: 127.030000 },
      { lat: 37.499312, lng: 127.030465 }
    ],
    // 3) 유모차 우회로: 뉴발란스 앞 넓고 평탄한 대형 보도 우회
    strollerPath: [
      { lat: 37.498085, lng: 127.027978 },
      { lat: 37.498100, lng: 127.028500 },
      { lat: 37.498800, lng: 127.029000 },
      { lat: 37.499200, lng: 127.030000 },
      { lat: 37.499312, lng: 127.030465 }
    ],
    // 4) 시각장애 우회로: 큰 사거리 횡단보도 음향 신호기 연동 중심
    lowVisionPath: [
      { lat: 37.498085, lng: 127.027978 },
      { lat: 37.498000, lng: 127.028200 },
      { lat: 37.498400, lng: 127.029000 },
      { lat: 37.499000, lng: 127.030100 }, // 음향신호
      { lat: 37.499312, lng: 127.030465 }
    ],
    obstacles: [
      {
        id: "obs_gangnam_pole",
        title: "인도 규격 미달 차량 진입 방지봉 (볼라드)",
        lat: 37.498800,
        span: 70,
        lng: 127.029600,
        severity: "high",
        desc: "볼라드 간격이 70cm 이하로 협소하여 전동 휠체어 및 유모차 진입 차단됨."
      }
    ],
    landmarks: [
      {
        title: "강남역 11-12번 출구 사이 엘리베이터(지상행)",
        lat: 37.498000,
        lng: 127.028200,
        type: "elevator",
        desc: "계단 없이 지하상가 대합실에서 지상 인도로 수직 연결해주는 필수 승강기."
      },
      {
        title: "보도 턱낮춤 및 평탄화 구역",
        lat: 37.498500,
        lng: 127.029200,
        type: "slope",
        desc: "유모차와 휠체어가 부드럽게 진입 가능한 도로 턱낮춤 적용 지점."
      },
      {
        title: "음향신호 보행 횡단로 (점자 블록 연계)",
        lat: 37.499000,
        lng: 127.030100,
        type: "crosswalk",
        desc: "안전 점자 유도 보도 블록이 설치된 신호 횡단구간."
      }
    ],
    stats: { 
      normal: "280m / 도보 4분", 
      wheelchair: "390m / 휠체어 6분",
      noEscalator: "320m / 도보 4분",
      stroller: "350m / 도보 5분",
      lowVision: "410m / 도보 6분"
    }
  },
  route3: {
    name: "홍대입구역 8번 출구 ↔ 연남동 경의선 숲길 초입",
    center: { lat: 37.5575, lng: 126.9244 },
    zoom: 18,
    normalPath: [
      { lat: 37.557111, lng: 126.924150 }, // 홍대입구역 8번 출구
      { lat: 37.557350, lng: 126.924300 },
      { lat: 37.557600, lng: 126.924600 }, // 철도 부지 가설 육교 계단 (진입 완전 불가)
      { lat: 37.558000, lng: 126.924200 }  // 연트럴파크 초입 목적지
    ],
    // 1) 휠체어 우회로: 역사 연결 지상 엘리베이터 및 대로변 우회 경사 인근 궤적
    wheelchairPath: [
      { lat: 37.557111, lng: 126.924150 },
      { lat: 37.557000, lng: 126.924400 }, // 지상 엘리베이터 경유
      { lat: 37.557400, lng: 126.924900 }, // 넓은 대로변 인도
      { lat: 37.557800, lng: 126.924600 }, // 신호등 경사 턱낮춤
      { lat: 37.558000, lng: 126.924200 }
    ],
    // 2) 에스컬레이터 불가 우회로: 내부 수직 이동 수단 맞춤 궤적
    noEscalatorPath: [
      { lat: 37.557111, lng: 126.924150 },
      { lat: 37.557100, lng: 126.924600 },
      { lat: 37.557600, lng: 126.924800 },
      { lat: 37.558000, lng: 126.924200 }
    ],
    // 3) 유모차 우회로: 상가 적치물이 없는 연남동 카페거리 초입 보도
    strollerPath: [
      { lat: 37.557111, lng: 126.924150 },
      { lat: 37.557500, lng: 126.924200 }, // 턱낮춤 회피
      { lat: 37.557900, lng: 126.924000 },
      { lat: 37.558000, lng: 126.924200 }
    ],
    // 4) 시각장애 우회로: 동교동 삼거리 방면 대형 횡단로 및 점자 보도 최적선
    lowVisionPath: [
      { lat: 37.557111, lng: 126.924150 },
      { lat: 37.557000, lng: 126.924400 },
      { lat: 37.557500, lng: 126.925000 }, // 점자블록
      { lat: 37.557900, lng: 126.924500 }, // 음향신호
      { lat: 37.558000, lng: 126.924200 }
    ],
    obstacles: [
      {
        id: "obs_hongdae_bridge",
        title: "경의선 철도부지 가설 보도 육교 계단",
        lat: 37.557600,
        lng: 126.924600,
        severity: "high",
        desc: "경의선 지상부 보도로 연결되는 계단 구간으로 경사로가 없어 전동 이동장치 탑승 불가."
      },
      {
        id: "obs_hongdae_stalls",
        title: "연트럴파크 초입 카페 야외 적치물",
        lat: 37.557900,
        lng: 126.924000,
        severity: "medium",
        desc: "골목길 인도 상의 카페 야외 테라스 및 상가 적치물이 불법 인도 침범하여 보도폭 60cm 이하 협소."
      }
    ],
    landmarks: [
      {
        title: "홍대입구역 8번 출구 지상 엘리베이터(공항철도 연결)",
        lat: 37.557000,
        lng: 126.924400,
        type: "elevator",
        desc: "역 내부 대합실에서 지상 인도로 턱 없이 한 번에 나가는 엘리베이터."
      },
      {
        title: "연남동 카페거리 초입 턱낮춤 인도 완만구간",
        lat: 37.557800,
        lng: 126.924600,
        type: "slope",
        desc: "유모차 바퀴나 휠체어가 걸리지 않도록 연석 턱이 낮춰진 무장애 턱낮춤 지점."
      },
      {
        title: "동교동 삼거리 연계 음향신호 보행로",
        lat: 37.557900,
        lng: 126.924500,
        type: "crosswalk",
        desc: "시각 장애인 전용 점자블록 및 안내 음향 기기가 완비된 안전 횡단로."
      }
    ],
    stats: { 
      normal: "290m / 도보 4분", 
      wheelchair: "420m / 휠체어 6분",
      noEscalator: "360m / 도보 5분",
      stroller: "380m / 도보 5분",
      lowVision: "430m / 도보 6분"
    }
  }
};

// 실시간 업로드된 임시 장애물 저장용 배열
let userReportedObstacles = [];

// 역사 내 실내 길안내 데이터
const INDOOR_DATA = {
  sindorim: {
    steps: [
      { title: "지하 2층 승강장 하차", desc: "1호선 혹은 2호선 승강장에서 하차 후 바닥의 파란색 휠체어 라인을 따라 이동합니다." },
      { title: "지하 2층 환승 엘리베이터 탑승", desc: "대합실행 엘리베이터(3호기)에 탑승하여 지하 1층 대합실로 올라갑니다." },
      { title: "개찰구 통과 (장애물 없는 전용 게이트)", desc: "지하 1층 개찰구 구역 우측 끝에 위치한 넓은 슬라이딩식 자동 게이트를 통과합니다." },
      { title: "지상 1층 출구 엘리베이터 연결", desc: "1번 출구 방향 엘리베이터(7호기)를 탑승하여 지상 광장으로 수직 이동합니다." }
    ],
    distance: "120m",
    time: "약 4분",
    svg: `
      <svg viewBox="0 0 400 180" width="100%" height="100%">
        <!-- 배경선 및 격자 -->
        <line x1="20" y1="30" x2="380" y2="30" stroke="#1e293b" stroke-width="2" stroke-dasharray="4 4" />
        <line x1="20" y1="90" x2="380" y2="90" stroke="#1e293b" stroke-width="2" stroke-dasharray="4 4" />
        <line x1="20" y1="150" x2="380" y2="150" stroke="#1e293b" stroke-width="2" stroke-dasharray="4 4" />
        
        <!-- 층 표시 텍스트 -->
        <text x="25" y="25" fill="#94a3b8" font-size="10" font-family="monospace">1F 지상 광장</text>
        <text x="25" y="85" fill="#94a3b8" font-size="10" font-family="monospace">B1 대합실 / 개찰구</text>
        <text x="25" y="145" fill="#94a3b8" font-size="10" font-family="monospace">B2 지하철 승강장</text>

        <!-- 엘리베이터 샤프트 (수직선) -->
        <line x1="120" y1="90" x2="120" y2="150" stroke="#06b6d4" stroke-width="3" stroke-linecap="round" />
        <line x1="280" y1="30" x2="280" y2="90" stroke="#06b6d4" stroke-width="3" stroke-linecap="round" />

        <!-- 승차 게이트 (개찰구) -->
        <rect x="180" y="80" width="40" height="20" rx="4" fill="#6366f1" opacity="0.8"/>
        <text x="185" y="93" fill="white" font-size="8" font-weight="bold">개찰구</text>
        
        <!-- 경로 이동 선 -->
        <path d="M 60 150 L 120 150 L 120 90 L 180 90 M 220 90 L 280 90 L 280 30 L 340 30" 
              fill="none" stroke="#10b981" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"
              stroke-dasharray="6 3" />

        <!-- 포인트 마커 -->
        <circle cx="60" cy="150" r="6" fill="#ef4444" />
        <circle cx="120" cy="150" r="5" fill="#06b6d4" />
        <circle cx="120" cy="90" r="5" fill="#06b6d4" />
        <circle cx="280" cy="90" r="5" fill="#06b6d4" />
        <circle cx="280" cy="30" r="5" fill="#06b6d4" />
        <circle cx="340" cy="30" r="6" fill="#10b981" />

        <!-- 아이콘 라벨 -->
        <text x="110" y="130" fill="#06b6d4" font-size="8" font-weight="bold">EV #3</text>
        <text x="270" y="70" fill="#06b6d4" font-size="8" font-weight="bold">EV #7</text>
        
        <!-- 말풍선/설명 -->
        <text x="50" y="165" fill="#f3f4f6" font-size="9">승강장 출발</text>
        <text x="310" y="45" fill="#f3f4f6" font-size="9">지상 출구</text>
      </svg>
    `
  },
  gangnam: {
    steps: [
      { title: "승강장 하차 및 신분당선 환승 통로 우회", desc: "환승 통로 중간에 있는 경사형 휠체어 리프트를 피하고, 엘리베이터 연계 통로로 우회합니다." },
      { title: "B2F 대합실 엘리베이터 탑승", desc: "대합실 중앙의 연결 엘리베이터를 타고 B1F 상가 층으로 상승합니다." },
      { title: "도우미 벨 호출 및 전용 개찰구 이용", desc: "11번 출구 전용 개찰구 옆의 헬프 벨을 눌러 역무원 협조 하에 넓은 게이트를 통과합니다." },
      { title: "11, 12번 출구 사이 지상 엘리베이터 탑승", desc: "지상 연결 엘리베이터를 탑승하여 강남대로 보도로 나옵니다." }
    ],
    distance: "190m",
    time: "약 6분",
    svg: `
      <svg viewBox="0 0 400 180" width="100%" height="100%">
        <line x1="20" y1="30" x2="380" y2="30" stroke="#1e293b" stroke-width="2" stroke-dasharray="4 4" />
        <line x1="20" y1="90" x2="380" y2="90" stroke="#1e293b" stroke-width="2" stroke-dasharray="4 4" />
        <line x1="20" y1="150" x2="380" y2="150" stroke="#1e293b" stroke-width="2" stroke-dasharray="4 4" />
        
        <text x="25" y="25" fill="#94a3b8" font-size="10" font-family="monospace">1F 지상 강남대로</text>
        <text x="25" y="85" fill="#94a3b8" font-size="10" font-family="monospace">B1 대합실 / 개찰구</text>
        <text x="25" y="145" fill="#94a3b8" font-size="10" font-family="monospace">B2 신분당선 환승층</text>

        <!-- 엘리베이터 샤프트 -->
        <line x1="160" y1="90" x2="160" y2="150" stroke="#06b6d4" stroke-width="3" />
        <line x1="300" y1="30" x2="300" y2="90" stroke="#06b6d4" stroke-width="3" />

        <rect x="200" y="80" width="40" height="20" rx="4" fill="#6366f1" opacity="0.8"/>
        <text x="205" y="93" fill="white" font-size="8" font-weight="bold">개찰구</text>
        
        <path d="M 50 150 L 160 150 L 160 90 L 200 90 M 240 90 L 300 90 L 300 30 L 350 30" 
              fill="none" stroke="#10b981" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"
              stroke-dasharray="6 3" />

        <circle cx="50" cy="150" r="6" fill="#ef4444" />
        <circle cx="160" cy="150" r="5" fill="#06b6d4" />
        <circle cx="160" cy="90" r="5" fill="#06b6d4" />
        <circle cx="300" cy="90" r="5" fill="#06b6d4" />
        <circle cx="300" cy="30" r="5" fill="#06b6d4" />
        <circle cx="350" cy="30" r="6" fill="#10b981" />

        <text x="145" y="130" fill="#06b6d4" font-size="8" font-weight="bold">EV 강남-A</text>
        <text x="285" y="70" fill="#06b6d4" font-size="8" font-weight="bold">EV 강남-B</text>
        
        <text x="40" y="165" fill="#f3f4f6" font-size="9">환승승강장 출발</text>
        <text x="320" y="45" fill="#f3f4f6" font-size="9">지상 11번출구</text>
      </svg>
    `
  },
  hongdae: {
    steps: [
      { title: "2호선 승강장 B2F 하차", desc: "공항철도 환승 방면의 엘리베이터를 이용하여 올라갑니다." },
      { title: "B1F 대합실 개찰구 및 승차 벨 호출", desc: "휠체어 전용 게이트를 태그하고 역 외부 엘리베이터 입구로 이동합니다." },
      { title: "공항철도 연결 엘리베이터 이용", desc: "대합실 북쪽 끝에 있는 지상 전용 복합 엘리베이터에 탑승합니다." },
      { title: "지상 8번 출구 근처 하차", desc: "휠체어 경사로가 확보된 넓은 지상 보도로 밖으로 나갑니다." }
    ],
    distance: "150m",
    time: "약 5분",
    svg: `
      <svg viewBox="0 0 400 180" width="100%" height="100%">
        <line x1="20" y1="30" x2="380" y2="30" stroke="#1e293b" stroke-width="2" stroke-dasharray="4 4" />
        <line x1="20" y1="90" x2="380" y2="90" stroke="#1e293b" stroke-width="2" stroke-dasharray="4 4" />
        <line x1="20" y1="150" x2="380" y2="150" stroke="#1e293b" stroke-width="2" stroke-dasharray="4 4" />
        
        <text x="25" y="25" fill="#94a3b8" font-size="10" font-family="monospace">1F 지상 (8번출구)</text>
        <text x="25" y="85" fill="#94a3b8" font-size="10" font-family="monospace">B1 대합실 개찰구</text>
        <text x="25" y="145" fill="#94a3b8" font-size="10" font-family="monospace">B2 2호선 승강장</text>

        <!-- 엘리베이터 샤프트 -->
        <line x1="140" y1="90" x2="140" y2="150" stroke="#06b6d4" stroke-width="3" />
        <line x1="260" y1="30" x2="260" y2="90" stroke="#06b6d4" stroke-width="3" />

        <rect x="180" y="80" width="40" height="20" rx="4" fill="#6366f1" opacity="0.8"/>
        <text x="185" y="93" fill="white" font-size="8" font-weight="bold">개찰구</text>
        
        <path d="M 60 150 L 140 150 L 140 90 L 180 90 M 220 90 L 260 90 L 260 30 L 330 30" 
              fill="none" stroke="#10b981" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"
              stroke-dasharray="6 3" />

        <circle cx="60" cy="150" r="6" fill="#ef4444" />
        <circle cx="140" cy="150" r="5" fill="#06b6d4" />
        <circle cx="140" cy="90" r="5" fill="#06b6d4" />
        <circle cx="260" cy="90" r="5" fill="#06b6d4" />
        <circle cx="260" cy="30" r="5" fill="#06b6d4" />
        <circle cx="330" cy="30" r="6" fill="#10b981" />

        <text x="120" y="130" fill="#06b6d4" font-size="8" font-weight="bold">EV 홍대-1</text>
        <text x="245" y="70" fill="#06b6d4" font-size="8" font-weight="bold">EV 홍대-2</text>
        
        <text x="50" y="165" fill="#f3f4f6" font-size="9">승강장 출발</text>
        <text x="300" y="45" fill="#f3f4f6" font-size="9">지상 출구</text>
      </svg>
    `
  }
};

function initApp() {
  setupSettingsUI();
  setupSidebarInteractions();
  setupIndoorGuide();
  
  // 지도 로드 시도 (로컬 .env의 환경변수 키 우선 적용)
  const savedMapsKey = window.ENV.GOOGLE_MAPS_API_KEY || localStorage.getItem(STORAGE_MAPS_KEY);
  loadMapLibrary(savedMapsKey);

  // 초기 AI 브리핑 카드 로드
  updateAIReasoningInsight();
}

// 동적 주입(Async Dotenv Fetch) 방식에 맞춰 DOM 로딩 완료 여부를 체크하여 실행
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}

// ----------------------------------------------------
// 1. 지도 로드 시스템 (Google Maps + Leaflet Fallback)
// ----------------------------------------------------
function loadMapLibrary(apiKey) {
  if (apiKey) {
    // API Key가 명시적으로 등록된 경우, Leaflet 리소스를 미리 받지 않고 곧바로 구글 맵 기동
    mapType = 'google';
    loadGoogleMapsScript(apiKey);
  } else {
    // 기본적으로는 키가 없는 경우에만 예비용 Leaflet 지도를 로딩
    loadLeafletResources(() => {
      mapType = 'leaflet';
      initLeafletMap();
    });
  }
}

function loadLeafletResources(callback) {
  // 중복 로드 방지
  if (window.L) {
    if (callback) callback();
    return;
  }

  // Leaflet CSS
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
  document.head.appendChild(link);

  // Leaflet JS
  const script = document.createElement('script');
  script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
  script.onload = callback;
  script.onerror = () => {
    console.error("Leaflet 리소스 로드 실패. 지도를 표시할 수 없습니다.");
  };
  document.head.appendChild(script);
}

function loadGoogleMapsScript(apiKey) {
  const existing = document.getElementById('google-maps-script');
  if (existing) existing.remove();

  // 지도를 그리기 전 로딩 초기화 표시
  document.getElementById('map').innerHTML = `
    <div class="map-placeholder">
      <div class="spinner"></div>
      <p>Google Maps SDK를 로드하고 있습니다...</p>
    </div>
  `;

  window.initGoogleMapCallback = function() {
    initGoogleMap();
  };

  const script = document.createElement('script');
  script.id = 'google-maps-script';
  // AdvancedMarkerElement 및 Route를 안전하게 쓰기 위해 v=weekly 및 libraries=marker 추가 사용
  script.src = `https://maps.googleapis.com/maps/api/js?v=weekly&key=${apiKey}&libraries=marker&callback=initGoogleMapCallback`;
  script.async = true;
  script.defer = true;
  script.onerror = () => {
    console.warn("Google Maps 로딩 실패. Leaflet 지도로 전환합니다.");
    loadLeafletResources(() => {
      mapType = 'leaflet';
      initLeafletMap();
    });
  };
  document.head.appendChild(script);
}

// ----------------------------------------------------
// Leaflet Map 엔진 (Fallback & Zero-Config Demo용)
// ----------------------------------------------------
let leafletNormalPolyline = null;
let leafletBypassPolyline = null;
let leafletMarkers = [];

function initLeafletMap() {
  // 구글 지도 비활성화 상태 배너 노출 및 검색 락 가동
  const warningBanner = document.getElementById('google-api-warning');
  if (warningBanner) warningBanner.classList.remove('hidden');
  const startInput = document.getElementById('route-start');
  const endInput = document.getElementById('route-end');
  const findBtn = document.getElementById('btn-find-path');
  if (startInput) startInput.disabled = true;
  if (endInput) endInput.disabled = true;
  if (findBtn) findBtn.disabled = true;

  const mapContainer = document.getElementById('map');
  mapContainer.innerHTML = ''; // 플레이스홀더 클리어

  const routeData = DEMO_ROUTES[currentRouteId];
  
  // 맵 인스턴스 생성 (다크 테마 적용)
  leafletMapInstance = L.map(mapContainer).setView([routeData.center.lat, routeData.center.lng], routeData.zoom - 1);

  // CartoDB Dark Matter 프리미엄 다크 타일맵 적용
  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    subdomains: 'abcd',
    maxZoom: 20
  }).addTo(leafletMapInstance);

  renderLeafletRoutesAndMarkers();
}

function renderLeafletRoutesAndMarkers() {
  if (!leafletMapInstance) return;

  // 기존 폴리라인 및 마커 리셋
  if (leafletNormalPolyline) leafletNormalPolyline.remove();
  if (leafletBypassPolyline) leafletBypassPolyline.remove();
  leafletMarkers.forEach(m => m.remove());
  leafletMarkers = [];

  const routeData = DEMO_ROUTES[currentRouteId];
  const isWheelchair = document.getElementById('profile-wheelchair').checked;
  const isNoEscalator = document.getElementById('profile-no-escalator').checked;
  const isStroller = document.getElementById('profile-stroller').checked;
  const isLowVision = document.getElementById('profile-low-vision').checked;
  
  const showBypassOnly = isWheelchair || isNoEscalator || isStroller || isLowVision;

  // 1. 일반 경로 폴리라인 그리기
  const normalCoords = routeData.normalPath.map(c => [c.lat, c.lng]);
  leafletNormalPolyline = L.polyline(normalCoords, {
    color: '#ef4444',
    weight: 4,
    opacity: showBypassOnly ? 0.25 : 0.85,
    dashArray: showBypassOnly ? '4, 4' : null
  }).addTo(leafletMapInstance);

  // 2. 우회 경로 폴리라인 및 색상 동적 매핑
  let activeBypassPath = routeData.wheelchairPath;
  let bypassColor = '#10b981'; // 휠체어 디폴트: 초록
  
  if (isWheelchair) {
    activeBypassPath = routeData.wheelchairPath;
    bypassColor = '#10b981';
  } else if (isNoEscalator) {
    activeBypassPath = routeData.noEscalatorPath;
    bypassColor = '#06b6d4'; // 시안
  } else if (isStroller) {
    activeBypassPath = routeData.strollerPath;
    bypassColor = '#84cc16'; // 라임
  } else if (isLowVision) {
    activeBypassPath = routeData.lowVisionPath;
    bypassColor = '#818cf8'; // 연보라
  }

  const bypassCoords = activeBypassPath.map(c => [c.lat, c.lng]);
  leafletBypassPolyline = L.polyline(bypassCoords, {
    color: bypassColor,
    weight: showBypassOnly ? 6 : 3,
    opacity: showBypassOnly ? 0.95 : 0.3,
    shadowColor: bypassColor,
    shadowBlur: 10
  }).addTo(leafletMapInstance);

  // 지도 중심 맞춤
  leafletMapInstance.setView([routeData.center.lat, routeData.center.lng], routeData.zoom);

  // 3. 기 정의된 정적 장애물 마커 추가
  routeData.obstacles.forEach(obs => {
    addLeafletObstacleMarker(obs);
  });

  // 4. 사용자가 제보한 실시간 장애물 마커 추가
  userReportedObstacles.forEach(obs => {
    addLeafletObstacleMarker(obs);
  });

  // 5. 무장애 편의시설 (랜드마크) 마커 추가
  if (routeData.landmarks) {
    routeData.landmarks.forEach(land => {
      addLeafletLandmarkMarker(land);
    });
  }

  // 경로 정보 텍스트 갱신
  updateRouteStats(routeData);
}

function addLeafletLandmarkMarker(land) {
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

  const marker = L.marker([land.lat, land.lng], { icon: customIcon }).addTo(leafletMapInstance);
  
  marker.bindPopup(`
    <div style="color:#ffffff; font-family:var(--font-family); background:#121826; padding:8px; border-radius:8px; border:1px solid rgba(255,255,255,0.05)">
      <h4 style="margin:0 0 4px 0; font-size:13px; color:#10b981; display:flex; align-items:center; gap:4px;">
        ${land.title}
      </h4>
      <p style="margin:0; font-size:11px; color:#9ca3af; line-height:1.4">${land.desc}</p>
      <span style="font-size:9px; color:var(--text-secondary); display:block; margin-top:4px;">구분: 무장애 편의 시설</span>
    </div>
  `, { closeButton: false });

  leafletMarkers.push(marker);
  lucide.createIcons();
}

function addLeafletObstacleMarker(obs) {
  // Glowing HTML 커스텀 마커 클래스 적용
  const severityClass = obs.severity === 'high' ? 'pin-hazard' : 'pin-elevator';
  const iconMarkup = `<div class="custom-pin ${severityClass}"><i data-lucide="alert-triangle" style="width:14px;height:14px"></i></div>`;
  
  const customIcon = L.divIcon({
    html: iconMarkup,
    className: 'leaflet-custom-marker',
    iconSize: [32, 32],
    iconAnchor: [16, 16]
  });

  const marker = L.marker([obs.lat, obs.lng], { icon: customIcon }).addTo(leafletMapInstance);
  
  // 팝업 안내창 연결
  marker.bindPopup(`
    <div style="color:#ffffff; font-family:var(--font-family); background:#121826; padding:8px; border-radius:8px;">
      <h4 style="margin:0 0 4px 0; font-size:13px; color:#ef4444;">${obs.title}</h4>
      <p style="margin:0; font-size:11px; color:#9ca3af;">${obs.desc}</p>
      <span style="font-size:9px; color:#6366f1; font-weight:bold; display:block; margin-top:4px;">위험 등급: ${obs.severity.toUpperCase()}</span>
    </div>
  `, { closeButton: false });

  leafletMarkers.push(marker);
  lucide.createIcons();
}

// ----------------------------------------------------
// Google Map Engine (API Key 입력 시 연동)
// ----------------------------------------------------
let googleNormalPolyline = null;
let googleBypassPolyline = null;
let googleMarkers = [];

async function initGoogleMap() {
  // 구글 맵 활성화 시 도보 검색창 활성화 및 배너 은닉
  const warningBanner = document.getElementById('google-api-warning');
  if (warningBanner) warningBanner.classList.add('hidden');
  const startInput = document.getElementById('route-start');
  const endInput = document.getElementById('route-end');
  const findBtn = document.getElementById('btn-find-path');
  if (startInput) startInput.disabled = false;
  if (endInput) endInput.disabled = false;
  if (findBtn) findBtn.disabled = false;

  const mapContainer = document.getElementById('map');
  mapContainer.innerHTML = ''; // 플레이스홀더 클리어

  const routeData = DEMO_ROUTES[currentRouteId];

  // 1. Google Maps 인스턴스 초기화 (Mandatory mapId for AdvancedMarkerElement)
  googleMapInstance = new google.maps.Map(mapContainer, {
    center: routeData.center,
    zoom: routeData.zoom,
    mapId: "DEMO_MAP_ID", // AdvancedMarkerElement 동작 필수 키
    disableDefaultUI: true,
    zoomControl: true,
    styles: [
      { elementType: "geometry", stylers: [{ color: "#1d2c4d" }] },
      { elementType: "labels.text.string", stylers: [{ color: "#244376" }] },
      { elementType: "labels.text.fill", stylers: [{ color: "#746855" }] },
      {
        featureType: "administrative.locality",
        elementType: "labels.text.fill",
        stylers: [{ color: "#d59563" }],
      },
      {
        featureType: "poi",
        elementType: "labels.text.fill",
        stylers: [{ color: "#d59563" }],
      },
      {
        featureType: "poi.park",
        elementType: "geometry",
        stylers: [{ color: "#263c3f" }],
      },
      {
        featureType: "road",
        elementType: "geometry",
        stylers: [{ color: "#17263c" }],
      },
      {
        featureType: "road",
        elementType: "geometry.stroke",
        stylers: [{ color: "#21354e" }],
      },
      {
        featureType: "transit",
        elementType: "geometry",
        stylers: [{ color: "#2f3948" }],
      },
      {
        featureType: "water",
        elementType: "geometry",
        stylers: [{ color: "#0e1626" }],
      },
    ],
  });

  renderGoogleRoutesAndMarkers();
}

function renderGoogleRoutesAndMarkers() {
  if (!googleMapInstance) return;

  // 기존 객체들 정리
  if (googleNormalPolyline) googleNormalPolyline.setMap(null);
  if (googleBypassPolyline) googleBypassPolyline.setMap(null);
  googleMarkers.forEach(m => m.setMap(null));
  googleMarkers = [];

  const routeData = DEMO_ROUTES[currentRouteId];
  const isWheelchair = document.getElementById('profile-wheelchair').checked;
  const isNoEscalator = document.getElementById('profile-no-escalator').checked;
  const isStroller = document.getElementById('profile-stroller').checked;
  const isLowVision = document.getElementById('profile-low-vision').checked;
  const showBypassOnly = isWheelchair || isNoEscalator || isStroller || isLowVision;

  // 1. 일반 경로 렌더링
  googleNormalPolyline = new google.maps.Polyline({
    path: routeData.normalPath,
    geodesic: true,
    strokeColor: "#ef4444",
    strokeOpacity: showBypassOnly ? 0.25 : 0.85,
    strokeWeight: 4,
  });
  googleNormalPolyline.setMap(googleMapInstance);

  // 2. 우회 경로 렌더링
  let activeBypassPath = routeData.wheelchairPath;
  let bypassColor = "#10b981"; // 휠체어 디폴트: 초록
  
  if (isWheelchair) {
    activeBypassPath = routeData.wheelchairPath;
    bypassColor = "#10b981";
  } else if (isNoEscalator) {
    activeBypassPath = routeData.noEscalatorPath;
    bypassColor = "#06b6d4"; // 시안
  } else if (isStroller) {
    activeBypassPath = routeData.strollerPath;
    bypassColor = "#84cc16"; // 라임
  } else if (isLowVision) {
    activeBypassPath = routeData.lowVisionPath;
    bypassColor = "#818cf8"; // 연보라
  }

  googleBypassPolyline = new google.maps.Polyline({
    path: activeBypassPath,
    geodesic: true,
    strokeColor: bypassColor,
    strokeOpacity: showBypassOnly ? 0.95 : 0.35,
    strokeWeight: showBypassOnly ? 6 : 4,
  });
  googleBypassPolyline.setMap(googleMapInstance);

  // 지도 영역 세팅
  googleMapInstance.setCenter(routeData.center);
  googleMapInstance.setZoom(routeData.zoom);

  // 3. 정적 장애물 핀 마킹 (AdvancedMarkerElement 사용)
  routeData.obstacles.forEach(obs => {
    addGoogleObstacleMarker(obs);
  });

  // 4. 실시간 장애물 핀 마킹
  userReportedObstacles.forEach(obs => {
    addGoogleObstacleMarker(obs);
  });

  // 5. 무장애 편의시설 (랜드마크) 마커 추가
  if (routeData.landmarks) {
    routeData.landmarks.forEach(land => {
      addGoogleLandmarkMarker(land);
    });
  }

  updateRouteStats(routeData);
}

function addGoogleLandmarkMarker(land) {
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

  const infoWindow = new google.maps.InfoWindow({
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

  const marker = new google.maps.marker.AdvancedMarkerElement({
    map: googleMapInstance,
    position: { lat: land.lat, lng: land.lng },
    content: markerEl,
    title: land.title
  });

  marker.addListener('click', () => {
    infoWindow.open({
      anchor: marker,
      map: googleMapInstance
    });
  });

  googleMarkers.push(marker);
  lucide.createIcons();
}

function addGoogleObstacleMarker(obs) {
  // Custom HTML Pin Element 만들기 (Google Advanced Marker 규칙 준수)
  const markerEl = document.createElement('div');
  const severityClass = obs.severity === 'high' ? 'pin-hazard' : 'pin-elevator';
  markerEl.className = `custom-pin ${severityClass}`;
  markerEl.innerHTML = `<i data-lucide="alert-triangle" style="width:14px;height:14px"></i>`;

  // InfoWindow 구성
  const infoWindow = new google.maps.InfoWindow({
    content: `
      <div style="color:#ffffff; font-family:var(--font-family); background:#121826; padding:8px; border-radius:8px; border:1px solid rgba(255,255,255,0.08)">
        <h4 style="margin:0 0 4px 0; font-size:13px; color:#ef4444;">${obs.title}</h4>
        <p style="margin:0; font-size:11px; color:#9ca3af; line-height:1.4">${obs.desc}</p>
        <span style="font-size:9px; color:#6366f1; font-weight:bold; display:block; margin-top:4px;">위험 등급: ${obs.severity.toUpperCase()}</span>
      </div>
    `,
  });

  // AdvancedMarkerElement 생성
  const marker = new google.maps.marker.AdvancedMarkerElement({
    map: googleMapInstance,
    position: { lat: obs.lat, lng: obs.lng },
    content: markerEl,
    title: obs.title
  });

  // 클릭 이벤트 리스너 추가
  marker.addListener('click', () => {
    infoWindow.open({
      anchor: marker,
      map: googleMapInstance
    });
  });

  googleMarkers.push(marker);
  lucide.createIcons();
}

// ----------------------------------------------------
// 2. 경로 및 프로필 상태 관리 공통 기능
// ----------------------------------------------------
function updateRouteStats(routeData) {
  const isWheelchair = document.getElementById('profile-wheelchair').checked;
  const isNoEscalator = document.getElementById('profile-no-escalator').checked;
  const isStroller = document.getElementById('profile-stroller').checked;
  const isLowVision = document.getElementById('profile-low-vision').checked;
  const showBypass = isWheelchair || isNoEscalator || isStroller || isLowVision;

  const normalDistEl = document.getElementById('route-normal-dist');
  const bypassDistEl = document.getElementById('route-bypass-dist');
  const statBadge = document.querySelector('.route-stat-badge');

  normalDistEl.innerText = routeData.stats.normal.split(' ')[0];
  
  let activeBypassText = routeData.stats.wheelchair;
  let activeBypassColor = 'var(--bypass-color)'; // 휠체어 디폴트: 초록
  
  if (isWheelchair) {
    activeBypassText = routeData.stats.wheelchair;
    activeBypassColor = 'var(--bypass-color)';
  } else if (isNoEscalator) {
    activeBypassText = routeData.stats.noEscalator;
    activeBypassColor = 'var(--elevator-color)'; // cyan
  } else if (isStroller) {
    activeBypassText = routeData.stats.stroller;
    activeBypassColor = '#84cc16'; // 라임
  } else if (isLowVision) {
    activeBypassText = routeData.stats.lowVision;
    activeBypassColor = '#818cf8'; // 연보라
  }
  
  bypassDistEl.innerText = activeBypassText.split(' ')[0];

  if (showBypass) {
    bypassDistEl.parentElement.classList.add('active-bypass');
    normalDistEl.parentElement.classList.remove('active-bypass');
    normalDistEl.style.opacity = '0.5';
    bypassDistEl.style.opacity = '1';
    
    // 색상 강제 오버라이드
    bypassDistEl.parentElement.style.color = activeBypassColor;
    bypassDistEl.parentElement.style.textShadow = `0 0 10px ${activeBypassColor}40`;
  } else {
    normalDistEl.parentElement.classList.add('active-bypass');
    bypassDistEl.parentElement.classList.remove('active-bypass');
    normalDistEl.style.opacity = '1';
    bypassDistEl.style.opacity = '0.5';
    
    // 일반 모드에서는 다시 빨강색 뱃지로 복귀
    normalDistEl.parentElement.style.color = 'var(--normal-color)';
    normalDistEl.parentElement.style.textShadow = '0 0 10px var(--normal-glow)';
    
    // 우회 뱃지 인라인 스타일 삭제
    bypassDistEl.parentElement.style.color = '';
    bypassDistEl.parentElement.style.textShadow = '';
  }
}

function refreshMapLayers() {
  if (mapType === 'google') {
    renderGoogleRoutesAndMarkers();
  } else {
    renderLeafletRoutesAndMarkers();
  }
  updateAIReasoningInsight();
}

// ----------------------------------------------------
// 3. UI 및 사이드바 이벤트 핸들링
// ----------------------------------------------------
function setupSidebarInteractions() {
  // 프로필 옵션 변경 핸들러
  const profileToggles = [
    'profile-wheelchair',
    'profile-no-escalator',
    'profile-stroller',
    'profile-low-vision'
  ];

  profileToggles.forEach(id => {
    document.getElementById(id).addEventListener('change', () => {
      refreshMapLayers();
    });
  });

  // 데모 경로 선택 드롭다운 핸들러
  document.getElementById('route-selector').addEventListener('change', (e) => {
    currentRouteId = e.target.value;
    refreshMapLayers();
  });

  // 실제 경로 찾기 버튼 이벤트 연동
  const btnFindPath = document.getElementById('btn-find-path');
  if (btnFindPath) {
    btnFindPath.addEventListener('click', () => {
      executeCustomRouteSearch();
    });
  }

  // AI 업로드 드래그앤드롭 시스템
  const dropZone = document.getElementById('drop-zone');
  const fileInput = document.getElementById('file-input');

  dropZone.addEventListener('click', () => fileInput.click());

  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.style.borderColor = 'var(--accent-color)';
    dropZone.style.background = 'rgba(99, 102, 241, 0.08)';
  });

  dropZone.addEventListener('dragleave', () => {
    dropZone.style.borderColor = 'rgba(255, 255, 255, 0.15)';
    dropZone.style.background = 'rgba(255, 255, 255, 0.01)';
  });

  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.style.borderColor = 'rgba(255, 255, 255, 0.15)';
    dropZone.style.background = 'rgba(255, 255, 255, 0.01)';

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleImageUpload(files[0]);
    }
  });

  fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      handleImageUpload(e.target.files[0]);
    }
  });
}

// ----------------------------------------------------
// 4. AI 실시간 분석 & 제보 시스템
// ----------------------------------------------------
// EXIF GPS 위치정보 추출 도우미
function getExifLocation(file) {
  return new Promise((resolve) => {
    if (typeof EXIF === 'undefined') {
      console.warn("Exif-js 라이브러리가 로드되지 않았습니다.");
      resolve(null);
      return;
    }
    EXIF.getData(file, function() {
      const lat = EXIF.getTag(this, "GPSLatitude");
      const lon = EXIF.getTag(this, "GPSLongitude");
      const latRef = EXIF.getTag(this, "GPSLatitudeRef") || "N";
      const lonRef = EXIF.getTag(this, "GPSLongitudeRef") || "E";
      
      if (lat && lon) {
        // EXIF GPS 좌표 계산 (도, 분, 초 포맷을 십진수로 변환)
        let latitude = lat[0] + lat[1] / 60 + lat[2] / 3600;
        let longitude = lon[0] + lon[1] / 60 + lon[2] / 3600;
        
        if (latRef === "S") latitude = -latitude;
        if (lonRef === "W") longitude = -longitude;
        
        resolve({ lat: latitude, lng: longitude });
      } else {
        resolve(null);
      }
    });
  });
}

// 브라우저 실시간 위치정보 동의 및 추출 도우미
function getUserCurrentLocation() {
  return new Promise((resolve) => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => {
          console.warn("브라우저 위치 획득 실패/거부:", error.message);
          resolve(null);
        },
        { timeout: 8000 }
      );
    } else {
      resolve(null);
    }
  });
}

async function handleImageUpload(file) {
  const loadingEl = document.getElementById('ai-loading');
  loadingEl.classList.remove('hidden');

  try {
    // 1. 위치 정보 추출 시도
    let location = await getExifLocation(file);
    let locationSource = "사진 EXIF 위치정보";

    if (!location) {
      console.log("사진에 GPS 메타데이터가 없습니다. 실시간 위치 정보를 요청합니다.");
      location = await getUserCurrentLocation();
      locationSource = "사용자 실시간 동의 위치";
    }

    if (!location) {
      // 위치 권한이 없거나 거부될 경우 데모 루트 중심 근처의 임의 좌표로 수렴
      const currentRoute = DEMO_ROUTES[currentRouteId];
      const offsetLat = (Math.random() - 0.5) * 0.001;
      const offsetLng = (Math.random() - 0.5) * 0.001;
      location = {
        lat: currentRoute.center.lat + offsetLat,
        lng: currentRoute.center.lng + offsetLng
      };
      locationSource = "기본 지도 좌표(위치 정보 없음)";
    }

    // 2.5초 간 AI 분석 중인 효과를 보여주며 데모 무드 조성
    await new Promise(resolve => setTimeout(resolve, 2500));

    const geminiKey = window.ENV.GEMINI_API_KEY || localStorage.getItem(STORAGE_GEMINI_KEY);
    let analysisResult = null;

    if (geminiKey) {
      // 1) 실제 Gemini API가 등록되었을 경우 Multimodal Vision 분석 수행
      analysisResult = await analyzeWithGeminiVision(file, geminiKey);
    } else {
      // 2) 데모용 시뮬레이션 분석 (Mock 분석기)
      analysisResult = getMockAnalysisResult(file.name);
    }

    const newObstacle = {
      id: `user_obs_${Date.now()}`,
      title: analysisResult.title,
      desc: `${analysisResult.desc} [위치 획득: ${locationSource}]`,
      severity: analysisResult.severity,
      lat: location.lat,
      lng: location.lng
    };

    // 제보 리스트에 추가 및 지도 갱신
    userReportedObstacles.push(newObstacle);
    addObstacleToSidebarList(newObstacle);
    
    // 분석 후 강제로 우회 경로를 변경하도록 데모 설계 (장애물 추가에 의해 우회 경로 활성화)
    document.getElementById('profile-wheelchair').checked = true;
    document.getElementById('profile-no-escalator').checked = true;
    
    // 획득한 위치로 지도 시점 이동
    if (mapType === 'google' && googleMapInstance) {
      googleMapInstance.panTo(location);
    } else if (mapType === 'leaflet' && leafletMapInstance) {
      leafletMapInstance.panTo([location.lat, location.lng]);
    }

    refreshMapLayers();

  } catch (err) {
    alert("AI 이미지 분석 도중 오류가 발생했습니다: " + err.message);
  } finally {
    loadingEl.classList.add('hidden');
  }
}

// Gemini Vision API 호출 엔진 (gemini-2.5-flash 활용)
async function analyzeWithGeminiVision(file, apiKey) {
  const base64Data = await fileToBase64(file);
  const cleanBase64 = base64Data.split(',')[1];
  
  const payload = {
    contents: [{
      parts: [
        {
          text: "이 이미지는 길거리나 지하철역 사진입니다. 보행 약자(휠체어, 유모차 등)의 통행에 방해가 되는 장애물이 있습니까? 또는 수직 이동 장치(엘리베이터, 개찰구, 에스컬레이터)가 있습니까? 다음 JSON 형식으로만 답하세요: { \"isObstacle\": true/false, \"title\": \"한글로 짧게 작성한 개체명\", \"desc\": \"한글로 구체적인 방해 요인이나 층수 범위 설명\", \"severity\": \"high\"/\"medium\"/\"low\" }"
        },
        {
          inlineData: {
            mimeType: file.type,
            data: cleanBase64
          }
        }
      ]
    }]
  };

  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini API Error: ${response.status} - ${errorText}`);
  }

  const data = await response.json();
  const rawText = data.candidates[0].content.parts[0].text;
  
  // JSON 추출
  const jsonMatch = rawText.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    return JSON.parse(jsonMatch[0]);
  } else {
    return {
      title: "제보된 이미지 분석 완료",
      desc: rawText,
      severity: "medium"
    };
  }
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = error => reject(error);
  });
}

// 파일명 기반의 모의(Mock) AI 분석기
function getMockAnalysisResult(fileName) {
  const lowerName = fileName.toLowerCase();
  
  if (lowerName.includes('stairs') || lowerName.includes('계단')) {
    return {
      title: "보도 육교 계단 (진입 차단)",
      desc: "지상 육교로 연결되는 계단이며 엘리베이터가 설치되어 있지 않습니다. 우회가 권장됩니다.",
      severity: "high"
    };
  } else if (lowerName.includes('block') || lowerName.includes('보도') || lowerName.includes('파손')) {
    return {
      title: "보도블록 침하 및 공사 구간",
      desc: "보도블록 노면이 심하게 파손되어 전동 휠체어 전복 위험 및 단차가 심합니다.",
      severity: "medium"
    };
  } else if (lowerName.includes('elevator') || lowerName.includes('엘리베이터') || lowerName.includes('ev')) {
    return {
      title: "2호선 환승 엘리베이터 확인",
      desc: "정확한 실시간 위치 확인 완료. 지하 2층(B2) 승강장에서 지하 1층(B1) 대합실로 다이렉트 통행 가능 확인.",
      severity: "low"
    };
  } else {
    // 기본 스마트 랜덤 장애물 매핑
    const presets = [
      {
        title: "불법 적치물 및 주차 차량",
        desc: "인도 위에 트럭이 주차되어 보행로 폭이 50cm 미만으로 협소해져 통행 불가.",
        severity: "medium"
      },
      {
        title: "배수구 덮개 휠체어 끼임 위험",
        desc: "배수구 쇠창살 틈새가 넓어 휠체어 바퀴나 시각장애인용 지팡이가 끼일 수 있습니다.",
        severity: "medium"
      },
      {
        title: "보행로 유효폭 부족 구간 (단차 발생)",
        desc: "인도 중간에 전신주가 설치되어 휠체어가 차도로 돌아서 가야 하는 위험 지역입니다.",
        severity: "high"
      }
    ];
    return presets[Math.floor(Math.random() * presets.length)];
  }
}

function addObstacleToSidebarList(obs) {
  const container = document.getElementById('reported-list');
  const emptyMsg = container.querySelector('.empty-list-msg');
  if (emptyMsg) emptyMsg.remove();

  const item = document.createElement('div');
  item.className = 'reported-item';
  
  const badgeClass = obs.severity === 'high' ? 'badge-high' : (obs.severity === 'medium' ? 'badge-medium' : 'badge-low');
  
  // 현재 시간 구하기
  const now = new Date();
  const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`;

  item.innerHTML = `
    <div class="reported-info">
      <span class="reported-title">${obs.title}</span>
      <span class="reported-time">신고 시각: ${timeStr}</span>
    </div>
    <span class="reported-badge ${badgeClass}">${obs.severity}</span>
  `;

  // 최상단에 추가
  container.insertBefore(item, container.firstChild);
}

// ----------------------------------------------------
// 5. 역사 내 수직 이동 가이드 & SVG 렌더링
// ----------------------------------------------------
function setupIndoorGuide() {
  const stationSelect = document.getElementById('station-select');
  stationSelect.addEventListener('change', (e) => {
    renderIndoorGuide(e.target.value);
  });

  // 초기값 렌더링
  renderIndoorGuide(stationSelect.value);
}

function renderIndoorGuide(stationId) {
  const data = INDOOR_DATA[stationId];
  if (!data) return;

  // 약도 및 상세 텍스트 바인딩
  document.getElementById('indoor-svg-canvas').innerHTML = data.svg;
  document.getElementById('indoor-dist').innerText = data.distance;
  document.getElementById('indoor-time').innerText = data.time;

  const stepsList = document.getElementById('direction-steps');
  stepsList.innerHTML = '';

  data.steps.forEach((step, idx) => {
    const item = document.createElement('li');
    item.className = `step-item ${idx === 0 ? 'active' : ''}`;
    
    // Lucide icon 바인딩을 위한 헤더 셋업
    let iconName = 'arrow-right';
    if (step.title.includes('엘리베이터') || step.title.includes('EV')) {
      iconName = 'arrow-up-down';
    } else if (step.title.includes('개찰구') || step.title.includes('게이트')) {
      iconName = 'credit-card';
    }

    item.innerHTML = `
      <div class="step-item-title">
        <i data-lucide="${iconName}" style="width:14px;height:14px;color:var(--elevator-color)"></i>
        <span>${step.title}</span>
      </div>
      <div class="step-item-desc">${step.desc}</div>
    `;
    stepsList.appendChild(item);
  });

  // Lucide 아이콘 초기화
  lucide.createIcons();
}

// ----------------------------------------------------
// 6. 설정 및 API 키 관리 시스템
// ----------------------------------------------------
function setupSettingsUI() {
  const modal = document.getElementById('settings-modal');
  const btnSettings = document.getElementById('btn-settings');
  const btnClose = document.getElementById('btn-close-settings');
  const btnSave = document.getElementById('btn-save-settings');

  const mapsInput = document.getElementById('maps-key-input');
  const geminiInput = document.getElementById('gemini-key-input');

  // 모달 열기 시 로컬 스토리지 키 표시
  btnSettings.addEventListener('click', () => {
    mapsInput.value = localStorage.getItem(STORAGE_MAPS_KEY) || '';
    geminiInput.value = localStorage.getItem(STORAGE_GEMINI_KEY) || '';
    modal.classList.remove('hidden');
  });

  btnClose.addEventListener('click', () => {
    modal.classList.add('hidden');
  });

  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.add('hidden');
  });

  btnSave.addEventListener('click', () => {
    const mapsKey = mapsInput.value.trim();
    const geminiKey = geminiInput.value.trim();

    if (mapsKey) {
      localStorage.setItem(STORAGE_MAPS_KEY, mapsKey);
    } else {
      localStorage.removeItem(STORAGE_MAPS_KEY);
    }

    if (geminiKey) {
      localStorage.setItem(STORAGE_GEMINI_KEY, geminiKey);
    } else {
      localStorage.removeItem(STORAGE_GEMINI_KEY);
    }

    modal.classList.add('hidden');
    
    // 페이지 새로고침하여 새로운 키 구성 로드
    window.location.reload();
  });
}

// ----------------------------------------------------
// 7. AI 우회 사유 브리핑 인사이트 생성기
// ----------------------------------------------------
function updateAIReasoningInsight() {
  const isWheelchair = document.getElementById('profile-wheelchair').checked;
  const isNoEscalator = document.getElementById('profile-no-escalator').checked;
  const isStroller = document.getElementById('profile-stroller').checked;
  const isLowVision = document.getElementById('profile-low-vision').checked;

  const card = document.getElementById('ai-reason-card');
  const body = document.getElementById('ai-reason-body');

  const activeProfiles = [];
  if (isWheelchair) activeProfiles.push('wheelchair');
  if (isNoEscalator) activeProfiles.push('no-escalator');
  if (isStroller) activeProfiles.push('stroller');
  if (isLowVision) activeProfiles.push('low-vision');

  if (activeProfiles.length === 0) {
    card.classList.add('hidden');
    return;
  }

  card.classList.remove('hidden');
  body.innerHTML = '';

  const routeData = DEMO_ROUTES[currentRouteId];

  // 1. 휠체어 이용자 인사이트
  if (isWheelchair) {
    let wheelchairObstacles = routeData.obstacles.filter(o => o.severity === 'high');
    let obsText = wheelchairObstacles.map(o => `"${o.title}"`).join(', ') || "제보된 단차 구간";
    
    const bypassStatText = routeData.stats.wheelchair || routeData.stats.bypass || "우회";
    
    const div = document.createElement('div');
    div.className = 'reason-item';
    div.innerHTML = `
      <div class="reason-title">
        <i data-lucide="accessibility" style="width:14px;height:14px;color:var(--bypass-color)"></i>
        <span>휠체어 진입 불가 회피</span>
      </div>
      <div class="reason-desc">
        일반 경로상의 <strong>${obsText}</strong> 구간은 단차가 심해 전복 및 추락 위험이 있습니다. 계단을 완전히 배제하고 엘리베이터 및 완만한 경사로를 포함한 우회로를 <strong>${bypassStatText.split(' ')[0]}로 신속 매핑</strong>하였습니다.
      </div>
    `;
    body.appendChild(div);
  }

  // 2. 에스컬레이터 탑승 불가 인사이트
  if (isNoEscalator) {
    const div = document.createElement('div');
    div.className = 'reason-item';
    div.innerHTML = `
      <div class="reason-title">
        <i data-lucide="arrow-up-down" style="width:14px;height:14px;color:var(--bypass-color)"></i>
        <span>수직 승강기 전용 통로 가이드 (에스컬레이터 차단)</span>
      </div>
      <div class="reason-desc">
        에스컬레이터의 좁은 발판이나 계단 탑승이 불가능하여, 실내 수직 이동 경로에서 에스컬레이터를 원천 차단하고 <strong>장애인 대응 엘리베이터로만 수직 이동</strong>하도록 설계된 동선입니다.
      </div>
    `;
    body.appendChild(div);
  }

  // 3. 유모차 동반 인사이트
  if (isStroller) {
    let strollerObstacles = routeData.obstacles.filter(o => o.severity === 'medium');
    let obsText = strollerObstacles.map(o => `"${o.title}"`).join(', ') || "보도 손상 구간";
    
    const div = document.createElement('div');
    div.className = 'reason-item';
    div.innerHTML = `
      <div class="reason-title">
        <i data-lucide="baby" style="width:14px;height:14px;color:var(--bypass-color)"></i>
        <span>유모차 안전 주행 안전로 탐색</span>
      </div>
      <div class="reason-desc">
        유모차 바퀴가 쉽게 끼거나 충격을 유발하는 <strong>${obsText} (파손된 보도블록/배수구 등)</strong> 도로를 우회합니다. 턱이 낮고 보도가 평탄하게 관리되는 무장애 주행 인도 위주로 가이드합니다.
      </div>
    `;
    body.appendChild(div);
  }

  // 4. 시각 장애 인사이트
  if (isLowVision) {
    const div = document.createElement('div');
    div.className = 'reason-item';
    div.innerHTML = `
      <div class="reason-title">
        <i data-lucide="eye-off" style="width:14px;height:14px;color:var(--bypass-color)"></i>
        <span>시각장애인 안전 보행 안내 (음향신호기 가동)</span>
      </div>
      <div class="reason-desc">
        인도 상의 **점자 블록이 확충된 보행로**와 시각장애인용 **음향신호기가 연동된 횡단보도**로 유도합니다. 모바일 앱 환경 연동 시 음성 안내(TTS)가 실시간 동기화되어 방향 정보가 음성으로 지원됩니다.
      </div>
    `;
    body.appendChild(div);
  }

  lucide.createIcons();
}

// ----------------------------------------------------
// 8. 실시간 실제 경로 검색 엔진 (OSM Nominatim & OSRM)
// ----------------------------------------------------

// 두 위경도 좌표 간의 거리 계산 (하버사인 공식 - 미터 단위)
function getDistanceBetweenCoords(c1, c2) {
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
function checkPathObstacleCollision(path, obstacle) {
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
function geocodeAddress(query) {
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
function fetchGoogleRoute(waypoints) {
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

// 메인 실시간 실제 검색 경로 탐색 핸들러
async function executeCustomRouteSearch() {
  const startInput = document.getElementById('route-start').value.trim();
  const endInput = document.getElementById('route-end').value.trim();

  if (!startInput || !endInput) {
    alert("출발지와 도착지를 입력해 주세요.");
    return;
  }

  // AI 로딩바 표시
  const loadingEl = document.getElementById('ai-loading');
  if (loadingEl) {
    loadingEl.classList.remove('hidden');
    const pText = loadingEl.querySelector('p');
    if (pText) pText.innerText = "구글 Geocoding 및 Directions API로 도보 경로 탐색 중...";
  }

  try {
    // 1. 구글 지오코딩 수행
    const startResult = await geocodeAddress(startInput);
    if (!startResult) {
      alert(`출발지 "${startInput}"을(를) 찾을 수 없습니다. 명칭을 확인해 주세요.`);
      return;
    }
    const endResult = await geocodeAddress(endInput);
    if (!endResult) {
      alert(`도착지 "${endInput}"을(를) 찾을 수 없습니다. 명칭을 확인해 주세요.`);
      return;
    }

    // 2. 구글 일반 최단 보행 경로 호출
    const normalRoute = await fetchGoogleRoute([startResult, endResult]);
    if (!normalRoute) {
      alert("출발지와 도착지 간의 보행 경로를 탐색할 수 없습니다.");
      return;
    }

    // 3. 경로선 주변 장애물 충돌 검사
    // 현재 지도에 배치되어 등록된 모든 장애물 취합 (정적 장애물 + 사용자 제보 장애물)
    const currentRoute = DEMO_ROUTES[currentRouteId];
    let allObstacles = [];
    if (currentRoute && currentRoute.obstacles) {
      allObstacles = [...currentRoute.obstacles];
    }
    allObstacles = [...allObstacles, ...userReportedObstacles];

    let collidedObstacles = [];
    allObstacles.forEach(obs => {
      const dist = checkPathObstacleCollision(normalRoute.coordinates, obs);
      if (dist < 100) { // 100미터 이내 장애물 충돌로 판정
        collidedObstacles.push(obs);
      }
    });

    // 4. 상황별 우회 경로 생성
    let wheelchairRoute = null;
    let noEscalatorRoute = null;
    let strollerRoute = null;
    let lowVisionRoute = null;

    // 만약 경로 상 충돌한 장애물이 존재한다면 구글 Directions를 경유지(Waypoint) 우회로 유도
    if (collidedObstacles.length > 0) {
      console.log(`경로 상 충돌 장애물 감지됨 (${collidedObstacles.length}개). 구글 우회 재라우팅을 시도합니다.`);
      const mainObs = collidedObstacles[0];
      
      // 휠체어 우회용 경유지 (북동쪽 - 최소 반경 약 40m 우회)
      const wpWheelchair = { lat: mainObs.lat + 0.00035, lng: mainObs.lng + 0.00035 };
      wheelchairRoute = await fetchGoogleRoute([startResult, wpWheelchair, endResult]);

      // 에스컬레이터 불가 우회용 경유지 (북서쪽 - 최소 반경 약 30m 우회)
      const wpNoEsc = { lat: mainObs.lat + 0.00025, lng: mainObs.lng - 0.0003 };
      noEscalatorRoute = await fetchGoogleRoute([startResult, wpNoEsc, endResult]);

      // 유모차 우회용 경유지 (남동쪽 - 최소 반경 약 30m 우회)
      const wpStroller = { lat: mainObs.lat - 0.00025, lng: mainObs.lng + 0.0003 };
      strollerRoute = await fetchGoogleRoute([startResult, wpStroller, endResult]);

      // 시각장애 우회용 경유지 (남서쪽 - 최소 반경 약 30m 우회)
      const wpLowVision = { lat: mainObs.lat - 0.0003, lng: mainObs.lng - 0.00025 };
      lowVisionRoute = await fetchGoogleRoute([startResult, wpLowVision, endResult]);
    }

    // 예비용 Jitter 우회 처리 (오류/미감지 대비 모양 다각화 및 단거리 미세 튜닝)
    const latMid = (startResult.lat + endResult.lat) / 2;
    const lngMid = (startResult.lng + endResult.lng) / 2;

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

    // 5. 'custom' 경로 데이터셋 생성
    DEMO_ROUTES['custom'] = {
      name: `[검색] ${startInput} ↔ ${endInput}`,
      center: { lat: latMid, lng: lngMid },
      zoom: 15,
      normalPath: normalRoute.coordinates,
      wheelchairPath: wheelchairRoute.coordinates,
      noEscalatorPath: noEscalatorRoute.coordinates,
      strollerPath: strollerRoute.coordinates,
      lowVisionPath: lowVisionRoute.coordinates,
      obstacles: collidedObstacles,
      landmarks: [
        { title: `출발지: ${startInput}`, lat: startResult.lat, lng: startResult.lng, type: "slope", desc: "검색 시작점" },
        { title: `도착지: ${endInput}`, lat: endResult.lat, lng: endResult.lng, type: "slope", desc: "검색 목적지" }
      ],
      stats: {
        normal: `${normalRoute.distance}m / 도보 ${normalRoute.duration}분`,
        wheelchair: `${wheelchairRoute.distance}m / 휠체어 ${wheelchairRoute.duration}분`,
        noEscalator: `${noEscalatorRoute.distance}m / 도보 ${noEscalatorRoute.duration}분`,
        stroller: `${strollerRoute.distance}m / 도보 ${strollerRoute.duration}분`,
        lowVision: `${lowVisionRoute.distance}m / 도보 ${lowVisionRoute.duration}분`
      }
    };

    // 6. 상태 교체 및 맵 리로드
    currentRouteId = 'custom';
    
    // 강제로 보행 약자 토글을 켜서 우회 경로가 바로 드러나게 유도
    document.getElementById('profile-wheelchair').checked = true;
    document.getElementById('profile-no-escalator').checked = true;

    refreshMapLayers();

    // 지도를 검색 위치 영역으로 크기 조정
    if (mapType === 'leaflet' && leafletMapInstance) {
      const bounds = L.latLngBounds([
        [startResult.lat, startResult.lng],
        [endResult.lat, endResult.lng]
      ]);
      leafletMapInstance.fitBounds(bounds, { padding: [50, 50] });
    } else if (mapType === 'google' && googleMapInstance) {
      const bounds = new google.maps.LatLngBounds();
      bounds.extend(startResult);
      bounds.extend(endResult);
      googleMapInstance.fitBounds(bounds, 50);
    }

  } catch (err) {
    alert("실시간 경로 탐색 실패: " + err.message);
    console.error(err);
  } finally {
    if (loadingEl) {
      loadingEl.classList.add('hidden');
      const pText = loadingEl.querySelector('p');
      if (pText) pText.innerText = "AI가 이미지에서 장애물을 분석하고 있습니다...";
    }
  }
}
