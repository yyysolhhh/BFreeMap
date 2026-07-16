import React from 'react';
import { Accessibility, Settings } from 'lucide-react';

export default function Header({ onOpenSettings }) {
  return (
    <header className="app-header">
      <div className="logo-area">
        <div className="logo-icon">
          <Accessibility size={20} />
        </div>
        <div className="logo-text">
          <h1>Barrier-Free AI</h1>
          <span>보행 약자를 위한 실시간 장애물 회피 네비게이션</span>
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
