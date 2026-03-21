
import React, { useState, useEffect, useMemo } from 'react';
import { Music, Plus, Heart, Share2, Play, ExternalLink, X, Save, Disc, Youtube, Sparkles, Link as LinkIcon, Headphones, Search, Radio, Mic2, Flame, Globe, EyeOff, PlusCircle, CheckCircle2, Zap, Trash2, User as UserIcon } from 'lucide-react';
import { loadDB, addPlaylistToCloud, addFEPoints, subscribeToPlaylists, deletePlaylistFromCloud } from '../store/db';
import { Playlist } from '../types';
import { shareContent } from '../services/shareService';
import { feedback } from '../services/audioFeedback';
import { auth } from '../services/firebaseConfig';

const PlaylistsView: React.FC<{ refreshState?: () => void }> = ({ refreshState }) => {
  const state = loadDB();
  const currentUserId = auth.currentUser?.uid;
  const isDarkMode = state.user.theme === 'dark';

  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newPlaylist, setNewPlaylist] = useState({
    title: '',
    creator: state.user.name,
    spotifyLink: '',
    ytMusicLink: '',
    shared: true
  });

  useEffect(() => {
    const unsubscribe = subscribeToPlaylists((data) => {
      // Cargamos todas las playlists de Firestore
      setPlaylists(data);
    });
    return () => unsubscribe();
  }, []);

  const handleSavePlaylist = async () => {
    if (!newPlaylist.title.trim()) return;
    feedback.playClick();
    
    // Generar portada automática basada en el título
    const autoCover = `https://api.dicebear.com/7.x/shapes/svg?seed=${encodeURIComponent(newPlaylist.title)}&backgroundColor=d97706`;

    await addPlaylistToCloud({
      title: newPlaylist.title,
      creator: state.user.name,
      spotifyLink: newPlaylist.spotifyLink,
      ytMusicLink: newPlaylist.ytMusicLink,
      shared: newPlaylist.shared,
      cover: autoCover
    });

    addFEPoints(100, 'Aporte musical');
    setShowAddModal(false);
    setNewPlaylist({ title: '', creator: state.user.name, spotifyLink: '', ytMusicLink: '', shared: true });
    feedback.playSuccess();
  };

  const handleDelete = async (id: string) => {
    if (confirm("¿Seguro que quieres borrar esta mezcla?")) {
      await deletePlaylistFromCloud(id);
    }
  };

  return (
    <div className="p-4 sm:p-10 space-y-12 animate-in fade-in duration-700 pb-32 relative max-w-7xl mx-auto">
      
      <section className={`relative overflow-hidden rounded-[3rem] sm:rounded-[4rem] p-8 sm:p-24 border-2 ${isDarkMode ? 'border-amber-500/10' : 'border-amber-100'} mx-2 sm:mx-0`}>
        <div className="absolute inset-0 bg-gradient-to-br from-amber-600 via-orange-600 to-yellow-600 opacity-95" />
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-10">
          <div className="space-y-4 text-center md:text-left">
             <h2 className="text-4xl sm:text-8xl font-black text-white tracking-tighter font-heading leading-none italic uppercase">MEZCLAS <br/>DE GLORIA</h2>
             <p className="text-[10px] font-black uppercase tracking-[0.5em] text-white/50">Tu banda sonora espiritual comunitaria</p>
          </div>
          <button onClick={() => setShowAddModal(true)} className="group relative p-2 rounded-[2.5rem] sm:rounded-[3.5rem] bg-white/20 hover:scale-105 transition-all">
             <div className="bg-white text-amber-600 px-10 py-8 sm:px-14 sm:py-10 rounded-[2.2rem] sm:rounded-[3.2rem] flex flex-col items-center gap-3 shadow-2xl">
                <PlusCircle className="w-10 h-10 sm:w-12 sm:h-12" />
                <span className="font-black text-[10px] uppercase tracking-widest">Compartir Mix</span>
             </div>
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 sm:gap-12 px-2 sm:px-0">
        {playlists.map((pl) => (
          <div key={pl.id} className={`group relative rounded-[2.5rem] sm:rounded-[4rem] p-8 sm:p-10 border-2 transition-all hover:translate-y-[-10px] ${isDarkMode ? 'bg-amber-950/10 border-white/5 shadow-2xl' : 'bg-white border-amber-50 shadow-2xl'}`}>
            <div className="relative aspect-square mb-8 overflow-hidden rounded-[2rem] sm:rounded-[3rem] shadow-2xl">
              <img src={pl.cover} alt="" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center backdrop-blur-[2px]">
                 <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center text-black">
                    <Play className="w-8 h-8 fill-current translate-x-1" />
                 </div>
              </div>
              {pl.userId === currentUserId && (
                <button onClick={() => handleDelete(pl.id!)} className="absolute top-6 right-6 p-4 bg-red-600 text-white rounded-2xl shadow-2xl hover:bg-red-500 transition-all z-20"><Trash2 className="w-6 h-6" /></button>
              )}
            </div>

            <div className="space-y-6">
              <div className="text-center sm:text-left flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-2xl font-black uppercase tracking-tighter italic truncate max-w-[180px]">{pl.title}</h3>
                  <div className="flex items-center gap-2 mt-1">
                     <UserIcon className="w-3 h-3 text-amber-600" />
                     <p className="text-[9px] font-black uppercase tracking-widest text-amber-600/60">Mix de {pl.creator}</p>
                  </div>
                </div>
                <Disc className="w-6 h-6 text-amber-500 animate-spin-slow opacity-20" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                {pl.spotifyLink && (
                  <a href={pl.spotifyLink} target="_blank" className="flex items-center justify-center gap-3 bg-[#1DB954] text-white py-5 rounded-[1.5rem] font-black text-[10px] uppercase tracking-widest shadow-lg active:scale-95 transition-all">
                    Spotify
                  </a>
                )}
                {pl.ytMusicLink && (
                  <a href={pl.ytMusicLink} target="_blank" className="flex items-center justify-center gap-3 bg-rose-600 text-white py-5 rounded-[1.5rem] font-black text-[10px] uppercase tracking-widest shadow-lg active:scale-95 transition-all">
                    YouTube
                  </a>
                )}
              </div>
            </div>
          </div>
        ))}
        {playlists.length === 0 && (
           <div className="col-span-full py-40 text-center space-y-4 opacity-20">
              <Headphones className="w-16 h-16 mx-auto" />
              <p className="font-black uppercase tracking-widest text-[10px]">Aún no hay mezclas en la comunidad. ¡Sé el primero!</p>
           </div>
        )}
      </div>

      {/* MODAL PARA AÑADIR MEZCLA */}
      {showAddModal && (
        <div className="fixed inset-0 z-[300] flex flex-col sm:justify-center sm:items-center bg-black/95 backdrop-blur-xl animate-in fade-in p-0 sm:p-6">
          <div className="relative w-full h-full sm:h-auto sm:max-w-xl sm:rounded-[4.5rem] bg-[#050301] border-t-2 sm:border-2 border-amber-500/20 flex flex-col overflow-hidden animate-in slide-in-from-bottom sm:zoom-in-95">
            <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-green-500 to-amber-500" />
            
            <header className="p-6 sm:p-10 flex items-center justify-between border-b border-white/5 sticky top-0 bg-[#050301] z-10">
               <div className="flex flex-col">
                  <h3 className="text-2xl sm:text-4xl font-black uppercase tracking-tighter text-white italic">Nueva Mezcla</h3>
                  <p className="text-[9px] font-black uppercase tracking-[0.4em] text-amber-600/40">Comparte tu música</p>
               </div>
               <button onClick={() => setShowAddModal(false)} className="p-4 bg-white/5 hover:bg-white/10 rounded-2xl text-white transition-all shadow-xl">
                  <X className="w-6 h-6" />
               </button>
            </header>

            <div className="flex-1 overflow-y-auto p-6 sm:p-16 space-y-8 scrollbar-hide">
              <div className="space-y-6">
                <div className="space-y-2">
                   <label className="text-[10px] font-black uppercase tracking-[0.4em] text-amber-600/60 ml-6">Título del Mix</label>
                   <input value={newPlaylist.title} onChange={(e) => setNewPlaylist({...newPlaylist, title: e.target.value})} placeholder="Ej: Adoración Profunda" className="w-full px-10 py-6 rounded-[2rem] bg-white/5 border-2 border-white/5 text-white outline-none focus:border-amber-500 transition-all font-bold" autoFocus />
                </div>
                <div className="space-y-2">
                   <label className="text-[10px] font-black uppercase tracking-[0.4em] text-amber-600/60 ml-6">URL de Spotify (Opcional)</label>
                   <input value={newPlaylist.spotifyLink} onChange={(e) => setNewPlaylist({...newPlaylist, spotifyLink: e.target.value})} placeholder="https://..." className="w-full px-10 py-6 rounded-[2rem] bg-white/5 border-2 border-white/5 text-white outline-none focus:border-amber-500 transition-all text-xs" />
                </div>
                <div className="space-y-2">
                   <label className="text-[10px] font-black uppercase tracking-[0.4em] text-amber-600/60 ml-6">URL de YouTube Music (Opcional)</label>
                   <input value={newPlaylist.ytMusicLink} onChange={(e) => setNewPlaylist({...newPlaylist, ytMusicLink: e.target.value})} placeholder="https://..." className="w-full px-10 py-6 rounded-[2rem] bg-white/5 border-2 border-white/5 text-white outline-none focus:border-amber-500 transition-all text-xs" />
                </div>
              </div>

              <div className="pt-6 pb-12 sm:pb-0">
                <button onClick={handleSavePlaylist} className="w-full py-8 rounded-[2.8rem] bg-amber-600 text-white font-black uppercase tracking-[0.3em] text-[10px] shadow-2xl active:scale-95 transition-all">Publicar Mix (+100 XP)</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PlaylistsView;
