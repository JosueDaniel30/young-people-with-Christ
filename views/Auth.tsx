
import React, { useState, useEffect } from 'react';
import { AlertCircle, Loader2, User, Zap, Mail, Lock, Ghost, CheckCircle2, Circle, ArrowRight, KeyRound } from 'lucide-react';
import { feedback } from '../services/audioFeedback.ts';
import { auth, db } from '../services/firebaseConfig';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signInAnonymously,
  updateProfile,
  sendPasswordResetEmail
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { saveDB, loadDB, addNotification } from '../store/db';
import { INITIAL_USER } from '../constants';

const REMEMBER_KEY = 'ignite_remember_email';

export default function Auth({ onLogin }: { onLogin: () => void }) {
  const [isRegister, setIsRegister] = useState(false);
  const [isResetMode, setIsResetMode] = useState(false);
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [name, setName] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const savedEmail = localStorage.getItem(REMEMBER_KEY);
    if (savedEmail) setEmail(savedEmail);
  }, []);

  const handleResetPassword = async () => {
    if (!email) { setError('Introduce tu correo primero.'); return; }
    setIsLoading(true);
    setError('');
    try {
      await sendPasswordResetEmail(auth, email);
      setSuccessMsg('¡Correo enviado! Revisa tu bandeja de entrada.');
      addNotification('Seguridad', 'Se ha enviado un enlace de recuperación.', 'info');
      feedback.playSuccess();
    } catch (err: any) {
      setError('No pudimos enviar el correo. Verifica tu dirección.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAuthAction = async () => {
    feedback.playClick();
    if (isRegister && !name.trim()) { setError('Dinos tu apodo, guerrero'); return; }
    if (!email || !pass) { setError('Faltan credenciales'); return; }
    setError('');
    setIsLoading(true);

    try {
      let userCredential;
      if (isRegister) {
        userCredential = await createUserWithEmailAndPassword(auth, email, pass);
        await updateProfile(userCredential.user, { displayName: name });
        const newUser = { ...INITIAL_USER, id: userCredential.user.uid, name: name.trim(), email, lastLoginDate: new Date().toISOString() };
        await setDoc(doc(db, "users", userCredential.user.uid), newUser);
      } else {
        userCredential = await signInWithEmailAndPassword(auth, email, pass);
      }

      if (rememberMe) localStorage.setItem(REMEMBER_KEY, email);
      else localStorage.removeItem(REMEMBER_KEY);

      const state = loadDB();
      const userDoc = await getDoc(doc(db, "users", userCredential.user.uid));
      if (userDoc.exists()) {
        const userData = userDoc.data();
        state.user = { ...userData, id: userCredential.user.uid } as any;
        if (userData.goals) state.goals = userData.goals;
      }
      
      saveDB(state);
      feedback.playSuccess();
      onLogin();
    } catch (err: any) {
      if (err.code === 'auth/invalid-credential') setError('Credenciales incorrectas.');
      else if (err.code === 'auth/email-already-in-use') setError('Este correo ya está en uso.');
      else setError('Error de conexión.');
    } finally { setIsLoading(false); }
  };

  const handleGuestLogin = async () => {
    feedback.playClick();
    setIsLoading(true);
    try {
      const userCredential = await signInAnonymously(auth);
      const uid = userCredential.user.uid;
      const userData = { ...INITIAL_USER, id: uid, name: 'Visitante de Luz', isGuest: true, lastLoginDate: new Date().toISOString() };
      await setDoc(doc(db, "users", uid), userData);
      const state = loadDB();
      state.user = userData as any;
      saveDB(state);
      feedback.playSuccess();
      onLogin();
    } catch (e) { setError('Fallo al entrar como invitado.'); }
    finally { setIsLoading(false); }
  };

  if (isResetMode) {
    return (
      <div className="min-h-screen bg-[#050402] flex flex-col items-center justify-center p-6 relative overflow-hidden">
        <div className="absolute top-[-20%] left-[-10%] w-[100%] h-[100%] bg-amber-600/10 blur-[200px] rounded-full" />
        <div className="w-full max-w-md relative z-10 space-y-12 animate-in zoom-in-95 duration-500">
           <div className="text-center space-y-4">
              <div className="w-20 h-20 bg-amber-600 rounded-3xl flex items-center justify-center mx-auto shadow-2xl">
                 <KeyRound className="w-10 h-10 text-white" />
              </div>
              <h2 className="text-4xl font-black text-white uppercase tracking-tighter">Recuperar</h2>
           </div>
           
           <div className="backdrop-blur-3xl bg-white/5 p-10 rounded-[3rem] border border-white/10 shadow-2xl space-y-8">
              <div className="space-y-4">
                 <p className="text-[10px] text-white/40 font-bold uppercase text-center tracking-widest leading-relaxed">Te enviaremos un enlace para que cambies tu contraseña.</p>
                 <input 
                    type="email" 
                    value={email} 
                    onChange={e => setEmail(e.target.value)} 
                    placeholder="Tu Email" 
                    className="w-full bg-black/40 border border-white/5 rounded-3xl px-8 py-5 text-white focus:border-amber-500 outline-none transition-all placeholder:text-white/20 font-bold" 
                 />
                 {error && <p className="text-red-500 text-[10px] font-black uppercase text-center">{error}</p>}
                 {successMsg && <p className="text-emerald-500 text-[10px] font-black uppercase text-center">{successMsg}</p>}
              </div>

              <button 
                onClick={handleResetPassword} 
                disabled={isLoading || !!successMsg}
                className="w-full bg-amber-600 text-white font-black py-6 rounded-[2rem] flex items-center justify-center gap-4 active:scale-95 transition-all shadow-2xl disabled:opacity-50"
              >
                {isLoading ? <Loader2 className="w-6 h-6 animate-spin" /> : <span className="uppercase tracking-widest text-xs">Enviar Enlace</span>}
              </button>

              <button onClick={() => { setIsResetMode(false); setSuccessMsg(''); setError(''); }} className="w-full text-white/20 text-[9px] font-black uppercase tracking-widest hover:text-white">Volver al Inicio</button>
           </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050402] flex flex-col items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute top-[-20%] left-[-10%] w-[100%] h-[100%] bg-amber-600/10 blur-[200px] rounded-full" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[100%] h-[100%] bg-orange-700/5 blur-[200px] rounded-full" />
      
      <div className="w-full max-w-md relative z-10 space-y-12">
        <div className="text-center space-y-4">
          <div className="w-24 h-24 bg-amber-600 rounded-[2.5rem] flex items-center justify-center mx-auto shadow-2xl animate-bounce-slow">
             <Zap className="w-12 h-12 text-white fill-current" />
          </div>
          <h1 className="text-6xl font-black text-white tracking-tighter uppercase font-heading">IGNITE</h1>
          <p className="text-[10px] font-black uppercase tracking-[0.8em] text-amber-500/40">Guerreros del Espíritu</p>
        </div>

        <div className="backdrop-blur-3xl bg-white/5 p-12 rounded-[4rem] border border-white/10 shadow-2xl space-y-10">
          <div className="space-y-2 text-center">
            <h2 className="text-3xl font-black text-white uppercase tracking-tight">
              {isRegister ? 'Crear Perfil' : 'Bienvenido'}
            </h2>
            <p className="text-[9px] font-black uppercase tracking-[0.4em] text-amber-500/60">
              {isRegister ? 'Empieza tu ascenso' : 'Vuelve al camino'}
            </p>
          </div>
          
          <div className="space-y-5">
            {isRegister && (
              <div className="space-y-2">
                <input 
                  type="text" 
                  value={name} 
                  onChange={e => setName(e.target.value)} 
                  placeholder="Apodo Chilero" 
                  className="w-full bg-black/40 border border-white/5 rounded-3xl px-8 py-5 text-white focus:border-amber-500 outline-none transition-all placeholder:text-white/20 font-bold" 
                />
              </div>
            )}
            <input 
              type="email" 
              value={email} 
              onChange={e => setEmail(e.target.value)} 
              placeholder="Email" 
              className="w-full bg-black/40 border border-white/5 rounded-3xl px-8 py-5 text-white focus:border-amber-500 outline-none transition-all placeholder:text-white/20 font-bold" 
            />
            <input 
              type="password" 
              value={pass} 
              onChange={e => setPass(e.target.value)} 
              placeholder="Contraseña" 
              className="w-full bg-black/40 border border-white/5 rounded-3xl px-8 py-5 text-white focus:border-amber-500 outline-none transition-all placeholder:text-white/20 font-bold" 
            />

            <div className="flex justify-between items-center px-4">
               <button 
                onClick={() => { feedback.playClick(); setRememberMe(!rememberMe); }}
                className="flex items-center gap-3"
               >
                 {rememberMe ? <CheckCircle2 className="w-4 h-4 text-amber-500" /> : <Circle className="w-4 h-4 text-white/10" />}
                 <span className="text-[9px] font-black uppercase tracking-widest text-white/30">Recordarme</span>
               </button>
               {!isRegister && (
                 <button onClick={() => setIsResetMode(true)} className="text-[9px] font-black uppercase text-amber-500/60 hover:text-amber-500">¿Olvidaste pass?</button>
               )}
            </div>

            {error && (
              <div className="flex items-center gap-2 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-500 text-[10px] font-black uppercase">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <button 
              onClick={handleAuthAction} 
              disabled={isLoading} 
              className="w-full bg-amber-600 text-white font-black py-7 rounded-[2rem] flex items-center justify-center gap-4 active:scale-95 transition-all shadow-[0_20px_40px_rgba(217,119,6,0.2)] disabled:opacity-50"
            >
              {isLoading ? <Loader2 className="w-6 h-6 animate-spin" /> : <span className="uppercase tracking-[0.3em] text-xs">Entrar al Altar</span>}
            </button>

            <button 
              onClick={handleGuestLogin} 
              className="w-full bg-white/5 text-white font-black py-6 rounded-[2rem] flex items-center justify-center gap-3 active:scale-95 transition-all border border-white/10 text-[10px] uppercase tracking-widest"
            >
              <Ghost className="w-4 h-4 text-amber-500" /> Explorar como Invitado
            </button>
          </div>

          <button 
            onClick={() => { feedback.playClick(); setIsRegister(!isRegister); setError(''); }} 
            className="w-full text-amber-700/60 text-[9px] font-black uppercase tracking-[0.5em] hover:text-amber-500 transition-colors"
          >
            {isRegister ? '¿Ya tienes cuenta? Login' : '¿Eres nuevo? Regístrate'}
          </button>
        </div>
      </div>
    </div>
  );
}
