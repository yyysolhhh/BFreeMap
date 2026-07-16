import React, { useRef, useState } from 'react';
import { User, BrainCircuit, Camera, UploadCloud, Accessibility, ArrowUpDown, Baby, EyeOff, AlertTriangle } from 'lucide-react';
import { analyzeWithGeminiVision } from '../services/geminiService';
import { DEMO_ROUTES } from '../constants/routes';

export default function SidebarLeft({
  profiles,
  onProfileChange,
  currentRouteId,
  reportedObstacles,
  onObstacleReported,
  geminiApiKey,
  mapInstance,
  mapType
}) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const fileInputRef = useRef(null);

  // 1. EXIF GPS 위치정보 추출 도우미
  const getExifLocation = (file) => {
    return new Promise((resolve) => {
      const EXIF = window.EXIF;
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
  };

  // 2. 브라우저 실시간 위치정보 동의 및 추출 도우미
  const getUserCurrentLocation = () => {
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
  };

  // 3. 데모용 모의(Mock) AI 분석기
  const getMockAnalysisResult = (fileName) => {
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
  };

  // 4. 이미지 업로드 실행 처리기
  const handleImageUpload = async (file) => {
    setIsAnalyzing(true);

    try {
      // 1) 위치 정보 추출 시도
      let location = await getExifLocation(file);
      let locationSource = "사진 EXIF 위치정보";

      if (!location) {
        console.log("사진에 GPS 메타데이터가 없습니다. 실시간 위치 정보를 요청합니다.");
        location = await getUserCurrentLocation();
        locationSource = "사용자 실시간 동의 위치";
      }

      if (!location) {
        const currentRoute = DEMO_ROUTES[currentRouteId];
        const offsetLat = (Math.random() - 0.5) * 0.001;
        const offsetLng = (Math.random() - 0.5) * 0.001;
        location = {
          lat: currentRoute.center.lat + offsetLat,
          lng: currentRoute.center.lng + offsetLng
        };
        locationSource = "기본 지도 좌표(위치 정보 없음)";
      }

      // 2.5초 간 AI 분석 중인 시각 효과 연출
      await new Promise(resolve => setTimeout(resolve, 2500));

      let analysisResult = null;
      if (geminiApiKey) {
        analysisResult = await analyzeWithGeminiVision(file, geminiApiKey);
      } else {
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

      // 부모 컴포넌트에 업로드 전달 및 프로필 강제 켜기 트리거
      onObstacleReported(newObstacle, location);

    } catch (err) {
      alert("AI 이미지 분석 도중 오류가 발생했습니다: " + err.message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // 5. 드래그앤드롭 핸들러
  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      handleImageUpload(files[0]);
    }
  };

  const handleFileChange = (e) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleImageUpload(files[0]);
    }
  };

  // AI 분석 브리핑 노출 연산
  const activeProfilesCount = Object.values(profiles).filter(Boolean).length;
  const currentRoute = DEMO_ROUTES[currentRouteId] || DEMO_ROUTES.route1;

  return (
    <aside className="sidebar-left">
      {/* 1. 보행 프로필 카드 */}
      <section className="card profile-card">
        <div className="card-header">
          <User size={18} />
          <h2>개인 보행 프로필</h2>
        </div>
        <div className="card-body">
          <div className="profile-options">
            <label className="toggle-control">
              <input 
                type="checkbox" 
                checked={profiles.wheelchair}
                onChange={(e) => onProfileChange('wheelchair', e.target.checked)}
              />
              <span className="control-indicator"></span>
              <span className="control-label">휠체어 이용자</span>
            </label>
            
            <label className="toggle-control">
              <input 
                type="checkbox" 
                checked={profiles.noEscalator}
                onChange={(e) => onProfileChange('noEscalator', e.target.checked)}
              />
              <span className="control-indicator"></span>
              <span className="control-label">에스컬레이터 탑승 불가 (엘리베이터 필수)</span>
            </label>

            <label className="toggle-control">
              <input 
                type="checkbox" 
                checked={profiles.stroller}
                onChange={(e) => onProfileChange('stroller', e.target.checked)}
              />
              <span className="control-indicator"></span>
              <span className="control-label">유모차 동반</span>
            </label>

            <label className="toggle-control">
              <input 
                type="checkbox" 
                checked={profiles.lowVision}
                onChange={(e) => onProfileChange('lowVision', e.target.checked)}
              />
              <span className="control-indicator"></span>
              <span className="control-label">시각 장애 (음성 가이드 활성화)</span>
            </label>
          </div>
        </div>
      </section>

      {/* 2. AI 우회 경로 분석 인사이트 (활성화된 프로필이 있을 때만 렌더링) */}
      {activeProfilesCount > 0 && (
        <section className="card reason-card" id="ai-reason-card">
          <div className="card-header">
            <BrainCircuit size={18} style={{ color: 'var(--bypass-color)' }} />
            <h2 style={{ color: 'var(--bypass-color)' }}>AI 우회 경로 분석 인사이트</h2>
          </div>
          <div className="card-body" id="ai-reason-body">
            {profiles.wheelchair && (
              <div className="reason-item">
                <div className="reason-title">
                  <Accessibility size={14} style={{ color: 'var(--bypass-color)' }} />
                  <span>휠체어 진입 불가 회피</span>
                </div>
                <div className="reason-desc">
                  일반 경로상의 <strong>{
                    currentRoute.obstacles.filter(o => o.severity === 'high').map(o => `"${o.title}"`).join(', ') || "제보된 단차 구간"
                  }</strong>은 단차가 심해 전복 및 추락 위험이 있습니다. 계단을 완전히 배제하고 엘리베이터 및 완만한 경사로를 포함한 우회로를 <strong>{
                    (currentRoute.stats.wheelchair || "우회").split(' ')[0]
                  }로 신속 매핑</strong>하였습니다.
                </div>
              </div>
            )}

            {profiles.noEscalator && (
              <div className="reason-item">
                <div className="reason-title">
                  <ArrowUpDown size={14} style={{ color: 'var(--bypass-color)' }} />
                  <span>수직 승강기 전용 통로 가이드 (에스컬레이터 차단)</span>
                </div>
                <div className="reason-desc">
                  에스컬레이터의 좁은 발판이나 계단 탑승이 불가능하여, 실내 수직 이동 경로에서 에스컬레이터를 원천 차단하고 <strong>장애인 대응 엘리베이터로만 수직 이동</strong>하도록 설계된 동선입니다.
                </div>
              </div>
            )}

            {profiles.stroller && (
              <div className="reason-item">
                <div className="reason-title">
                  <Baby size={14} style={{ color: 'var(--bypass-color)' }} />
                  <span>유모차 안전 주행 안전로 탐색</span>
                </div>
                <div className="reason-desc">
                  유모차 바퀴가 쉽게 끼거나 충격을 유발하는 <strong>{
                    currentRoute.obstacles.filter(o => o.severity === 'medium').map(o => `"${o.title}"`).join(', ') || "보도 손상 구간"
                  } (파손된 보도블록/배수구 등)</strong> 도로를 우회합니다. 턱이 낮고 보도가 평탄하게 관리되는 무장애 주행 인도 위주로 가이드합니다.
                </div>
              </div>
            )}

            {profiles.lowVision && (
              <div className="reason-item">
                <div className="reason-title">
                  <EyeOff size={14} style={{ color: 'var(--bypass-color)' }} />
                  <span>시각장애인 안전 보행 안내 (음향신호기 가동)</span>
                </div>
                <div className="reason-desc">
                  횡단 신호가 잦거나 음향 유도 장치가 결합되지 않은 광장, 일반 이면도로를 전면 배제합니다. 지자체 인증 점자 보도블록이 온전히 보존되고 <strong>교차로용 음향 신호 유도 장치</strong>가 정상 탑재된 대로변을 우선 연계 가이드합니다.
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 3. AI 실시간 장애물 제보 카드 */}
      <section className="card upload-card">
        <div className="card-header">
          <Camera size={18} />
          <h2>AI 실시간 장애물 제보</h2>
        </div>
        <div className="card-body">
          <p className="section-desc">사진을 업로드하면 AI가 위험 요소와 위험도를 자동 분석하여 즉시 지도에 제보합니다.</p>
          
          <div 
            id="drop-zone" 
            className="upload-drop-zone"
            onClick={() => fileInputRef.current && fileInputRef.current.click()}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            style={{
              borderColor: isDragOver ? 'var(--accent-color)' : 'rgba(255, 255, 255, 0.15)',
              background: isDragOver ? 'rgba(99, 102, 241, 0.08)' : 'rgba(255, 255, 255, 0.01)'
            }}
          >
            <input 
              type="file" 
              id="file-input" 
              accept="image/*" 
              style={{ display: 'none' }}
              ref={fileInputRef}
              onChange={handleFileChange}
            />
            <UploadCloud size={24} className="upload-icon" />
            <p>사진 파일을 드래그하거나 클릭하여 제보</p>
            <span>(예: 보도블록 파손, 계단, 진입 차단봉 등)</span>
          </div>

          {/* 분석 중 로딩 바 */}
          {isAnalyzing && (
            <div id="ai-loading" className="ai-loading-container">
              <div className="ai-pulse-bar"></div>
              <p>AI가 이미지에서 장애물을 분석하고 있습니다...</p>
            </div>
          )}

          {/* 제보된 장애물 리스트 */}
          <div className="reported-list-container">
            <h3>실시간 제보 이력</h3>
            <div id="reported-list" className="reported-list">
              {reportedObstacles.length === 0 ? (
                <div className="empty-list-msg">제보된 장애물이 없습니다.</div>
              ) : (
                reportedObstacles.map((obs) => (
                  <div key={obs.id} className={`reported-item ${obs.severity}`}>
                    <div className="item-meta">
                      <AlertTriangle size={14} className={`severity-icon ${obs.severity}`} />
                      <span className="item-title">{obs.title}</span>
                      <span className={`badge severity-${obs.severity}`}>{obs.severity.toUpperCase()}</span>
                    </div>
                    <div className="item-desc">{obs.desc}</div>
                    <div className="item-coords">GPS: {obs.lat.toFixed(5)}, {obs.lng.toFixed(5)}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </section>
    </aside>
  );
}
