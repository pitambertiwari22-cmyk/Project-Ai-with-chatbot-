import React, { useState } from 'react';
import { AppView } from './types';
import BottomNav from './components/BottomNav';
import ChatView from './views/ChatView';
import VisionView from './views/VisionView';
import LiveView from './views/LiveView';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<AppView>(AppView.CHAT);

  const renderView = () => {
    switch (currentView) {
      case AppView.CHAT:
        return <ChatView />;
      case AppView.VISION:
        return <VisionView />;
      case AppView.LIVE:
        return <LiveView />;
      default:
        return <ChatView />;
    }
  };

  return (
    <div className="h-screen w-screen bg-dark text-slate-100 flex flex-col font-sans overflow-hidden">
      {/* Main Content Area */}
      <main className="flex-1 relative overflow-hidden">
        {renderView()}
      </main>
      
      {/* Bottom Navigation */}
      <BottomNav currentView={currentView} onChangeView={setCurrentView} />
    </div>
  );
};

export default App;