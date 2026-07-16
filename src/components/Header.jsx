import React from 'react';
import { Route, Settings } from 'lucide-react';

export default function Header({ onOpenSettings }) {
  return (
    <header className="app-header">
      <div className="logo-area">
        <div 
          className="logo-icon" 
          style={{ 
            background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)', 
            color: '#fff', 
            boxShadow: '0 0 15px rgba(99, 102, 241, 0.4)',
            borderRadius: '10px',
            width: '36px',
            height: '36px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <Route size={18} className="pulse-animation" />
        </div>
        <div className="logo-text">
          <h1 style={{ 
            fontFamily: '"Pretendard", sans-serif', 
            fontWeight: 900, 
            fontSize: '19px', 
            letterSpacing: '-0.03em',
            display: 'flex', 
            alignItems: 'center', 
            gap: '8px', 
            background: 'linear-gradient(to right, #ffffff, #c7d2fe)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            textShadow: '0 2px 10px rgba(99, 102, 241, 0.2)'
          }}>
            온길 
            <span style={{ 
              fontSize: '10px', 
              background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)', 
              color: '#ffffff', 
              padding: '2px 8px', 
              borderRadius: '6px', 
              fontWeight: 700, 
              border: '1px solid rgba(255, 255, 255, 0.15)',
              WebkitTextFillColor: '#ffffff',
              letterSpacing: '0.05em'
            }}>
              AI
            </span>
          </h1>
          <span style={{ fontSize: '11px', color: '#9ca3af', fontWeight: 500 }}>
            보행 약자를 위한 실시간 장애물 회피 네비게이션
          </span>
        </div>
      </div>
      <div className="header-actions">
        <button 
          onClick={onOpenSettings} 
          className="icon-button" 
          title="설정"
        >
          <Settings size={20} />
        </button>
      </div>
    </header>
  );
}
