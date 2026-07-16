// 데모용 정적 경로 데이터 (신도림역 & 강남역 & 홍대입구역)
export const DEMO_ROUTES = {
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
  },
  route4: {
    name: "동대입구역 5번 출구 ↔ 신라호텔 로비",
    center: { lat: 37.5574, lng: 127.0053 },
    zoom: 17,
    normalPath: [
      { lat: 37.558348, lng: 127.004833 }, // 동대입구역 5번 출구
      { lat: 37.558130, lng: 127.005110 }, // 정문 진입
      { lat: 37.557400, lng: 127.005300 }, // 야외 계단 지름길 진입 (휠체어 진입 불가 단차)
      { lat: 37.556600, lng: 127.005400 }, // 가파른 직선 계단 구간
      { lat: 37.555700, lng: 127.005500 }  // 신라호텔 로비 도착 (총 380m 최단거리)
    ],
    // 휠체어 우회로: 야외 계단 장애물을 회피하여 지그재그 완만 경사 야외 정원길로 우회 (총 450m)
    wheelchairPath: [
      { lat: 37.558348, lng: 127.004833 }, // 동대입구역 5번 출구
      { lat: 37.558130, lng: 127.005110 }, // 정문 슬로프 연결 통로
      { lat: 37.557700, lng: 127.005450 }, // 주차장 앞 완만 회전로 경유
      { lat: 37.556900, lng: 127.005600 },
      { lat: 37.556200, lng: 127.005500 }, // 지그재그 야외정원 경사 슬로프
      { lat: 37.555700, lng: 127.005500 }  // 신라호텔 로비 도착
    ],
    noEscalatorPath: [
      { lat: 37.558348, lng: 127.004833 },
      { lat: 37.558130, lng: 127.005110 },
      { lat: 37.557300, lng: 127.005200 },
      { lat: 37.556500, lng: 127.005300 },
      { lat: 37.555700, lng: 127.005500 }
    ],
    strollerPath: [
      { lat: 37.558348, lng: 127.004833 },
      { lat: 37.558130, lng: 127.005110 },
      { lat: 37.557500, lng: 127.005400 },
      { lat: 37.556600, lng: 127.005500 },
      { lat: 37.555700, lng: 127.005500 }
    ],
    lowVisionPath: [
      { lat: 37.558348, lng: 127.004833 },
      { lat: 37.558130, lng: 127.005110 },
      { lat: 37.557100, lng: 127.005150 }, // 안내 점자 블록 완비 동선
      { lat: 37.556000, lng: 127.005350 },
      { lat: 37.555700, lng: 127.005500 }
    ],
    obstacles: [
      {
        id: "obs_shilla_stairs",
        title: "호텔 야외 직선 연결 계단 (단차 7m)",
        lat: 37.557400,
        lng: 127.005300,
        severity: "high",
        desc: "호텔 야외 정원으로 올라가는 높은 화강암 계단 구간으로 휠체어/유모차 전면 통행 불가능."
      },
      {
        id: "obs_shilla_gate",
        title: "호텔 외곽 도로변 인도 보도블록 유실 구역",
        lat: 37.558100,
        lng: 127.006800,
        severity: "medium",
        desc: "하수관 긴급 보수공사로 인도 파손 및 임시 덮개 보도. 바퀴가 걸려 넘어지거나 바퀴 빠짐 우려가 크므로 우회가 절대적 권장됨."
      }
    ],
    landmarks: [
      {
        title: "동대입구역 5번 출구 엘리베이터 (장충체육관 앞)",
        lat: 37.558348,
        lng: 127.004833,
        type: "elevator",
        desc: "대합실(B1F)에서 지하 계단을 피하고 안전하게 도로 지상층(1F)으로 출입 가능한 무장애 이동 수단."
      },
      {
        title: "정문 차량 차단 게이트 슬로프 우회로",
        lat: 37.558130,
        lng: 127.005110,
        type: "slope",
        desc: "계단 없이 호텔 진입로로 안전하게 이동할 수 있는 단차 제거 경사로."
      },
      {
        title: "신라호텔 야외 정원 완만 슬로프 산책로",
        lat: 37.556300,
        lng: 127.005400,
        type: "slope",
        desc: "호텔 정문 인도에서 신라호텔 로비(높은 지대)까지 휠체어나 유모차가 미끄러지지 않게 이동 가능하도록 완만한 경사 지그재그 보행 슬로프."
      }
    ],
    stats: { 
      normal: "380m / 도보 5분 (야외 계단 지름길)", 
      wheelchair: "450m / 휠체어 7분 (완만 경사 우회)",
      noEscalator: "410m / 도보 6분",
      stroller: "440m / 도보 6분",
      lowVision: "460m / 도보 7분"
    }
  }
};

// 역사 내 실내 길안내 데이터
export const INDOOR_DATA = {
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
        <line x1="20" y1="30" x2="380" y2="30" stroke="#1e293b" stroke-width="2" stroke-dasharray="4 4" />
        <line x1="20" y1="90" x2="380" y2="90" stroke="#1e293b" stroke-width="2" stroke-dasharray="4 4" />
        <line x1="20" y1="150" x2="380" y2="150" stroke="#1e293b" stroke-width="2" stroke-dasharray="4 4" />
        <text x="25" y="25" fill="#94a3b8" font-size="10" font-family="monospace">1F 지상 광장</text>
        <text x="25" y="85" fill="#94a3b8" font-size="10" font-family="monospace">B1 대합실 / 개찰구</text>
        <text x="25" y="145" fill="#94a3b8" font-size="10" font-family="monospace">B2 지하철 승강장</text>
        <line x1="120" y1="90" x2="120" y2="150" stroke="#06b6d4" stroke-width="3" stroke-linecap="round" />
        <line x1="280" y1="30" x2="280" y2="90" stroke="#06b6d4" stroke-width="3" stroke-linecap="round" />
        <rect x="180" y="80" width="40" height="20" rx="4" fill="#6366f1" opacity="0.8"/>
        <text x="185" y="93" fill="white" font-size="8" font-weight="bold">개찰구</text>
        <path d="M 60 150 L 120 150 L 120 90 L 180 90 M 220 90 L 280 90 L 280 30 L 340 30" fill="none" stroke="#10b981" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="6 3" />
        <circle cx="60" cy="150" r="6" fill="#ef4444" />
        <circle cx="120" cy="150" r="5" fill="#06b6d4" />
        <circle cx="120" cy="90" r="5" fill="#06b6d4" />
        <circle cx="280" cy="90" r="5" fill="#06b6d4" />
        <circle cx="280" cy="30" r="5" fill="#06b6d4" />
        <circle cx="340" cy="30" r="6" fill="#10b981" />
        <text x="110" y="130" fill="#06b6d4" font-size="8" font-weight="bold">EV #3</text>
        <text x="270" y="70" fill="#06b6d4" font-size="8" font-weight="bold">EV #7</text>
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
        <line x1="160" y1="90" x2="160" y2="150" stroke="#06b6d4" stroke-width="3" />
        <line x1="300" y1="30" x2="300" y2="90" stroke="#06b6d4" stroke-width="3" />
        <rect x="200" y="80" width="40" height="20" rx="4" fill="#6366f1" opacity="0.8"/>
        <text x="205" y="93" fill="white" font-size="8" font-weight="bold">개찰구</text>
        <path d="M 50 150 L 160 150 L 160 90 L 200 90 M 240 90 L 300 90 L 300 30 L 350 30" fill="none" stroke="#10b981" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="6 3" />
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
        <line x1="140" y1="90" x2="140" y2="150" stroke="#06b6d4" stroke-width="3" />
        <line x1="260" y1="30" x2="260" y2="90" stroke="#06b6d4" stroke-width="3" />
        <rect x="180" y="80" width="40" height="20" rx="4" fill="#6366f1" opacity="0.8"/>
        <text x="185" y="93" fill="white" font-size="8" font-weight="bold">개찰구</text>
        <path d="M 60 150 L 140 150 L 140 90 L 180 90 M 220 90 L 260 90 L 260 30 L 330 30" fill="none" stroke="#10b981" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="6 3" />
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
  },
  dongdae: {
    steps: [
      { title: "동대입구역 3호선 승강장 하차", desc: "장충체육관 및 신라호텔 방면 표지판을 따라 내부 무장애 엘리베이터를 탑승하여 B1F 대합실로 승강합니다." },
      { title: "대합실 무장애 자동 슬라이딩 개찰구 통과", desc: "대합실 왼쪽 끝에 설치된 넓은 패밀리/교통약자 겸용 프리패스 게이트를 태그하여 통과합니다." },
      { title: "5번 출구 앞 전용 엘리베이터 탑승", desc: "체육관 연계용 지상 전용 5번 출구 엘리베이터를 타고 1F 인도 광장으로 무장애 수직 연계 이동합니다." },
      { title: "정문 초입 완만 인도 슬로프 진입", desc: "하차 후 장충체육관 앞 광장을 거쳐 신라호텔 차량 게이트 안쪽의 보행자 슬로프 인도로 수평 진입합니다." }
    ],
    distance: "90m",
    time: "약 3분",
    svg: `
      <svg viewBox="0 0 400 180" width="100%" height="100%">
        <line x1="20" y1="30" x2="380" y2="30" stroke="#1e293b" stroke-width="2" stroke-dasharray="4 4" />
        <line x1="20" y1="90" x2="380" y2="90" stroke="#1e293b" stroke-width="2" stroke-dasharray="4 4" />
        <line x1="20" y1="150" x2="380" y2="150" stroke="#1e293b" stroke-width="2" stroke-dasharray="4 4" />
        <text x="25" y="25" fill="#94a3b8" font-size="10" font-family="monospace">1F 지상 (5번출구)</text>
        <text x="25" y="85" fill="#94a3b8" font-size="10" font-family="monospace">B1 대합실 / 개찰구</text>
        <text x="25" y="145" fill="#94a3b8" font-size="10" font-family="monospace">B2 3호선 승강장</text>
        <line x1="130" y1="90" x2="130" y2="150" stroke="#06b6d4" stroke-width="3" />
        <line x1="270" y1="30" x2="270" y2="90" stroke="#06b6d4" stroke-width="3" />
        <rect x="180" y="80" width="40" height="20" rx="4" fill="#6366f1" opacity="0.8"/>
        <text x="185" y="93" fill="white" font-size="8" font-weight="bold">개찰구</text>
        <path d="M 60 150 L 130 150 L 130 90 L 180 90 M 220 90 L 270 90 L 270 30 L 340 30" fill="none" stroke="#10b981" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="6 3" />
        <circle cx="60" cy="150" r="6" fill="#ef4444" />
        <circle cx="130" cy="150" r="5" fill="#06b6d4" />
        <circle cx="130" cy="90" r="5" fill="#06b6d4" />
        <circle cx="270" cy="90" r="5" fill="#06b6d4" />
        <circle cx="270" cy="30" r="5" fill="#06b6d4" />
        <circle cx="340" cy="30" r="6" fill="#10b981" />
        <text x="115" y="130" fill="#06b6d4" font-size="8" font-weight="bold">EV #1</text>
        <text x="255" y="70" fill="#06b6d4" font-size="8" font-weight="bold">EV #5</text>
        <text x="50" y="165" fill="#f3f4f6" font-size="9">승강장 출발</text>
        <text x="310" y="45" fill="#f3f4f6" font-size="9">지상 5번출구</text>
      </svg>
    `
  }
};
