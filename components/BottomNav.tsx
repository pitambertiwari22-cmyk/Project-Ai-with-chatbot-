import React from 'react';
import { AppView } from '../types';
import { IconChat, IconCamera, IconMic } from './Icons';

interface BottomNavProps {
  currentView: AppView;
  onChangeView: (view: AppView) => void;
}

const BottomNav: React.FC<BottomNavProps> = ({ currentView, onChangeView }) => {
  const navItems = [
    { view: AppView.CHAT, icon: IconChat, label: 'Chat' },
    { view: AppView.VISION, icon: IconCamera, label: 'Vision' },
    { view: AppView.LIVE, icon: IconMic, label: 'Live' },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-surface border-t border-slate-800 pb-safe z-50 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.3)]">
      <div className="flex justify-around items-center h-16">
        {navItems.map((item) => (
          <button
            key={item.view}
            onClick={() => onChangeView(item.view)}
            className={`flex flex-col items-center justify-center w-full h-full transition-colors duration-200 ${
              currentView === item.view ? 'text-primary' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <item.icon className="w-6 h-6 mb-1" />
            <span className="text-xs font-medium">{item.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default BottomNav;