
import React, { useState, useEffect, useRef } from 'react';
import { Home, Book, Trophy, User, MessageSquare, Waves, Zap, Sun, Moon, Bell, X, CheckCircle2 } from 'lucide-react';
import { loadDB, markNotificationsRead, updateUser, subscribeToNotifications, subscribeToGlobalActivity, addNotification } from '../store/db.ts';
import { Notification as NotificationType } from '../types.ts';
import { feedback } from '../services/audioFeedback.ts';
import { auth } from '../services/firebaseConfig';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

const Layout: React.FC<LayoutProps> = ({ children, activeTab, setActiveTab }) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const [state, setState] = useState(loadDB());
  const [activeToast, setActiveToast] = useState<NotificationType | null>(null);
  
  const isDarkMode = state.user.theme === 'dark';

  useEffect(() => {
    if (isDarkMode) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [isDarkMode]);

  useEffect(() => {
    const handleUpdate = () => setState(loadDB());
    window.addEventListener('ignite_db_update', handleUpdate);

    // Listener para Toasts locales (subidas de nivel, etc)
    const unsubscribeLocal = subscribeToNotifications((notifs) => {
      if (notifs.length > 0 && !notifs[0].read) {
        setActiveToast(notifs[0]);
        const timer = setTimeout(() => setActiveToast(null), 4000);
        return () => clearTimeout(timer);
      }
    });

    // Listener para Actividad Global (otros usuarios agregando contenido)
    const startTime = new Date().toISOString();
    const unsubscribeGlobal = subscribeToGlobalActivity((activity) => {
      // Solo notificamos si la actividad no es nuestra
      if (activity.userId !== auth.currentUser?.uid) {
        addNotification(activity.title, activity.message, 'info');
        feedback.playNotification();
      }
    }, startTime);

    return () => {
      window.removeEventListener('ignite_db_update', handleUpdate);
      unsubscribeLocal();
      unsubscribeGlobal();
    };
  }, []);

  const toggleTheme = () => {
    feedback.playClick();
    updateUser(u => ({ ...u, theme: isDarkMode ? 'light' : 'dark' }));
  };

  const navItems = [
    { id: 'home', icon: Home, color: 'from-amber-600 to-orange-600' },
    { id: 'bible', icon: Book, color: 'from-orange-500 to-amber-700' },
    { id: 'community', icon: MessageSquare, color: 'from-amber-500 to-yellow-600' },
    { id: 'goals', icon: Trophy, color: 'from-yellow-500 to-orange-500' },
    { id: 'prayer', icon: Waves, color: 'from-orange-600 to-amber-800' },
    { id: 'profile', icon: User, color: 'from-amber-700 to-orange-900' },
  ];

  return (
    <div className={`min-h-[100dvh] pb-36 transition-colors duration-500 ${isDarkMode ? 'bg-[#111111] text-amber-50' : 'bg-[#fffcf8] text-amber-950'}`}>
      
      {/* Toast Notification Premium */}
      {activeToast && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[1000] w-[90%] max-w-md animate-in slide-in-from-top duration-500">
          <div className="p-5 rounded-[2rem] border shadow-2xl flex items-center gap-4 bg-amber-600 text-white border-white/20 backdrop-blur-xl">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
              <Zap className="w-5 h-5 fill-current" />
            </div>
            <div className="flex-1">
              <h4 className="font-black text-[8px] uppercase tracking-[0.2em] opacity-80">{activeToast.title}</h4>
              <p className="text-sm font-bold leading-tight">{activeToast.message}</p>
            </div>
            <button onClick={() => setActiveToast(null)} className="p-2 hover:bg-white/10 rounded-lg transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <header className={`sticky top-0 z-50 safe-pt backdrop-blur-xl border-b ${isDarkMode ? 'bg-[#111111]/80 border-white/5' : 'bg-white/80 border-amber-100'}`}>
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 bg-amber-600 rounded-2xl flex items-center justify-center text-white shadow-lg"><Zap className="w-6 h-6 fill-current" /></div>
             <h1 className="text-xl font-black uppercase tracking-tighter bg-gradient-to-r from-amber-500 to-orange-600 bg-clip-text text-transparent">Ignite</h1>
          </div>
          <div className="flex gap-2">
            <button onClick={toggleTheme} className="p-3 rounded-2xl bg-amber-500/10 text-amber-600">{isDarkMode ? <Sun /> : <Moon />}</button>
            <button onClick={() => setShowNotifications(true)} className="p-3 rounded-2xl bg-amber-500/10 text-amber-600 relative">
              <Bell />
              {state.notifications.some((n:any) => !n.read) && <span className="absolute top-2 right-2 w-3 h-3 bg-orange-500 rounded-full border-2 border-white" />}
            </button>
          </div>
        </div>
      </header>

      <main>{children}</main>

      {/* Modal de Notificaciones (Historial) */}
      {showNotifications && (
        <div className="fixed inset-0 z-[600] flex flex-col sm:justify-center sm:items-center bg-black/95 backdrop-blur-xl animate-in fade-in p-0 sm:p-6">
           <div className="relative w-full h-full sm:h-auto sm:max-h-[80vh] sm:max-w-md sm:rounded-[3rem] bg-[#050301] border-t-2 sm:border-2 border-amber-500/20 flex flex-col overflow-hidden animate-in slide-in-from-bottom sm:zoom-in-95">
              <header className="p-6 flex items-center justify-between border-b border-white/5">
                 <h3 className="text-xl font-black uppercase text-white italic">Actividad</h3>
                 <button onClick={() => { markNotificationsRead(); setShowNotifications(false); }} className="p-3 bg-white/5 rounded-xl text-white"><X /></button>
              </header>
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                 {state.notifications.length > 0 ? state.notifications.map((n:any) => (
                   <div key={n.id} className="p-4 rounded-2xl bg-white/5 border border-white/5 space-y-1">
                      <div className="flex justify-between items-center">
                        <span className="text-[7px] font-black uppercase text-amber-500 tracking-widest">{n.title}</span>
                        <span className="text-[7px] text-white/20">{n.time}</span>
                      </div>
                      <p className="text-xs text-white/80 font-medium">{n.message}</p>
                   </div>
                 )) : (
                   <div className="h-40 flex items-center justify-center text-white/20 text-[10px] uppercase font-black tracking-widest">Sin novedades</div>
                 )}
              </div>
           </div>
        </div>
      )}

      <nav className={`fixed bottom-8 left-1/2 -translate-x-1/2 w-[94%] max-w-[600px] backdrop-blur-2xl border rounded-[3rem] flex justify-around p-2 z-50 shadow-2xl ${isDarkMode ? 'bg-black/80 border-white/10' : 'bg-white/80 border-amber-100'}`}>
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => { feedback.playClick(); setActiveTab(item.id); }}
            className={`p-4 rounded-full transition-all ${activeTab === item.id ? `bg-gradient-to-br ${item.color} text-white scale-110 shadow-xl -translate-y-2` : 'text-amber-500/40'}`}
          >
            <item.icon className="w-5 h-5" />
          </button>
        ))}
      </nav>
    </div>
  );
};

export default Layout;
