
import React, { useState, useMemo, useEffect } from 'react';
import { Trophy, Star, Shield, ArrowRight, Share2, Medal, Crown, Sparkles, Plus, X, Target, Zap, Clock, CloudCheck, ChevronRight, TrendingUp, Flame, Swords, Activity, Loader2, Info, LayoutGrid, ListFilter } from 'lucide-react';
import { Goal } from '../types';
import { loadDB, addGoal, updateGoalProgress } from '../store/db';
import { feedback } from '../services/audioFeedback';
import { shareContent } from '../services/shareService';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';

const Goals: React.FC<{ goals: Goal[], refreshState: () => void }> = ({ goals, refreshState }) => {
  const state = loadDB();
  const isDarkMode = state.user.theme === 'dark';
  const [showAddModal, setShowAddModal] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [activeTier, setActiveTier] = useState<Goal['type'] | 'Todos'>('Todos');
  
  const [newGoal, setNewGoal] = useState({
    title: '',
    description: '',
    type: 'Bronce' as Goal['type'],
    total: 1,
    period: 'Diario' as Goal['period']
  });

  useEffect(() => {
    const timer = setTimeout(() => setIsMounted(true), 100);
    return () => clearTimeout(timer);
  }, []);

  const filteredGoals = useMemo(() => {
    if (activeTier === 'Todos') return goals;
    return goals.filter(g => g.type === activeTier);
  }, [goals, activeTier]);

  const chartData = useMemo(() => {
    const history = state.user.xpHistory || [];
    if (history.length === 0) return [{ date: 'Inicio', xp: state.user.points }];
    
    return history.map(entry => ({
      date: new Date(entry.date).toLocaleDateString([], { day: '2-digit', month: 'short' }),
      xp: entry.points
    }));
  }, [state.user.xpHistory, state.user.points]);

  const getTierConfig = (type: string) => {
    switch (type) {
      case 'Bronce': return {
        icon: <Shield className="w-6 h-6 sm:w-8 sm:h-8" />,
        color: 'text-orange-400',
        glow: 'shadow-orange-500/20',
        border: 'border-orange-500/30',
        bg: 'bg-orange-500/5',
        xp: 100
      };
      case 'Plata': return {
        icon: <Medal className="w-6 h-6 sm:w-8 sm:h-8" />,
        color: 'text-amber-400',
        glow: 'shadow-amber-500/20',
        border: 'border-amber-500/30',
        bg: 'bg-amber-500/5',
        xp: 350
      };
      case 'Oro': return {
        icon: <Crown className="w-6 h-6 sm:w-8 sm:h-8" />,
        color: 'text-yellow-400',
        glow: 'shadow-yellow-500/40',
        border: 'border-yellow-500/40',
        bg: 'bg-yellow-500/5',
        xp: 1000
      };
      default: return {
        icon: <Target className="w-6 h-6 sm:w-8 sm:h-8" />,
        color: 'text-amber-400',
        glow: 'shadow-amber-500/20',
        border: 'border-amber-500/30',
        bg: 'bg-amber-500/5',
        xp: 0
      };
    }
  };

  const handleCreateGoal = () => {
    if (!newGoal.title.trim()) return;
    feedback.playClick();
    addGoal(newGoal);
    setShowAddModal(false);
    setNewGoal({ title: '', description: '', type: 'Bronce', total: 1, period: 'Diario' });
    refreshState();
    feedback.playSuccess();
  };

  const currentRewardXP = getTierConfig(newGoal.type).xp;

  return (
    <div className="max-w-7xl mx-auto p-3 sm:p-10 space-y-8 sm:space-y-12 animate-in fade-in duration-700 pb-40">
      
      <section className={`relative overflow-hidden rounded-[2.5rem] sm:rounded-[4rem] p-8 sm:p-16 border-2 transition-all ${isDarkMode ? 'bg-amber-950/10 border-amber-500/10 shadow-2xl shadow-black/40' : 'bg-white border-amber-50 shadow-xl shadow-amber-100/30'}`}>
        <div className="absolute top-0 right-0 w-64 h-64 sm:w-96 sm:h-96 bg-amber-600/10 blur-[100px] -mr-32 -mt-32" />
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="space-y-4 text-center md:text-left">
            <h2 className="text-3xl sm:text-6xl font-black uppercase tracking-tighter font-heading leading-tight italic uppercase">
              CENTRO DE <br/><span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-500 via-orange-600 to-yellow-500">MISIONES</span>
            </h2>
            <div className="flex flex-wrap justify-center md:justify-start gap-2 sm:gap-3">
              <div className="px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center gap-2">
                <TrendingUp className="w-3.5 h-3.5 text-amber-500" />
                <span className="text-[8px] sm:text-[10px] font-black uppercase tracking-widest text-amber-600">Misiones Activas</span>
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2">
                <CloudCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span className="text-[8px] sm:text-[10px] font-black uppercase tracking-widest text-emerald-600">{goals.filter(g => g.completed).length} Completadas</span>
              </div>
            </div>
          </div>

          <button onClick={() => setShowAddModal(true)} className="w-full md:w-auto group relative px-10 py-5 sm:px-12 sm:py-6 bg-gradient-to-r from-amber-600 to-orange-700 text-white rounded-[1.8rem] sm:rounded-[2.2rem] font-black uppercase text-[10px] sm:text-xs tracking-[0.2em] shadow-2xl active:scale-95 transition-all flex items-center justify-center gap-4">
            <Plus className="w-5 h-5 sm:w-6 h-6" /> Nueva Misión
          </button>
        </div>
      </section>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-6 px-2">
         <div className="flex items-center gap-4">
            <div className={`p-4 rounded-2xl ${isDarkMode ? 'bg-amber-600/10 text-amber-500' : 'bg-amber-50 text-amber-700'}`}>
               <ListFilter className="w-6 h-6" />
            </div>
            <div>
               <h3 className="text-xl font-black uppercase tracking-tighter italic">Divisiones de Fe</h3>
               <p className="text-[10px] font-black uppercase tracking-widest opacity-40">Selecciona tu rango de combate</p>
            </div>
         </div>

         <div className={`p-2 rounded-[1.8rem] flex gap-2 border shadow-inner ${isDarkMode ? 'bg-black/40 border-white/5' : 'bg-amber-50 border-amber-100'}`}>
            {(['Todos', 'Bronce', 'Plata', 'Oro'] as const).map(tier => (
               <button 
                key={tier}
                onClick={() => { feedback.playClick(); setActiveTier(tier); }}
                className={`px-6 py-3 rounded-[1.2rem] font-black uppercase text-[9px] tracking-widest transition-all ${activeTier === tier ? 'bg-amber-600 text-white shadow-lg' : 'text-amber-700/40 hover:text-amber-600'}`}
               >
                  {tier}
               </button>
            ))}
         </div>
      </div>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 px-2 sm:px-0">
        {filteredGoals.map((goal) => {
          const config = getTierConfig(goal.type);
          const progressPercent = (goal.progress / goal.total) * 100;

          return (
            <div key={goal.id} className={`p-8 sm:p-10 rounded-[3rem] border-2 transition-all hover:translate-y-[-10px] relative group overflow-hidden ${goal.completed ? (isDarkMode ? 'bg-emerald-950/10 border-emerald-500/20' : 'bg-emerald-50 border-emerald-100 shadow-emerald-100/20') : (isDarkMode ? 'bg-amber-950/5 border-white/5 shadow-2xl shadow-black/30' : 'bg-white border-amber-50 shadow-xl')}`}>
              <div className="flex justify-between items-start mb-8">
                 <div className={`p-4 rounded-2xl ${config.bg} ${config.color} border ${config.border} shadow-lg`}>
                    {config.icon}
                 </div>
                 <div className="text-right">
                    <span className="text-[9px] font-black uppercase tracking-widest opacity-40 italic">Rango {goal.type}</span>
                    <p className={`text-lg font-black ${config.color}`}>+{config.xp} XP</p>
                 </div>
              </div>

              <div className="space-y-6">
                <div className="space-y-2">
                  <h4 className={`text-xl font-black uppercase tracking-tight italic ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{goal.title}</h4>
                  {goal.description && <p className="text-xs font-medium opacity-60 line-clamp-2">{goal.description}</p>}
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between items-end">
                    <span className="text-[8px] font-black uppercase tracking-widest text-amber-700/60">{goal.period}</span>
                    <span className="text-xs font-black text-amber-600">{goal.progress} / {goal.total}</span>
                  </div>
                  <div className={`h-4 w-full rounded-full border p-1 overflow-hidden ${isDarkMode ? 'bg-black/40 border-white/5' : 'bg-amber-50 border-amber-100'}`}>
                    <div className="h-full rounded-full bg-gradient-to-r from-amber-600 to-yellow-500 shadow-lg transition-all duration-1000" style={{ width: `${Math.max(8, progressPercent)}%` }} />
                  </div>
                </div>

                <div className="pt-6 border-t border-amber-500/10 flex justify-between items-center">
                  <button onClick={() => shareContent(goal.title, `Misión completada: ${goal.title}`)} className="p-3 text-amber-700/40 hover:text-amber-500">
                    <Share2 className="w-5 h-5" />
                  </button>
                  {!goal.completed && (
                    <button onClick={() => { feedback.playClick(); updateGoalProgress(goal.id, 1); refreshState(); }} className="px-6 py-3 rounded-xl bg-amber-600 text-white font-black uppercase text-[9px] tracking-widest shadow-lg active:scale-95 transition-all">
                      Progresar <ChevronRight className="w-4 h-4 inline" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* MODAL NUEVA MISIÓN (ADAPTIVE SHEET) */}
      {showAddModal && (
        <div className="fixed inset-0 z-[300] flex flex-col sm:justify-center sm:items-center bg-black/95 backdrop-blur-xl animate-in fade-in p-0 sm:p-6">
          <div className="relative w-full h-full sm:h-auto sm:max-h-[95vh] sm:max-w-2xl sm:rounded-[4.5rem] bg-[#050301] border-t-2 sm:border-2 border-amber-500/20 flex flex-col overflow-hidden animate-in slide-in-from-bottom sm:zoom-in-95">
            <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-amber-600 to-orange-600" />
            
            <header className="p-6 sm:p-10 flex items-center justify-between border-b border-white/5 sticky top-0 bg-[#050301] z-10">
               <div className="flex flex-col">
                  <h3 className="text-2xl sm:text-4xl font-black uppercase tracking-tighter text-white italic">Nueva Misión</h3>
                  <p className="text-[8px] font-black uppercase tracking-[0.4em] text-amber-600/40">Traza tu camino de luz</p>
               </div>
               <button onClick={() => setShowAddModal(false)} className="p-4 bg-white/5 hover:bg-white/10 rounded-2xl text-white transition-all shadow-xl">
                  <X className="w-6 h-6" />
               </button>
            </header>

            <div className="flex-1 overflow-y-auto p-6 sm:p-16 space-y-8 scrollbar-hide">
              <div className="space-y-6">
                <div className="space-y-2">
                   <label className="text-[9px] font-black uppercase tracking-[0.4em] text-amber-600/60 ml-4">Nombre de la Misión</label>
                   <input value={newGoal.title} onChange={(e) => setNewGoal({...newGoal, title: e.target.value})} placeholder="Ej: Lectura Diaria" className="w-full px-8 py-5 rounded-2xl bg-white/5 border-2 border-white/5 text-white outline-none focus:border-amber-500 transition-all font-bold" autoFocus />
                </div>
                <div className="space-y-2">
                   <label className="text-[9px] font-black uppercase tracking-[0.4em] text-amber-600/60 ml-4">Descripción</label>
                   <textarea value={newGoal.description} onChange={(e) => setNewGoal({...newGoal, description: e.target.value})} placeholder="¿Qué quieres lograr?..." className="w-full px-8 py-5 rounded-3xl bg-white/5 border-2 border-white/5 text-white outline-none focus:border-amber-500 h-24 resize-none transition-all" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <label className="text-[9px] font-black uppercase tracking-[0.4em] text-amber-600/60 ml-4">Rango</label>
                    <div className="flex flex-col gap-2">
                       {(['Bronce', 'Plata', 'Oro'] as Goal['type'][]).map(t => (
                         <button key={t} onClick={() => setNewGoal({...newGoal, type: t})} className={`py-4 rounded-xl font-black uppercase text-[9px] tracking-widest border transition-all ${newGoal.type === t ? 'bg-amber-600 text-white border-amber-600 shadow-lg' : 'bg-white/5 text-slate-400 border-transparent'}`}>
                           {t}
                         </button>
                       ))}
                    </div>
                  </div>
                  <div className="space-y-3">
                    <label className="text-[9px] font-black uppercase tracking-[0.4em] text-amber-600/60 ml-4">Frecuencia</label>
                    <div className="flex flex-col gap-2">
                       {(['Diario', 'Semanal', 'Mensual'] as Goal['period'][]).map(p => (
                         <button key={p} onClick={() => setNewGoal({...newGoal, period: p})} className={`py-4 rounded-xl font-black uppercase text-[9px] tracking-widest border transition-all ${newGoal.period === p ? 'bg-orange-600 text-white border-orange-600 shadow-lg' : 'bg-white/5 text-slate-400 border-transparent'}`}>
                           {p}
                         </button>
                       ))}
                    </div>
                  </div>
                </div>

                <div className="p-6 bg-amber-500/5 rounded-[2rem] border border-amber-500/10 flex justify-between items-center">
                   <div className="flex items-center gap-4">
                      <Star className="w-6 h-6 text-amber-600 fill-current" />
                      <div>
                         <span className="block text-[8px] font-black uppercase tracking-widest text-amber-800">Recompensa</span>
                         <span className="text-xl font-black text-amber-600">+{currentRewardXP} XP</span>
                      </div>
                   </div>
                </div>
              </div>

              <div className="pt-6 pb-12 sm:pb-0">
                <button onClick={handleCreateGoal} disabled={!newGoal.title.trim()} className="w-full py-8 rounded-[2.5rem] bg-amber-600 text-white font-black uppercase tracking-[0.3em] text-[10px] shadow-2xl active:scale-95 transition-all">Confirmar Misión</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Goals;
