
import React, { useState, useEffect } from 'react';
import { MessageSquare, Heart, Share2, Send, Sparkles, PlusCircle, Clock, Quote, Lamp, Zap, RefreshCw, BookOpen, Loader2, X, Bookmark, ArrowDown, Flame } from 'lucide-react';
import { loadDB, addReflection, likeReflection, subscribeToReflections } from '../store/db';
import { feedback } from '../services/audioFeedback';
import { shareContent } from '../services/shareService';
import { BibleVerse, Reflection } from '../types';

const Community: React.FC<{ refreshState: () => void }> = ({ refreshState }) => {
  const state = loadDB();
  const isDarkMode = state.user.theme === 'dark';
  const [newReflectionText, setNewReflectionText] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [reflections, setReflections] = useState<Reflection[]>([]);
  const [isSyncing, setIsSyncing] = useState(true);
  const [dailyVerse, setDailyVerse] = useState<BibleVerse | null>(null);

  useEffect(() => {
    const cached = localStorage.getItem('ignite_daily_verse');
    if (cached) {
      setDailyVerse(JSON.parse(cached));
    }
    
    const unsubscribe = subscribeToReflections((data) => {
      setReflections(data);
      setIsSyncing(false);
      refreshState();
    });
    return () => unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReflectionText.trim()) return;
    feedback.playClick();
    await addReflection({ 
      text: newReflectionText,
      verseReference: dailyVerse ? `${dailyVerse.book} ${dailyVerse.chapter}:${dailyVerse.verse}` : 'RVR1960'
    });
    setNewReflectionText('');
    setShowForm(false);
    feedback.playSuccess();
  };

  const handleReflectOnVerse = () => {
    feedback.playClick();
    setShowForm(true);
  };

  return (
    <div className="p-4 sm:p-10 max-w-5xl mx-auto space-y-12 animate-in fade-in duration-700 pb-40">
      
      {/* Header Chilero */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-8 px-4">
        <div className="text-center sm:text-left space-y-2">
          <h2 className="text-4xl sm:text-8xl font-black uppercase tracking-tighter font-heading leading-none italic">
            MURO DE <span className="text-amber-500">VIDA</span>
          </h2>
          <p className="text-[10px] font-black uppercase tracking-[0.5em] text-amber-600/40">Conexión espiritual</p>
        </div>
        <button onClick={() => setShowForm(true)} className="w-full sm:w-auto group relative px-14 py-6 bg-amber-600 text-white rounded-[2rem] sm:rounded-[2.5rem] font-black uppercase text-[11px] tracking-widest shadow-2xl transition-all flex items-center justify-center gap-4">
          <PlusCircle className="w-6 h-6" /> Nueva Reflexión
        </button>
      </div>

      {/* Versículo Diario */}
      {dailyVerse && (
        <section className={`mx-2 sm:mx-0 relative p-8 sm:p-16 rounded-[3rem] sm:rounded-[4.5rem] border-2 overflow-hidden transition-all group ${isDarkMode ? 'bg-amber-950/10 border-amber-500/10 shadow-2xl' : 'bg-white border-amber-100 shadow-2xl'}`}>
          <div className="absolute top-0 right-0 w-80 h-80 bg-amber-600/10 blur-[100px] -mr-32 -mt-32" />
          <div className="relative z-10 space-y-10">
            <div className="flex items-center gap-5">
              <div className="p-4 bg-amber-600 rounded-2xl text-white shadow-xl">
                <Bookmark className="w-6 h-6 fill-current" />
              </div>
              <span className="text-[10px] font-black uppercase tracking-[0.5em] text-amber-600">Palabra de Hoy</span>
            </div>
            <h3 className={`text-2xl sm:text-5xl font-black italic leading-tight tracking-tighter ${isDarkMode ? 'text-amber-50' : 'text-amber-950'}`}>
              "{dailyVerse.text}"
            </h3>
            <button onClick={handleReflectOnVerse} className={`w-full sm:w-auto px-10 py-6 rounded-[2rem] font-black uppercase text-[10px] tracking-[0.2em] flex items-center justify-center gap-4 transition-all ${isDarkMode ? 'bg-white/5 text-amber-500' : 'bg-amber-50 text-amber-700'}`}>
              <MessageSquare className="w-5 h-5" /> Reflexionar
            </button>
          </div>
        </section>
      )}

      {/* Listado de Reflexiones */}
      <div className="space-y-8 px-2 sm:px-0">
        {reflections.map((ref) => (
          <div key={ref.id} className={`group p-8 sm:p-14 rounded-[3rem] sm:rounded-[4.5rem] border-2 transition-all relative overflow-hidden ${isDarkMode ? 'bg-amber-950/20 border-white/5 shadow-3xl' : 'bg-white border-amber-50 shadow-2xl'}`}>
            <div className="flex flex-col sm:flex-row gap-8 sm:gap-12">
              <div className="shrink-0 flex items-center sm:flex-col gap-4">
                <img src={ref.userPhoto} className="w-16 h-16 sm:w-20 sm:h-20 rounded-[1.5rem] object-cover border-2 border-amber-500/20 shadow-xl" alt="" />
                <div className="sm:text-center">
                   <h4 className="font-black text-sm uppercase italic">{ref.userName.split(' ')[0]}</h4>
                   <span className="text-[7px] font-black uppercase text-amber-600/40 tracking-widest">{new Date(ref.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              </div>
              <div className="flex-1 space-y-8">
                <p className={`text-xl sm:text-3xl leading-[1.6] font-medium italic ${isDarkMode ? 'text-amber-50/90' : 'text-amber-950'}`}>"{ref.text}"</p>
                <div className="pt-6 border-t border-amber-500/10 flex items-center justify-between">
                  <button onClick={() => { feedback.playClick(); likeReflection(ref.id); }} className="flex items-center gap-3 px-6 py-3 rounded-xl bg-orange-500/5 text-orange-600 font-black text-[10px] uppercase">
                    <Heart className={`w-5 h-5 ${ref.likes > 0 ? 'fill-current' : ''}`} /> {ref.likes}
                  </button>
                  <button onClick={() => shareContent(`Reflexión`, ref.text)} className="p-3 text-amber-600/30 hover:text-amber-500">
                    <Share2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* MODAL DE REFLEXIÓN */}
      {showForm && (
        <div className="fixed inset-0 z-[300] flex flex-col sm:justify-center sm:items-center bg-black/95 backdrop-blur-xl animate-in fade-in p-0 sm:p-6">
          <div className="relative w-full h-full sm:h-auto sm:max-w-2xl sm:rounded-[4.5rem] bg-[#050301] border-t-2 sm:border-2 border-amber-500/20 flex flex-col overflow-hidden animate-in slide-in-from-bottom sm:zoom-in-95">
            <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-amber-600 to-yellow-500" />
            
            <header className="p-6 sm:p-10 flex items-center justify-between border-b border-white/5 sticky top-0 bg-[#050301] z-10">
               <div className="flex flex-col">
                  <h3 className="text-2xl sm:text-4xl font-black uppercase tracking-tighter text-white italic">Mi Revelación</h3>
                  <p className="text-[9px] font-black uppercase tracking-[0.4em] text-amber-600/40">Brilla hoy</p>
               </div>
               <button onClick={() => setShowForm(false)} className="p-4 bg-white/5 hover:bg-white/10 rounded-2xl text-white transition-all shadow-xl">
                  <X className="w-6 h-6" />
               </button>
            </header>

            <div className="flex-1 overflow-y-auto p-6 sm:p-16 space-y-8 scrollbar-hide">
              <div className="space-y-8">
                {dailyVerse && (
                  <div className="p-6 rounded-[1.5rem] bg-white/5 border border-white/5 border-l-4 border-l-amber-600">
                     <p className="text-xs font-medium text-slate-400 italic">"{dailyVerse.text}"</p>
                  </div>
                )}
                
                <div className="space-y-2">
                   <label className="text-[10px] font-black uppercase tracking-[0.4em] text-amber-600/60 ml-4">Mensaje</label>
                   <textarea value={newReflectionText} onChange={(e) => setNewReflectionText(e.target.value)} placeholder="Dios me dijo..." className="w-full p-8 rounded-[2rem] bg-white/5 border-2 border-white/5 text-white outline-none focus:border-amber-500 h-64 resize-none text-xl font-medium transition-all" autoFocus />
                </div>
              </div>

              <div className="pt-6 pb-12 sm:pb-0">
                <button onClick={handleSubmit} disabled={!newReflectionText.trim()} className="w-full py-8 rounded-[2.5rem] bg-amber-600 text-white font-black uppercase tracking-[0.3em] text-[10px] shadow-2xl active:scale-95 transition-all">
                  <Flame className="w-5 h-5 inline mr-2" /> Publicar (+50 XP)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Community;
