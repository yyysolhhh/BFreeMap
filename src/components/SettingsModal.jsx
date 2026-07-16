import React, { useState, useEffect } from 'react';

export default function SettingsModal({ isOpen, onClose, onSave, savedMapsKey, savedGeminiKey }) {
  const [mapsKey, setMapsKey] = useState('');
  const [geminiKey, setGeminiKey] = useState('');

  useEffect(() => {
    if (isOpen) {
      setMapsKey(savedMapsKey || '');
      setGeminiKey(savedGeminiKey || '');
    }
  }, [isOpen, savedMapsKey, savedGeminiKey]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(mapsKey.trim(), geminiKey.trim());
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2>개발자 설정 (API Key 구성)</h2>
          <button onClick={onClose} className="close-button">&times;</button>
        </div>
        <form onSubmit={handleSubmit} className="modal-body">
          <p className="modal-desc">
            데모를 위해 Google Maps Key 및 Gemini API Key를 구성할 수 있습니다. 입력하지 않을 경우 데모 모드로 가상의 분석 및 경로 시뮬레이션을 수행합니다.
          </p>
          
          <div className="form-group">
            <label htmlFor="maps-key-input">Google Maps API Key</label>
            <input 
              type="text" 
              id="maps-key-input" 
              placeholder="AIzaSy... (공란 시 데모 키 사용)"
              value={mapsKey}
              onChange={(e) => setMapsKey(e.target.value)}
            />
            <div className="help-text">
              키가 없을 경우 <a href="https://mapsplatform.google.com/maps-demo-key" target="_blank" rel="noopener noreferrer">Maps Demo Key</a> 발급 가이드를 활용해 획득하세요.
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="gemini-key-input">Gemini API Key</label>
            <input 
              type="password" 
              id="gemini-key-input" 
              placeholder="AIzaSy... (공란 시 시뮬레이션 모드로 작동)"
              value={geminiKey}
              onChange={(e) => setGeminiKey(e.target.value)}
            />
            <div className="help-text">
              Gemini key를 등록하면 카메라 제보 시 실제 AI 시각 모델(<code>gemini-2.5-flash</code>)이 사진을 판독합니다.
            </div>
          </div>
          
          <div className="modal-actions">
            <button type="submit" className="primary-button">설정 저장 및 새로고침</button>
          </div>
        </form>
      </div>
    </div>
  );
}
