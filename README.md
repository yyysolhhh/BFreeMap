# 🦽 장벽 없는 길 (Barrier-Free Navigation) 
### 💡 AI 기반 보행 약자 맞춤형 실시간 우회 내비게이션 플랫폼

[![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5.3-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Google Maps](https://img.shields.io/badge/Google_Maps_API-v3-4285F4?logo=google-maps&logoColor=white)](https://developers.google.com/maps)
[![Gemini](https://img.shields.io/badge/Gemini_2.5_Flash-AI_Vision-9B51E0?logo=google-gemini&logoColor=white)](https://deepmind.google/technologies/gemini/)

일반적인 차량/성인 중심의 지도 내비게이션이 담지 못하는 **인도 단차, 파손 보도블록, 휠체어 진입 불가 계단** 등의 보행 장애물들을 실시간으로 분석하고, 교통약자별 최적의 우회 보행로를 안내하는 혁신적인 지능형 웹 서비스입니다.

---

## 💻 1. 핵심 탑재 기술 및 AI 아키텍처

### 🤖 Gemini 2.5 Flash 실시간 AI 장애물 비전 분석
* **멀티모달 이미지 판독**: 사용자가 업로드한 보행로 제보 사진에서 위험 장애물(계단, 보도블록 파손, 턱, 공사 구역 등)을 실시간으로 감지하고 식별합니다.
* **위험 레벨화**: 감지된 장애물에 대해 한글 상세 묘사와 함께 **위험 등급(HIGH, MEDIUM, LOW)** 및 우회 가이드를 정형화된 JSON 데이터로 정밀 추출합니다.
* **이중화 폴백 시스템**: API Key 미등록 또는 네트워크 지연 상황에 대응하여, 파일 정보 및 사전에 분석 완료된 학습 모델 세트를 기반으로 하는 안정적인 스마트 폴백(Fallback Simulation)을 제공합니다.

### 🌐 EXIF 기반 촬영지 추적 & Geolocation
* **자동 좌표 바인딩**: `exif-js`를 연동하여 사용자가 업로드한 제보 사진에 포함된 촬영 장소의 **실시간 GPS 위/경도 메타데이터**를 정밀하게 추출, 지도 상에 즉각 장애물 아이콘으로 매핑합니다.
* **현재 위치 동의**: 사진의 GPS 위치 정보가 유실되었거나 누락된 경우에는 브라우저의 `navigator.geolocation` 수동 동의를 획득하여 실시간 현재 사용자의 보행 위치를 기준으로 제보를 기록합니다.

### 🗺️ 이중 지도 렌더링 엔진 (Dual-Engine Fallback)
* **Google Maps Advanced Marker**: 구글 클라우드 플랫폼의 최신 규격인 `AdvancedMarkerElement` 및 `DEMO_MAP_ID` 테마 마킹 커스텀 시스템을 완벽히 수용하여 구현했습니다.
* **Leaflet OpenStreetMap 백업**: 구글 지도 API 통신이 지연되거나 커스텀 API 키가 없을 때를 대비하여 오픈소스 지도 라이브러리인 `Leaflet.js` 및 `OpenStreetMap (OSM)` 다크 모드 뷰어로 완전 자동 대체 가동되도록 고도의 하이브리드 보증 설계를 완료했습니다.

### 📈 스마트 우회 재라우팅 알고리즘 (Bypassing Waypoint Bending)
* 지도 상에 로드된 보행 네트워크 경로 궤적과 활성화된 장애물 좌표들의 최단 거리를 실시간으로 전수 검사합니다.
* 보행로 반경 **100m 이내에 위협 장애물이 탐지되는 경우**, 해당 장애물을 피해 안전하게 돌아서 갈 수 있는 **우회 경유지(Waypoint - 약 30m~40m 편차 오프셋)**를 실시간 자동 연산하고 `출발지 → 우회 경유지 → 도착지` 3점 라우팅으로 자동 보정하여 안전한 굴절 우회 궤적을 실시간으로 그려 줍니다.

---

## 🛠️ 2. 사용 기술 스택 (Technology Stack)

- **Frontend Core**: `React 18 (SPA)`, `Vite 5 (HMR 지원)`, `JavaScript (ES6+)`
- **UI & Iconography**: `Vanilla CSS (글래스모피즘, 네온 글로잉 스타일링)`, `Lucide React (고해상도 벡터 아이콘)`
- **Mapping & Geolocation**: `Google Maps Platform JS SDK`, `Leaflet.js`, `OpenStreetMap Nominatim / OSRM Foot API`
- **Image Metadata**: `Exif-js (GPS 파서)`
- **AI Processing**: `Google AI Studio Gemini API (gemini-2.5-flash)`

---

## 🎨 3. 화면 UI/UX 디자인 테마

* **네온 글로우 다크 모드 (Premium Dark Neon Theme)**: 야간 시인성 극대화 및 미학적인 premium 무드를 위해 딥 블루 및 챠콜 계열의 다크 스킨을 적용했습니다.
* **글래스모피즘 (Glassmorphism)**: 투명 카드 레이아웃과 제어패널 영역에 정교한 반투명 백드롭 필터(`backdrop-filter: blur`) 효과를 줘서 입체적인 지도 투영 효과를 연출했습니다.
* **보행 프로필별 네온 컬러 코딩**:
  - **휠체어 이용 경로**: 네온 그린 (`#10b981`)
  - **수직 승강기 중심 경로**: 네온 사이언 (`#06b6d4`)
  - **유모차 평탄 보행로**: 라임 그린 (`#84cc16`)
  - **시각장애 유도 횡단로**: 연보라 인디고 (`#818cf8`)

---

## 🚀 4. 테스트 및 구동 가이드 (Installation & Run)

### 1) 환경 변수 설정
프로젝트 루트 폴더에 `.env` 파일을 생성하고 발급받은 API 키를 입력합니다 (Vite가 컴파일 타임에 안전하게 주입합니다).
```env
GOOGLE_MAPS_API_KEY=your_google_maps_key
GEMINI_API_KEY=your_gemini_vision_key
```

### 2) 의존성 설치 및 로컬 서버 실행
```bash
# 1. 프로젝트 패키지 의존성 내려받기
npm install

# 2. 고속 Vite 개발 가상 서버 기동 (8080 포트)
npm run dev
```

### 3) 실제 시나리오 시연 가이드
1. 브라우저로 `http://localhost:8080`에 접속합니다.
2. 출발지에 `서울역`, 도착지에 `남대문시장`을 입력하고 **'경로 탐색'**을 누르면 정밀 보행 보도 궤적이 산출됩니다.
3. 경로 위에 임의로 마우스 좌클릭을 하거나 장애물 사진(`stairs.jpg` 등)을 드래그하여 등록해 보세요.
4. 좌측 사이드바의 **'휠체어 이용자'** 혹은 **'유모차 동반자'** 보행 프로필 스위치를 활성화하면, 실시간 우회 궤적 및 AI 우회 회피 사유 분석 브리핑이 역동적으로 업데이트되는 모습을 확인하실 수 있습니다.
