
import React, { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Heart, Share2, Volume2, Search, BookOpen, Loader2, ArrowRight, AlertCircle, RefreshCw, CheckCircle2, Zap, CloudDownload, FileJson, Pause, X, Sparkles, MessageCircle, ArrowUpRight, Book as BookIcon, Library, Compass } from 'lucide-react';
import { tts } from '../services/ttsService';
import { searchBible } from '../services/bibleService';
import { BibleVerse } from '../types';
import { loadDB, toggleFavorite } from '../store/db';
import { feedback } from '../services/audioFeedback';
import { shareContent } from '../services/shareService';
import { BIBLE_BOOKS, BIBLE_CHAPTER_COUNTS } from '../constants';

const QUICK_TOPICS = [
  { label: 'Ansiedad', emoji: '😌', query: 'ansiedad' },
  { label: 'Paz', emoji: '🕊️', query: 'paz' },
  { label: 'Fortaleza', emoji: '💪', query: 'fortaleza' },
  { label: 'Amor', emoji: '❤️', query: 'amor' },
  { label: 'Miedo', emoji: '🛡️', query: 'miedo' },
  { label: 'Tristeza', emoji: '💧', query: 'tristeza' }
];

const Bible: React.FC<{ refreshState: () => void }> = ({ refreshState }) => {
  const state = loadDB();
  const isDarkMode = state.user.theme === 'dark';

  const [view, setView] = useState<'library' | 'reader' | 'search_results'>('library');
  const [currentBook, setCurrentBook] = useState('Juan');
  const [currentChapter, setCurrentChapter] = useState(3);
  const [chapterVerses, setChapterVerses] = useState<BibleVerse[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<BibleVerse[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const maxChapters = useMemo(() => BIBLE_CHAPTER_COUNTS[currentBook] || 1, [currentBook]);

  useEffect(() => {
    const jumpTo = localStorage.getItem('ignite_jump_to');
    if (jumpTo) {
      try {
        const { book, chapter } = JSON.parse(jumpTo);
        setCurrentBook(book);
        setCurrentChapter(chapter);
        setView('reader');
        localStorage.removeItem('ignite_jump_to');
      } catch (e) { console.error(e); }
    }
  }, []);

  useEffect(() => {
    if (view === 'reader') {
      loadFullChapter(currentBook, currentChapter);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [currentBook, currentChapter, view]);

  useEffect(() => {
    return () => tts.stop();
  }, []);

  const loadFullChapter = async (book: string, chapter: number) => {
    setIsLoading(true);
    setError(null);
    try {
      const results = await searchBible({ book, chapter });
      if (results.length === 0) {
        setError(`El capítulo ${chapter} de ${book} no está disponible.`);
      } else {
        setChapterVerses(results.sort((a: any, b: any) => a.verse - b.verse));
      }
    } catch (e) { 
      setError("Error al cargar la Palabra.");
    } finally { 
      setIsLoading(false); 
    }
  };

  const handleToggleFavorite = (verse: BibleVerse) => {
    feedback.playClick();
    toggleFavorite(verse);
    refreshState();
  };

  const handlePlayChapter = async () => {
    if (chapterVerses.length === 0) return;
    if (isSpeaking) {
      tts.stop();
      // Use setIsSpeaking instead of non-existent setIsPlaying
      setIsSpeaking(false);
    } else {
      setIsSpeaking(true);
      const fullText = chapterVerses.map(v => v.text).join(' ');
      tts.play(fullText);
      const interval = setInterval(() => {
        if (!tts.isSpeaking()) {
          setIsSpeaking(false);
          clearInterval(interval);
        }
      }, 500);
    }
  };

  const handleSelectBook = (book: string) => {
    feedback.playClick();
    setCurrentBook(book);
    setCurrentChapter(1);
    setView('reader');
  };

  const handlePrevChapter = () => {
    if (currentChapter > 1) {
      feedback.playClick();
      setCurrentChapter(prev => prev - 1);
    }
  };

  const handleNextChapter = () => {
    if (currentChapter < maxChapters) {
      feedback.playClick();
      setCurrentChapter(prev => prev + 1);
    }
  };

  const isFavorited = (v: BibleVerse) => state.user.favorites.some(f => f.book === v.book && f.chapter === v.chapter && f.verse === v.verse);

  const handleSearch = async (e?: React.FormEvent, customQuery?: string) => {
    if (e) e.preventDefault();
    const queryToUse = customQuery || searchQuery;
    if (!queryToUse.trim()) return;
    
    feedback.playClick();
    setIsSearching(true);
    setView('search_results');
    setSearchQuery(queryToUse);
    
    try {
      const results = await searchBible({ query: queryToUse });
      setSearchResults(results);
    } catch (err) { console.error(err); }
    finally { setIsSearching(false); }
  };

  const goToVerse = (verse: BibleVerse) => {
    feedback.playClick();
    setCurrentBook(verse.book);
    setCurrentChapter(verse.chapter);
    setView('reader');
  };

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-10 pb-40">
      
      <div className="flex justify-center mb-8 gap-3 sm:gap-4 overflow-x-auto pb-2 scrollbar-hide sticky top-[4.5rem] z-50 py-2">
         <button onClick={() => setView('library')} className={`whitespace-nowrap px-6 py-3 rounded-2xl font-black uppercase text-[9px] tracking-widest transition-all flex items-center gap-2 backdrop-blur-md ${view === 'library' ? 'bg-amber-600 text-white shadow-xl' : (isDarkMode ? 'bg-black/60 text-amber-500/60 border border-white/5' : 'bg-white/80 text-amber-700/60 border border-amber-100')}`}>
            <Library className="w-4 h-4" /> Estantería
         </button>
         <button onClick={() => setView('search_results')} className={`whitespace-nowrap px-6 py-3 rounded-2xl font-black uppercase text-[9px] tracking-widest transition-all flex items-center gap-2 backdrop-blur-md ${view === 'search_results' ? 'bg-amber-600 text-white shadow-xl' : (isDarkMode ? 'bg-black/60 text-amber-500/60 border border-white/5' : 'bg-white/80 text-amber-700/60 border border-amber-100')}`}>
            <Compass className="w-4 h-4" /> Buscador
         </button>
      </div>

      {(view === 'library' || view === 'search_results') && (
        <section className={`relative overflow-hidden rounded-[2.5rem] sm:rounded-[3rem] p-6 sm:p-16 mb-10 border-2 ${isDarkMode ? 'bg-amber-950/10 border-amber-500/10' : 'bg-white border-amber-50 shadow-xl'}`}>
           <div className="absolute top-0 right-0 w-64 h-64 bg-amber-600/10 blur-[100px] -mr-32 -mt-32" />
           <div className="relative z-10 space-y-6 sm:space-y-8 text-center sm:text-left">
              <div>
                <h2 className={`text-3xl sm:text-7xl font-black uppercase tracking-tighter leading-none mb-2 ${isDarkMode ? 'text-white' : 'text-amber-950'}`}>La Palabra <br/> <span className="text-amber-600 text-transparent bg-clip-text bg-gradient-to-r from-amber-500 to-orange-600">Es Viva</span></h2>
                <p className="text-[10px] font-black uppercase tracking-[0.4em] opacity-40">Reina Valera 1960</p>
              </div>

              <form onSubmit={handleSearch} className="relative group max-w-2xl">
                 <Search className="absolute left-4 sm:left-6 top-1/2 -translate-y-1/2 w-4 sm:w-5 h-4 sm:h-5 text-amber-500" />
                 <input 
                  type="text" 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Busca un tema o cita..." 
                  className={`w-full pl-12 sm:pl-16 pr-24 sm:pr-28 py-5 rounded-[1.8rem] sm:rounded-[2.2rem] border-2 outline-none font-bold transition-all text-sm sm:text-base ${isDarkMode ? 'bg-black/40 border-white/5 focus:border-amber-500 text-white' : 'bg-slate-50 border-transparent focus:bg-white focus:border-amber-600'}`}
                 />
                 <button type="submit" className="absolute right-3 top-1/2 -translate-y-1/2 px-4 py-2.5 bg-amber-600 text-white rounded-2xl font-black uppercase text-[8px] tracking-widest shadow-lg">Localizar</button>
              </form>

              <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
                 {QUICK_TOPICS.map(t => (
                   <button key={t.label} onClick={() => handleSearch(undefined, t.query)} className={`px-4 py-2.5 rounded-xl border font-black uppercase text-[8px] tracking-widest flex items-center gap-2 transition-all ${searchQuery === t.query ? 'bg-amber-600 border-amber-600 text-white' : (isDarkMode ? 'bg-white/5 border-white/10 text-amber-500/60 hover:bg-white/10' : 'bg-white border-amber-100 text-amber-600 shadow-sm')}`}>
                      {t.emoji} {t.label}
                   </button>
                 ))}
              </div>
           </div>
        </section>
      )}

      {view === 'reader' && (
        <div className="max-w-4xl mx-auto animate-in slide-in-from-bottom-6 duration-500">
           {/* Navigation Bar Adaptive */}
           <div className={`sticky top-20 sm:top-24 z-40 p-2 sm:p-4 rounded-3xl sm:rounded-[3rem] border-2 shadow-2xl flex items-center justify-between gap-2 glass ${isDarkMode ? 'border-amber-500/10' : 'border-amber-100'}`}>
              <button onClick={() => setView('library')} className="p-3.5 bg-amber-500/10 text-amber-700 rounded-2xl shrink-0"><ChevronLeft className="w-5 h-5" /></button>
              
              <div className="flex items-center gap-2 overflow-hidden px-1">
                <button onClick={handlePrevChapter} disabled={currentChapter <= 1} className="p-2 transition-opacity shrink-0 text-amber-600 disabled:opacity-20"><ChevronLeft className="w-5 h-5"/></button>
                <div className="text-center min-w-[80px]">
                  <h2 className="text-sm sm:text-lg font-black uppercase tracking-tighter truncate text-amber-900 dark:text-amber-50">{currentBook}</h2>
                  <span className="text-[7px] font-black text-amber-500 uppercase tracking-[0.2em] block">Cap. {currentChapter}</span>
                </div>
                <button onClick={handleNextChapter} disabled={currentChapter >= maxChapters} className="p-2 transition-opacity shrink-0 text-amber-600 disabled:opacity-20"><ChevronRight className="w-5 h-5"/></button>
              </div>

              <button onClick={handlePlayChapter} className="p-3.5 bg-amber-600 text-white rounded-2xl shadow-lg active:scale-95 transition-all shrink-0">
                {isSpeaking ? <Pause className="w-5 h-5 fill-current" /> : <Volume2 className="w-5 h-5" />}
              </button>
           </div>
           
           <div className={`mt-8 p-6 sm:p-20 rounded-[3rem] sm:rounded-[4.5rem] border-2 transition-all relative ${isDarkMode ? 'bg-[#0f0802]/60 border-white/5' : 'bg-white border-amber-50 shadow-2xl'}`}>
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-amber-600 to-orange-600" />
              
              {isLoading ? (
                <div className="space-y-8 py-10">
                  {[1,2,3,4,5,6].map(i => <div key={i} className="h-4 bg-amber-500/5 rounded-full w-full animate-pulse" />)}
                </div>
              ) : error ? (
                <div className="py-20 text-center space-y-4">
                  <AlertCircle className="w-12 h-12 text-orange-500 mx-auto opacity-40" />
                  <p className="text-[10px] text-orange-600 font-black uppercase tracking-widest">{error}</p>
                </div>
              ) : (
                chapterVerses.map(v => (
                  <div key={v.verse} className="mb-10 group flex flex-col sm:flex-row gap-4 sm:gap-8">
                    <div className="flex items-center gap-3 sm:flex-col sm:gap-0 sm:shrink-0">
                      <span className="shrink-0 w-8 h-8 rounded-xl border-2 border-amber-500/10 text-[10px] font-black flex items-center justify-center text-amber-500/40 group-hover:bg-amber-500 group-hover:text-white transition-all">{v.verse}</span>
                      <div className="sm:hidden h-[2px] flex-1 bg-amber-500/5" />
                    </div>
                    <div className="flex-1 space-y-6">
                       <p className={`text-lg sm:text-2xl leading-[1.6] font-medium transition-colors ${isDarkMode ? 'text-amber-50/90' : 'text-amber-950'} group-hover:text-amber-600`}>{v.text}</p>
                       <div className="flex gap-4">
                          <button onClick={() => handleToggleFavorite(v)} className={`w-11 h-11 rounded-2xl border-2 transition-all active:scale-90 flex items-center justify-center ${isFavorited(v) ? 'bg-orange-500 border-orange-500 text-white shadow-lg shadow-orange-500/20' : 'bg-amber-500/5 border-amber-500/10 text-amber-500/40 hover:text-amber-600'}`}>
                             <Heart className={`w-5 h-5 ${isFavorited(v) ? 'fill-current' : ''}`} />
                          </button>
                          <button onClick={() => shareContent(`${v.book} ${v.chapter}:${v.verse}`, v.text)} className="w-11 h-11 rounded-2xl bg-amber-500/5 border-2 border-amber-500/10 text-amber-500/40 hover:text-amber-600 hover:bg-amber-500/10 active:scale-90 transition-all flex items-center justify-center">
                             <Share2 className="w-5 h-5" />
                          </button>
                       </div>
                    </div>
                  </div>
                ))
              )}
           </div>
        </div>
      )}

      {view === 'library' && (
        <div className="space-y-12 sm:space-y-16 mt-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 sm:gap-16">
             {Object.entries(BIBLE_BOOKS).map(([testament, groups]) => (
               <div key={testament} className="space-y-8">
                  <h3 className="text-2xl font-black uppercase tracking-tighter border-b-4 border-amber-500/10 pb-4 inline-block italic">{testament === 'antiguo' ? 'Antiguo Testamento' : 'Nuevo Testamento'}</h3>
                  <div className="space-y-10">
                    {(groups as any[]).map(group => (
                      <div key={group.cat} className="space-y-4">
                        <span className="text-[8px] font-black uppercase tracking-[0.5em] text-amber-600 opacity-60 ml-4">{group.cat}</span>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                          {group.books.map((b: string) => (
                            <button key={b} onClick={() => handleSelectBook(b)} className={`p-5 rounded-2xl border-2 font-black text-[10px] uppercase tracking-tighter text-center transition-all hover:-translate-y-1 hover:border-amber-500/40 ${isDarkMode ? 'bg-white/5 border-white/5 text-amber-50' : 'bg-white border-amber-50 text-amber-950 shadow-sm'}`}>
                               {b}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
               </div>
             ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Bible;
