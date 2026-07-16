import React, { useState } from 'react';
import { Map, Footprints, Navigation } from 'lucide-react';
import { INDOOR_DATA, DEMO_ROUTES } from '../constants/routes';

export default function SidebarRight({ currentRouteId = 'route1', profiles = {} }) {
  const [selectedStation, setSelectedStation] = useState('sindorim');
  const [activeTab, setActiveTab] = useState('ground'); // 'ground' | 'indoor'

  const stationData = INDOOR_DATA[selectedStation] || INDOOR_DATA.sindorim;
  const currentRoute = DEMO_ROUTES[currentRouteId] || DEMO_ROUTES.route1;

  // Active profiles checker
  const isAnyProfileChecked = Object.values(profiles).some(Boolean);

  return (
    <aside className="sidebar-right">
      {/* 탭 헤더 컨트롤 */}
      <div className="sidebar-tabs">
        <button 
          className={`sidebar-tab-btn ${activeTab === 'ground' ? 'active' : ''}`}
          onClick={() => setActiveTab('ground')}
        >
          <Navigation size={14} />
          <span>지상 보행 경로</span>
        </button>
        <button 
          className={`sidebar-tab-btn ${activeTab === 'indoor' ? 'active' : ''}`}
          onClick={() => setActiveTab('indoor')}
        >
          <Map size={14} />
          <span>역사 내 수직이동</span>
        </button>
      </div>

      {activeTab === 'ground' ? (
        <section className="card indoor-card">
          <div className="card-header">
            <Navigation size={18} />
            <h2>상세 보행 경로 정보</h2>
          </div>
          <div className="card-body">
            <div className="ground-route-card">
              <div className="ground-route-title">
                {currentRoute.name}
              </div>

              {/* 비교용 경로 스펙 정보 */}
              <div className="stats-grid-container">
                <span className="stats-grid-title">프로필별 이동 수치 비교</span>
                <div className="stats-grid">
                  <div className={`stats-grid-item ${!isAnyProfileChecked ? 'active' : ''}`}>
                    <div className="stats-item-profile">
                      <Footprints size={14} style={{ color: '#ef4444' }} />
                      <span>일반 보행 최단</span>
                    </div>
                    <span className="stats-item-val">{currentRoute.stats?.normal || 'N/A'}</span>
                  </div>

                  <div className={`stats-grid-item ${profiles.wheelchair ? 'active' : ''}`}>
                    <div className="stats-item-profile">
                      <Footprints size={14} style={{ color: '#10b981' }} />
                      <span>휠체어 전용 우회</span>
                    </div>
                    <span className="stats-item-val">{currentRoute.stats?.wheelchair || 'N/A'}</span>
                  </div>

                  <div className={`stats-grid-item ${profiles.noEscalator ? 'active' : ''}`}>
                    <div className="stats-item-profile">
                      <Footprints size={14} style={{ color: '#06b6d4' }} />
                      <span>EV 연계 무장애</span>
                    </div>
                    <span className="stats-item-val">{currentRoute.stats?.noEscalator || 'N/A'}</span>
                  </div>

                  <div className={`stats-grid-item ${profiles.stroller ? 'active' : ''}`}>
                    <div className="stats-item-profile">
                      <Footprints size={14} style={{ color: '#84cc16' }} />
                      <span>유모차 최적 우회</span>
                    </div>
                    <span className="stats-item-val">{currentRoute.stats?.stroller || 'N/A'}</span>
                  </div>

                  <div className={`stats-grid-item ${profiles.lowVision ? 'active' : ''}`}>
                    <div className="stats-item-profile">
                      <Footprints size={14} style={{ color: '#818cf8' }} />
                      <span>시각장애 음성유도</span>
                    </div>
                    <span className="stats-item-val">{currentRoute.stats?.lowVision || 'N/A'}</span>
                  </div>
                </div>
              </div>

              {/* 경로상의 장애물 / 주의 구간 */}
              <div className="details-section">
                <h3>회피 완료 장애물 및 구간</h3>
                <div className="detail-items-list">
                  {currentRoute.obstacles && currentRoute.obstacles.length > 0 ? (
                    currentRoute.obstacles.map((obs) => (
                      <div key={obs.id} className={`detail-item-box ${obs.severity === 'high' ? 'high' : 'medium'}`}>
                        <div className="detail-box-header">
                          <span className="detail-box-title">{obs.title}</span>
                          <span className={`badge severity-${obs.severity}`}>{obs.severity.toUpperCase()}</span>
                        </div>
                        <span className="detail-box-desc">{obs.desc}</span>
                      </div>
                    ))
                  ) : (
                    <div className="empty-list-msg">이 경로에는 위험 요소가 발견되지 않았습니다.</div>
                  )}
                </div>
              </div>

              {/* 주요 시설물 및 인명 시설 */}
              <div className="details-section">
                <h3>안전 통행 시설물 (랜드마크)</h3>
                <div className="detail-items-list">
                  {currentRoute.landmarks && currentRoute.landmarks.length > 0 ? (
                    currentRoute.landmarks.map((lm, idx) => (
                      <div key={idx} className="detail-item-box success">
                        <div className="detail-box-header">
                          <span className="detail-box-title">{lm.title}</span>
                          <span className="badge severity-low">{lm.type.toUpperCase()}</span>
                        </div>
                        <span className="detail-box-desc">{lm.desc}</span>
                      </div>
                    ))
                  ) : (
                    <div className="empty-list-msg">이 경로에는 보도 랜드마크가 등록되지 않았습니다.</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="card indoor-card">
          <div className="card-header">
            <Map size={18} />
            <h2>역사 내 수직 이동 가이드</h2>
          </div>
          <div className="card-body">
            <div className="station-select-group">
              <label htmlFor="station-select">역 선택</label>
              <select 
                id="station-select"
                value={selectedStation}
                onChange={(e) => setSelectedStation(e.target.value)}
              >
                <option value="sindorim">신도림역 (1호선/2호선 환승)</option>
                <option value="gangnam">강남역 (2호선/신분당선)</option>
                <option value="hongdae">홍대입구역 (2호선/공항철도)</option>
                <option value="dongdae">동대입구역 (3호선)</option>
              </select>
            </div>

            {/* 내부 약도 시각화 (SVG) */}
            <div className="indoor-map-container">
              <div className="indoor-map-header">
                <span>역사 내부 수직 동선 약도</span>
                <span className="badge">Elevator Route</span>
              </div>
              <div 
                id="indoor-svg-canvas" 
                className="indoor-svg-canvas"
                dangerouslySetInnerHTML={{ __html: stationData.svg }}
              />
            </div>

            {/* 상세 길 안내 텍스트 */}
            <div className="indoor-directions">
              <h3>상세 이동 동선 및 소요 시간</h3>
              <div className="info-row">
                <div className="info-tile">
                  <span className="tile-label">총 이동 거리</span>
                  <span id="indoor-dist" className="tile-val">{stationData.distance}</span>
                </div>
                <div className="info-tile">
                  <span className="tile-label">예상 소요 시간</span>
                  <span id="indoor-time" className="tile-val">{stationData.time}</span>
                </div>
              </div>
              
              <ul id="direction-steps" className="direction-steps">
                {stationData.steps.map((step, index) => (
                  <li key={index} className="step-item">
                    <div className="step-num">{index + 1}</div>
                    <div className="step-content">
                      <div className="step-title">{step.title}</div>
                      <div className="step-desc">{step.desc}</div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}
    </aside>
  );
}
