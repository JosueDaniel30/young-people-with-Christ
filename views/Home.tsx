
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Play, Sparkles, GraduationCap, Star, Zap, RefreshCw, Quote, Trophy, Headphones, Music, Volume2, Pause, Loader2, BookOpen, Plus, X, ArrowRight, User as UserIcon, FileText, Paperclip, Download, Eye, ChevronRight, Trash2, Library, Disc, Flame, Share2, File as FileIcon, Upload, PlusCircle } from 'lucide-react';
import { BibleVerse, User, Playlist, Lesson } from '../types';
import { getRandomVerse } from '../services/bibleService';
import { tts } from '../services/ttsService';
import { loadDB, subscribeToLessons, addLesson, addFEPoints, deleteLesson, subscribeToPlaylists, addPlaylistToCloud } from '../store/db';
import { feedback } from '../services/audioFeedback';
import { auth } from '../services/firebaseConfig';

const HERO_IMAGES = [
  "https://images.unsplash.com/photo-1507692049790-de58290a4334?w=1600&q=80", 
  "https://images.unsplash.com/photo-1438232992991-995b7058bbb3?w=1600&q=80", 
  "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=1600&q=80", 
  "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=1600&q=80", 
  "https://images.unsplash.com/photo-1519681393784-d120267933ba?w=1600&q=80"
];

const Home: React.FC<{ user: User, refreshState: () => void, setActiveTab: (t: string) => void }> = ({ user, refreshState, setActiveTab }) => {
  const state = loadDB();
  const isDarkMode = state.user.theme === 'dark';
  const currentUserId = auth.currentUser?.uid;
  
  const [verse, setVerse] = useState<BibleVerse | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [showLessonModal, setShowLessonModal] = useState(false);
  const [showPlaylistModal, setShowPlaylistModal] = useState(false);
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  
  const [newLesson, setNewLesson] = useState<{title: string, content: string, category: string, attachment: any}>({ title: '', content: '', category: 'General', attachment: null });
  const [newPlaylist, setNewPlaylist] = useState({ title: '', spotifyLink: '', ytMusicLink: '' });
  
  const [isUploadingFile, setIsLoadingFile] = useState(false);
  const [heroImageIndex] = useState(new Date().getDate() % HERO_IMAGES.length);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const loadData = async () => {
      const today = new Date().toISOString().split('T')[0];
      const cached = localStorage.getItem('ignite_daily_verse');
      const cachedDate = localStorage.getItem('ignite_daily_verse_date');
      if (cached && cachedDate === today) setVerse(JSON.parse(cached));
      else {
        try {
          const newVerse = await getRandomVerse();
          setVerse(newVerse);
          localStorage.setItem('ignite_daily_verse', JSON.stringify(newVerse));
          localStorage.setItem('ignite_daily_verse_date', today);
        } catch (e) { console.error(e); }
      }
    };
    loadData();
    const unsubLessons = subscribeToLessons(setLessons);
    const unsubPlaylists = subscribeToPlaylists(setPlaylists);
    const interval = setInterval(() => setIsPlaying(tts.isSpeaking()), 500);
    return () => {
      tts.stop();
      clearInterval(interval);
      unsubLessons();
      unsubPlaylists();
    };
  }, []);

  // Blindaje para el cálculo de progreso
  const progress = useMemo(() => {
    try {
      const currentLevel = user.level || 0;
      const currentPoints = user.points || 0;
      const levelStartPoints = Math.pow(currentLevel, 2) * 100;
      const levelEndPoints = Math.pow(currentLevel + 1, 2) * 100;
      const range = levelEndPoints - levelStartPoints;
      const earned = currentPoints - levelStartPoints;
      const result = (earned / range) * 100;
      
      if (isNaN(result) || !isFinite(result)) return 0;
      return Math.min(Math.max(result, 0), 100);
    } catch (e) {
      return 0;
    }
  }, [user.points, user.level]);

  const handlePlayAudio = () => {
    if (!verse) return;
    if (isPlaying) { tts.stop(); setIsPlaying(false); }
    else { tts.play(verse.text); setIsPlaying(true); }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsLoadingFile(true);
    const reader = new FileReader();
    reader.onload = (event) => {
      setNewLesson(prev => ({
        ...prev,
        attachment: {
          name: file.name,
          type: file.type,
          data: event.target?.result as string,
          size: (file.size / 1024 / 1024).toFixed(2) + ' MB'
        }
      }));
      setIsLoadingFile(false);
      feedback.playSuccess();
    };
    reader.readAsDataURL(file);
  };

  const handleAddLesson = async () => {
    if (!newLesson.title.trim() || !newLesson.content.trim()) return;
    feedback.playClick();
    await addLesson(newLesson);
    setNewLesson({ title: '', content: '', category: 'General', attachment: null });
    setShowLessonModal(false);
    feedback.playSuccess();
  };

  const handleSavePlaylist = async () => {
    if (!newPlaylist.title.trim()) return;
    feedback.playClick();
    const autoCover = `https://api.dicebear.com/7.x/shapes/svg?seed=${encodeURIComponent(newPlaylist.title)}&backgroundColor=d97706`;
    await addPlaylistToCloud({
      title: newPlaylist.title,
      creator: user.name,
      spotifyLink: newPlaylist.spotifyLink,
      ytMusicLink: newPlaylist.ytMusicLink,
      shared: true,
      cover: autoCover
    });
    await addFEPoints(100, 'Aporte musical');
    setShowPlaylistModal(false);
    setNewPlaylist({ title: '', spotifyLink: '', ytMusicLink: '' });
    feedback.playSuccess();
  };

  const handleDeleteLesson = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (confirm("¿Borrar esta enseñanza?")) {
      await deleteLesson(id);
      feedback.playClick();
    }
  };

  const downloadAttachment = (attachment: any) => {
    if (!attachment || !attachment.data) return;
    const link = document.createElement('a');
    link.href = attachment.data;
    link.download = attachment.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const displayName = useMemo(() => {
    if (!user.name || user.name === 'Hijo de Dios' || user.name === '') return 'Guerrero';
    return user.name.split(' ')[0];
  }, [user.name]);

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-10 space-y-12 sm:y-16 animate-in fade-in duration-1000 pb-40">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 px-2">
         <div className="space-y-1">
            <h2 className="text-3xl sm:text-6xl font-black uppercase tracking-tighter font-heading leading-tight italic">
               HOLA, <span className="text-amber-500">{displayName}</span>
            </h2>
            <p className="text-[10px] font-black uppercase tracking-[0.5em] text-amber-600/40">Mantén tu antorcha encendida</p>
         </div>
         <div className="flex items-center self-start gap-3 bg-amber-500/10 px-6 py-3 rounded-2xl border border-amber-500/20 shadow-sm">
            <Flame className="w-5 h-5 text-amber-500" />
            <span className="text-xs font-black uppercase tracking-widest text-amber-600">Racha: {user.streak || 0} días</span>
         </div>
      </div>

      <section className="relative min-h-[450px] sm:min-h-[650px] rounded-[3rem] sm:rounded-[4rem] overflow-hidden group shadow-2xl flex flex-col mx-2 sm:mx-0">
        <img src={HERO_IMAGES[heroImageIndex]} className="absolute inset-0 w-full h-full object-cover transition-transform duration-[4000ms] group-hover:scale-110" alt="" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050402] via-transparent to-black/20" />
        <div className="relative z-10 flex-1 flex flex-col justify-end p-4 sm:p-16">
          <div className="backdrop-blur-3xl bg-black/40 p-6 sm:p-14 rounded-[2.5rem] sm:rounded-[3.5rem] border border-white/10 space-y-6 shadow-2xl">
            <Quote className="w-6 h-6 text-amber-500 opacity-60" />
            <h2 className={`font-black text-white leading-tight tracking-tighter italic ${verse?.text && verse.text.length > 80 ? 'text-xl sm:text-4xl' : 'text-2xl sm:text-6xl'}`}>
               {verse?.text || "Cargando Palabra..."}
            </h2>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pt-4">
              <p className="text-amber-400 font-black uppercase text-xs tracking-[0.4em]">{verse?.book} {verse?.chapter}:{verse?.verse}</p>
              <button onClick={handlePlayAudio} className="w-full sm:w-auto px-10 py-5 rounded-[1.8rem] bg-white text-black font-black uppercase text-[10px] tracking-widest flex items-center justify-center gap-4 active:scale-95 transition-all">
                {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />} Escuchar
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className={`mx-2 sm:mx-0 p-8 sm:p-16 rounded-[3rem] sm:rounded-[4rem] border-2 transition-all relative overflow-hidden ${isDarkMode ? 'bg-amber-950/5 border-white/5 shadow-2xl' : 'bg-white border-amber-50 shadow-xl'}`}>
         <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-amber-600 to-yellow-500" />
         <div className="flex flex-col sm:flex-row justify-between items-end gap-6 mb-8 sm:mb-12">
           <div className="space-y-2">
             <span className="text-[10px] font-black uppercase tracking-[0.6em] text-amber-600/50">Nivel de Guerrero</span>
             <h3 className="text-4xl sm:text-7xl font-black font-heading tracking-tighter italic uppercase">RANGO <span className="text-amber-500">{user.level || 0}</span></h3>
           </div>
           <div className="text-right">
              <p className="text-2xl sm:text-3xl font-black text-amber-500 italic leading-none">{user.points || 0}</p>
              <p className="text-[8px] font-black uppercase tracking-widest opacity-40">Puntos de Fe</p>
           </div>
         </div>
         <div className={`h-6 w-full rounded-full border-2 p-1 overflow-hidden ${isDarkMode ? 'bg-black/60 border-white/5' : 'bg-amber-50 border-amber-100'}`}>
            <div className="h-full rounded-full bg-gradient-to-r from-amber-600 to-yellow-500 shadow-lg transition-all duration-1000 relative" style={{ width: `${progress}%` }}>
               <div className="absolute inset-0 bg-white/20 animate-pulse" />
            </div>
         </div>
      </div>

      <section className="space-y-10 px-2 sm:px-0">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-6 px-2">
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 bg-amber-600 rounded-3xl flex items-center justify-center text-white shadow-2xl"><BookOpen className="w-8 h-8" /></div>
            <div>
              <h3 className="text-2xl sm:text-3xl font-black uppercase tracking-tighter italic">Sabiduría Global</h3>
              <p className="text-[10px] font-black uppercase tracking-[0.4em] text-amber-600/40">Toda la Palabra de la comunidad</p>
            </div>
          </div>
          <button onClick={() => setShowLessonModal(true)} className="w-full sm:w-auto px-8 py-4 bg-amber-600 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest flex items-center justify-center gap-3 shadow-lg">
             <Plus className="w-4 h-4" /> Enseñar
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {lessons.map((lesson) => (
            <div key={lesson.id} onClick={() => setSelectedLesson(lesson)} className={`p-8 rounded-[2.5rem] border-2 transition-all hover:translate-y-[-5px] relative group cursor-pointer ${isDarkMode ? 'bg-amber-950/10 border-white/5 shadow-2xl' : 'bg-white border-amber-50 shadow-xl'}`}>
              <div className="space-y-6">
                <div className="flex justify-between items-start">
                   <div className="px-3 py-1 bg-amber-500/10 text-amber-600 text-[8px] font-black uppercase tracking-widest rounded-lg border border-amber-500/20">{lesson.category}</div>
                   {lesson.userId === currentUserId && <button onClick={(e) => handleDeleteLesson(e, lesson.id)} className="p-2 text-red-500/20 hover:text-red-500 transition-colors"><Trash2 className="w-4 h-4" /></button>}
                </div>
                <h4 className="text-xl font-black uppercase tracking-tight italic line-clamp-2">{lesson.title}</h4>
                <div className="flex items-center gap-3 pt-6 border-t border-amber-500/10">
                  <img src={lesson.userPhoto || `https://api.dicebear.com/7.x/avataaars/svg?seed=${lesson.userId}`} className="w-8 h-8 rounded-lg object-cover" alt="" />
                  <span className="text-[9px] font-black text-amber-700/60 uppercase tracking-widest">{lesson.userName}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECCIÓN DE PLAYLISTS */}
      <section className="space-y-10 px-2 sm:px-0">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-6 px-2">
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 bg-amber-600 rounded-3xl flex items-center justify-center text-white shadow-2xl"><Headphones className="w-8 h-8" /></div>
            <div>
              <h3 className="text-2xl sm:text-3xl font-black uppercase tracking-tighter italic">Mezclas de Gloria</h3>
              <p className="text-[10px] font-black uppercase tracking-[0.4em] text-amber-600/40">Banda sonora comunitaria</p>
            </div>
          </div>
          <button onClick={() => setShowPlaylistModal(true)} className="w-full sm:w-auto px-8 py-4 bg-orange-600 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest flex items-center justify-center gap-3 shadow-lg">
             <PlusCircle className="w-4 h-4" /> Compartir Mix
          </button>
        </div>
        <div className="flex overflow-x-auto gap-6 pb-6 scrollbar-hide">
           {playlists.length > 0 ? playlists.map((pl) => (
             <div key={pl.id} className={`shrink-0 w-[280px] sm:w-[320px] p-6 rounded-[2.5rem] border-2 transition-all hover:scale-105 ${isDarkMode ? 'bg-amber-950/10 border-white/5' : 'bg-white border-amber-50 shadow-xl'}`}>
                <div className="relative aspect-square mb-6 rounded-3xl overflow-hidden shadow-lg">
                   <img src={pl.cover || 'https://api.dicebear.com/7.x/shapes/svg?seed=IgniteMusic'} className="w-full h-full object-cover" alt="" />
                   <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                      <Disc className="w-12 h-12 text-white animate-spin-slow" />
                   </div>
                </div>
                <h4 className="text-lg font-black uppercase truncate mb-1 italic">{pl.title}</h4>
                <p className="text-[9px] font-black text-amber-600/60 uppercase tracking-widest mb-6">Por {pl.creator}</p>
                <div className="flex gap-3">
                   {pl.spotifyLink && <a href={pl.spotifyLink} target="_blank" className="flex-1 py-3 bg-[#1DB954] text-white rounded-xl flex items-center justify-center"><Music className="w-4 h-4" /></a>}
                   {pl.ytMusicLink && <a href={pl.ytMusicLink} target="_blank" className="flex-1 py-3 bg-rose-600 text-white rounded-xl flex items-center justify-center"><Play className="w-4 h-4" /></a>}
                </div>
             </div>
           )) : (
             <div className="w-full py-10 text-center opacity-20">
                <Music className="w-12 h-12 mx-auto mb-2" />
                <p className="text-[10px] uppercase font-black tracking-widest">Aún no hay mezclas compartidas</p>
             </div>
           )}
        </div>
      </section>

      {/* LECTOR DE LECCIÓN GLOBAL */}
      {selectedLesson && (
        <div className="fixed inset-0 z-[300] flex flex-col sm:justify-center sm:items-center bg-black/95 backdrop-blur-xl animate-in fade-in p-0 sm:p-6">
           <div className="relative w-full h-full sm:h-auto sm:max-h-[90vh] sm:max-w-4xl sm:rounded-[4rem] bg-[#050301] border-2 border-amber-500/20 flex flex-col overflow-hidden">
              <header className="p-6 sm:p-10 flex items-center justify-between border-b border-white/5">
                 <div className="flex items-center gap-4">
                    <img src={selectedLesson.userPhoto || `https://api.dicebear.com/7.x/avataaars/svg?seed=${selectedLesson.userId}`} className="w-10 h-10 rounded-xl border-2 border-amber-500/40" alt="" />
                    <div className="flex flex-col">
                       <span className="text-white font-black uppercase text-[10px] tracking-widest">{selectedLesson.userName}</span>
                       <span className="text-amber-500 font-bold text-[8px] uppercase tracking-widest">{selectedLesson.category}</span>
                    </div>
                 </div>
                 <button onClick={() => setSelectedLesson(null)} className="p-4 bg-white/5 rounded-2xl text-white"><X className="w-6 h-6" /></button>
              </header>
              <div className="flex-1 overflow-y-auto p-6 sm:p-20 scrollbar-hide">
                 <div className="max-w-3xl mx-auto space-y-12">
                    <h2 className="text-3xl sm:text-6xl font-black text-white italic">{selectedLesson.title}</h2>
                    {selectedLesson.attachment && (
                      <button onClick={() => downloadAttachment(selectedLesson.attachment)} className="w-full flex items-center justify-between p-6 bg-amber-500/5 border border-amber-500/20 rounded-2xl">
                         <div className="flex items-center gap-4"><FileIcon className="w-8 h-8 text-amber-600" /><span className="text-white font-bold">{selectedLesson.attachment.name}</span></div>
                         <Download className="w-5 h-5 text-white" />
                      </button>
                    )}
                    <p className="text-lg sm:text-2xl leading-[1.6] text-slate-300 whitespace-pre-wrap">{selectedLesson.content}</p>
                 </div>
              </div>
           </div>
        </div>
      )}

      {/* MODAL DE LECCIÓN */}
      {showLessonModal && (
        <div className="fixed inset-0 z-[300] flex flex-col sm:justify-center sm:items-center bg-black/95 backdrop-blur-xl animate-in fade-in p-0 sm:p-6">
          <div className="relative w-full h-full sm:h-auto sm:max-w-2xl sm:rounded-[4.5rem] bg-[#050301] border-2 border-amber-500/20 flex flex-col overflow-hidden animate-in slide-in-from-bottom sm:zoom-in-95">
            <header className="p-6 sm:p-10 flex items-center justify-between border-b border-white/5 bg-[#050301] z-10">
               <h3 className="text-2xl font-black uppercase tracking-tighter text-white italic">Subir Palabra</h3>
               <button onClick={() => setShowLessonModal(false)} className="p-4 bg-white/5 rounded-2xl text-white"><X className="w-6 h-6" /></button>
            </header>
            <div className="flex-1 overflow-y-auto p-6 sm:p-16 space-y-6">
                <input value={newLesson.title} onChange={(e) => setNewLesson({...newLesson, title: e.target.value})} placeholder="Título de la revelación" className="w-full px-8 py-5 rounded-2xl bg-white/5 border-2 border-white/5 text-white outline-none focus:border-amber-500 transition-all font-bold" />
                <textarea value={newLesson.content} onChange={(e) => setNewLesson({...newLesson, content: e.target.value})} placeholder="Escribe aquí tu enseñanza..." className="w-full px-8 py-5 rounded-3xl bg-white/5 border-2 border-white/5 text-white outline-none focus:border-amber-500 transition-all h-64 resize-none font-medium" />
                <div onClick={() => fileInputRef.current?.click()} className="w-full p-8 border-2 border-dashed border-white/10 rounded-3xl flex flex-col items-center justify-center gap-4 cursor-pointer hover:border-amber-500/40">
                   <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".pdf" className="hidden" />
                   {newLesson.attachment ? <div className="text-amber-500 font-bold">{newLesson.attachment.name}</div> : <><Upload className="w-8 h-8 text-white/20" /><p className="text-[10px] uppercase font-black tracking-widest text-white/30">Adjuntar material PDF</p></>}
                </div>
                <button onClick={handleAddLesson} className="w-full py-8 rounded-[2.5rem] bg-amber-600 text-white font-black uppercase tracking-[0.3em] text-[10px] shadow-2xl active:scale-95 transition-all">Lanzar Palabra (+150 XP)</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE PLAYLIST */}
      {showPlaylistModal && (
        <div className="fixed inset-0 z-[300] flex flex-col sm:justify-center sm:items-center bg-black/95 backdrop-blur-xl animate-in fade-in p-0 sm:p-6">
          <div className="relative w-full h-full sm:h-auto sm:max-w-xl sm:rounded-[4.5rem] bg-[#050301] border-2 border-amber-500/20 flex flex-col overflow-hidden animate-in slide-in-from-bottom sm:zoom-in-95">
            <header className="p-6 sm:p-10 flex items-center justify-between border-b border-white/5 bg-[#050301] z-10">
               <h3 className="text-2xl font-black uppercase tracking-tighter text-white italic">Nueva Mezcla</h3>
               <button onClick={() => setShowPlaylistModal(false)} className="p-4 bg-white/5 rounded-2xl text-white"><X className="w-6 h-6" /></button>
            </header>
            <div className="flex-1 overflow-y-auto p-6 sm:p-16 space-y-6">
                <input value={newPlaylist.title} onChange={(e) => setNewPlaylist({...newPlaylist, title: e.target.value})} placeholder="Título del Mix" className="w-full px-8 py-5 rounded-2xl bg-white/5 border-2 border-white/5 text-white outline-none focus:border-amber-500 transition-all font-bold" />
                <input value={newPlaylist.spotifyLink} onChange={(e) => setNewPlaylist({...newPlaylist, spotifyLink: e.target.value})} placeholder="URL Spotify (Opcional)" className="w-full px-8 py-5 rounded-2xl bg-white/5 border-2 border-white/5 text-white outline-none text-xs" />
                <input value={newPlaylist.ytMusicLink} onChange={(e) => setNewPlaylist({...newPlaylist, ytMusicLink: e.target.value})} placeholder="URL YT Music (Opcional)" className="w-full px-8 py-5 rounded-2xl bg-white/5 border-2 border-white/5 text-white outline-none text-xs" />
                <button onClick={handleSavePlaylist} className="w-full py-8 rounded-[2.5rem] bg-orange-600 text-white font-black uppercase tracking-[0.3em] text-[10px] shadow-2xl active:scale-95 transition-all">Publicar Mix (+100 XP)</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Home;
