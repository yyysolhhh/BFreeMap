import React, { useState } from 'react';
import { Map } from 'lucide-react';
import { INDOOR_DATA } from '../constants/routes';

export default function SidebarRight() {
  const [selectedStation, setSelectedStation] = useState('sindorim');

  const stationData = INDOOR_DATA[selectedStation] || INDOOR_DATA.sindorim;

  return (
    <aside className="sidebar-right">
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
    </aside>
  );
}
