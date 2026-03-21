
import React, { useState, useEffect } from 'react';
import Layout from './components/Layout.tsx';
import HomeView from './views/Home.tsx';
import BibleView from './views/Bible.tsx';
import GoalsView from './views/Goals.tsx';
import ProfileView from './views/Profile.tsx';
import AuthView from './views/Auth.tsx';
import CommunityView from './views/Community.tsx';
import PrayerRequestsView from './views/PrayerRequests.tsx';
import PlaylistsView from './views/Playlists.tsx';
import { loadDB, handleDailyCheckIn, saveDB, toJS } from './store/db.ts';
import { auth, db } from './services/firebaseConfig';
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { Loader2, Zap } from 'lucide-react';

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('home');
  const [appState, setAppState] = useState(loadDB());
  const [installPrompt, setInstallPrompt] = useState<any>(null);

  useEffect(() => {
    // Escuchar el evento de instalación de PWA
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      setInstallPrompt(e);
      console.log('PWA: Evento de instalación capturado');
    });

    let unsubscribeUserDoc: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (user) {
        setIsAuthenticated(true);
        handleDailyCheckIn().catch(e => console.error("Daily check-in failed:", e));

        unsubscribeUserDoc = onSnapshot(doc(db, "users", user.uid), (docSnap) => {
          if (docSnap.exists()) {
            const cloudData = toJS(docSnap.data());
            const localState = loadDB();
            
            const newState = {
              ...localState,
              user: { 
                ...localState.user, 
                ...cloudData, 
                id: user.uid,
                theme: cloudData.theme || localState.user.theme || 'dark'
              },
              goals: cloudData.goals || localState.goals || []
            };
            
            saveDB(newState);
            setAppState(newState);
          }
        }, (err) => {
          console.error("Firestore sync error:", err);
          setIsLoading(false);
        });
      } else {
        setIsAuthenticated(false);
        if (unsubscribeUserDoc) unsubscribeUserDoc();
      }
      setIsLoading(false);
    });

    const handleUpdate = () => setAppState(loadDB());
    window.addEventListener('ignite_db_update', handleUpdate);
    
    return () => {
      unsubscribeAuth();
      if (unsubscribeUserDoc) unsubscribeUserDoc();
      window.removeEventListener('ignite_db_update', handleUpdate);
    };
  }, []);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setIsAuthenticated(false);
      setActiveTab('home');
      localStorage.removeItem('ignite_youth_db');
      setAppState(loadDB());
    } catch (e) {
      console.error("Logout error:", e);
    }
  };

  if (isLoading) return (
    <div className="min-h-screen bg-[#050402] flex flex-col items-center justify-center gap-6">
      <Zap className="w-16 h-16 text-amber-500 animate-bounce" />
      <div className="flex flex-col items-center gap-2">
         <Loader2 className="animate-spin text-amber-600 w-8 h-8" />
         <p className="text-[10px] font-black uppercase tracking-widest text-white/40">Sincronizando con el Cielo...</p>
      </div>
    </div>
  );

  if (!isAuthenticated) return <AuthView onLogin={() => setIsAuthenticated(true)} />;

  return (
    <Layout activeTab={activeTab} setActiveTab={setActiveTab}>
      {activeTab === 'home' && <HomeView user={appState.user} refreshState={() => setAppState(loadDB())} setActiveTab={setActiveTab} />}
      {activeTab === 'bible' && <BibleView refreshState={() => setAppState(loadDB())} />}
      {activeTab === 'community' && <CommunityView refreshState={() => setAppState(loadDB())} />}
      {activeTab === 'prayer' && <PrayerRequestsView refreshState={() => setAppState(loadDB())} />}
      {activeTab === 'goals' && <GoalsView goals={appState.goals} refreshState={() => setAppState(loadDB())} />}
      {activeTab === 'playlists' && <PlaylistsView refreshState={() => setAppState(loadDB())} />}
      {activeTab === 'profile' && (
        <ProfileView 
          user={appState.user} 
          refreshState={() => setAppState(loadDB())} 
          onLogout={handleLogout} 
          setActiveTab={setActiveTab} 
          installPrompt={installPrompt}
        />
      )}
    </Layout>
  );
};

export default App;
