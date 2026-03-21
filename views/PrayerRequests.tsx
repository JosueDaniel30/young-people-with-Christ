
import React, { useState, useEffect } from 'react';
import { Heart, Send, Plus, Clock, ShieldCheck, Flame, Waves, Users, Zap, Loader2, CheckCircle2, Star, Lock } from 'lucide-react';
import { loadDB, addPrayerRequest, joinPrayer, subscribeToPrayers, updatePrayerStatus } from '../store/db';
import { feedback } from '../services/audioFeedback';
import { PrayerRequest } from '../types';
import { auth } from '../services/firebaseConfig';

const PrayerRequests: React.FC<{ refreshState: () => void }> = ({ refreshState }) => {
  const state = loadDB();
  const isDarkMode = state.user.theme === 'dark';
  const isGuest = auth.currentUser?.isAnonymous;
  const [requests, setRequests] = useState<PrayerRequest[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [newRequest, setNewRequest] = useState({ text: '', category: 'Otros' });
  const [isSyncing, setIsSyncing] = useState(true);

  const categories = ['Salud', 'Familia', 'Estudios', 'Provisión', 'Guía', 'Otros'];
  const currentUserId = auth.currentUser?.uid || state.user.id;

  useEffect(() => {
    // Solo permitir suscripción si no es invitado (o si la lógica de la iglesia lo permite)
    // Para esta solicitud, aseguramos que los usuarios registrados vean todo.
    const unsubscribe = subscribeToPrayers((data) => {
      setRequests(data);
      setIsSyncing(false);
      refreshState();
    });
    return () => unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isGuest) return;
    if (!newRequest.text.trim()) return;

    feedback.playClick();
    await addPrayerRequest(newRequest);
    setNewRequest({ text: '', category: 'Otros' });
    setShowForm(false);
    feedback.playSuccess();
  };

  const handleJoin = (id: string) => {
    if (isGuest) return;
    feedback.playClick();
    joinPrayer(id);
  };

  const handleToggleStatus = (id: string, currentStatus?: string) => {
    feedback.playClick();
    const nextStatus = currentStatus === 'answered' ? 'active' : 'answered';
    updatePrayerStatus(id, nextStatus);
  };

  if (isGuest) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-10 text-center space-y-6">
         <div className="w-24 h-24 bg-amber-500/10 rounded-full flex items-center justify-center text-amber-500/40">
            <Lock className="w-10 h-10" />
         </div>
         <h2 className="text-3xl font-black uppercase tracking-tighter">Acceso Restringido</h2>
         <p className="text-xs text-amber-700/60 font-medium max-w-xs">Solo los guerreros registrados pueden entrar al Altar de Clamor y ver las peticiones de los hermanos.</p>
         <button onClick={() => auth.signOut()} className="px-10 py-4 bg-amber-600 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl">Registrarme Ahora</button>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-10 max-w-5xl mx-auto space-y-12 animate-in fade-in duration-700 pb-40">
      <section className="relative overflow-hidden rounded-[3.5rem] p-10 sm:p-16">
        <div className="absolute inset-0 bg-gradient-to-br from-amber-600 via-orange-600 to-yellow-600 opacity-90" />
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="text-center md:text-left space-y-4">
             <div className="inline-flex items-center gap-3 px-4 py-1.5 bg-white/20 backdrop-blur-md rounded-full border border-white/30">
               <Waves className="w-4 h-4 text-white animate-pulse" />
               <span className="text-[10px] font-black uppercase tracking-widest text-white">Altar de Clamor en Vivo</span>
               {isSyncing && <Loader2 className="w-3 h-3 text-white animate-spin" />}
             </div>
             <h2 className="text-4xl sm:text-7xl font-black text-white tracking-tighter font-heading leading-tight">
               FUEGO DE <br/><span className="text-transparent bg-clip-text bg-gradient-to-r from-white to-white/40">INTERCESIÓN</span>
             </h2>
          </div>
          <button 
            onClick={() => { feedback.playClick(); setShowForm(!showForm); }}
            className="px-10 py-6 bg-white text-orange-700 rounded-[2rem] font-black uppercase text-xs tracking-widest shadow-2xl active:scale-95 transition-all flex items-center gap-4"
          >
            <Plus className="w-6 h-6" /> Abrir Petición
          </button>
        </div>
      </section>

      {showForm && (
        <form onSubmit={handleSubmit} className={`p-10 rounded-[3rem] border-2 animate-in slide-in-from-top duration-500 space-y-8 ${isDarkMode ? 'bg-amber-950/20 border-amber-500/10' : 'bg-white border-amber-100 shadow-2xl shadow-amber-100/30'}`}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <label className="text-[10px] font-black uppercase tracking-widest text-amber-600 ml-4">Categoría</label>
              <div className="flex flex-wrap gap-2">
                {categories.map(cat => (
                  <button
                    key={cat} type="button"
                    onClick={() => setNewRequest({...newRequest, category: cat})}
                    className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all ${newRequest.category === cat ? 'bg-amber-600 border-amber-600 text-white shadow-lg shadow-amber-600/20' : 'bg-amber-50 dark:bg-white/5 border-transparent text-amber-700/60'}`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-4">
               <label className="text-[10px] font-black uppercase tracking-widest text-amber-600 ml-4">Tu Necesidad</label>
               <textarea 
                value={newRequest.text}
                onChange={(e) => setNewRequest({...newRequest, text: e.target.value})}
                placeholder="Dinos tu carga, hijo mío..."
                className={`w-full p-6 rounded-[2rem] h-32 outline-none focus:ring-2 focus:ring-amber-500 transition-all font-medium ${isDarkMode ? 'bg-black/40 text-white border-white/5' : 'bg-amber-50/50 text-amber-950 border-transparent'}`}
               />
            </div>
          </div>
          <div className="flex justify-end gap-4">
            <button type="button" onClick={() => setShowForm(false)} className="text-[10px] font-black uppercase text-amber-700/40">Cancelar</button>
            <button type="submit" className="px-10 py-4 bg-amber-600 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest flex items-center gap-3 shadow-xl shadow-amber-600/20">
              <Send className="w-4 h-4" /> Enviar al Altar
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {requests.length > 0 ? (
          requests.map((req) => {
            const isOwner = req.userId === currentUserId;
            const isAnswered = req.status === 'answered';

            return (
              <div 
                key={req.id} 
                className={`group p-8 rounded-[3.5rem] border-2 transition-all relative overflow-hidden ${
                  isAnswered 
                    ? (isDarkMode ? 'bg-emerald-950/20 border-emerald-500/30' : 'bg-emerald-50 border-emerald-200 shadow-emerald-100')
                    : (isDarkMode ? 'bg-amber-950/20 border-white/5' : 'bg-white border-amber-50 shadow-xl shadow-amber-100/10')
                }`}
              >
                {isAnswered && (
                  <div className="absolute top-6 right-8 flex items-center gap-2 px-3 py-1 bg-emerald-500 text-white rounded-full shadow-lg shadow-emerald-500/20 animate-bounce">
                    <Star className="w-3 h-3 fill-current" />
                    <span className="text-[8px] font-black uppercase tracking-widest">Respondida</span>
                  </div>
                )}

                <div className="flex items-center gap-4 mb-6">
                  <img src={req.userPhoto} className="w-12 h-12 rounded-2xl object-cover border-2 border-amber-500/20" alt="" />
                  <div>
                    <h4 className="font-black text-sm uppercase text-amber-950 dark:text-amber-50">{req.userName}</h4>
                    <span className="text-[8px] text-amber-700/40 font-black uppercase">{new Date(req.createdAt).toLocaleString()}</span>
                  </div>
                </div>

                <p className={`text-xl font-medium italic mb-8 ${isDarkMode ? 'text-amber-100/80' : 'text-amber-900/80'} ${isAnswered ? 'text-emerald-900 dark:text-emerald-100' : ''}`}>
                  "{req.request}"
                </p>

                <div className="flex items-center justify-between pt-6 border-t border-amber-500/10">
                  <div className="flex items-center gap-3">
                    <Users className="w-4 h-4 text-amber-700/40" />
                    <span className="text-xs font-black text-amber-600">{req.prayersCount} Unidoss</span>
                  </div>

                  <div className="flex gap-2">
                    {isOwner ? (
                      <button 
                        onClick={() => handleToggleStatus(req.id, req.status)}
                        className={`flex items-center gap-3 px-6 py-3 rounded-2xl font-black uppercase text-[9px] transition-all shadow-md active:scale-95 ${
                          isAnswered 
                            ? 'bg-amber-600 text-white' 
                            : 'bg-emerald-600 text-white shadow-emerald-600/20'
                        }`}
                      >
                        {isAnswered ? <Flame className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                        {isAnswered ? 'Volver a Orar' : '¡Respondida!'}
                      </button>
                    ) : (
                      <button 
                        onClick={() => handleJoin(req.id)}
                        disabled={req.prayers?.includes(currentUserId) || isAnswered}
                        className={`flex items-center gap-3 px-6 py-3 rounded-2xl font-black uppercase text-[9px] transition-all shadow-md active:scale-95 ${
                          req.prayers?.includes(currentUserId) 
                            ? 'bg-emerald-500 text-white shadow-emerald-500/20' 
                            : isAnswered 
                              ? 'bg-slate-100 dark:bg-white/5 text-slate-400 opacity-50 cursor-not-allowed'
                              : 'bg-amber-600 text-white shadow-amber-600/20'
                        }`}
                      >
                        <Flame className="w-4 h-4" /> 
                        {req.prayers?.includes(currentUserId) ? 'Estoy Orando' : isAnswered ? 'Victoria' : 'Unirme'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="col-span-full py-40 text-center">
             <ShieldCheck className="w-12 h-12 text-amber-200 mx-auto mb-4" />
             <p className="text-lg font-bold opacity-30 uppercase tracking-widest text-amber-800">El Altar de Clamor está listo para recibirte.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default PrayerRequests;
