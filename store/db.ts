
import { User, Goal, Badge, Playlist, Notification, BibleVerse, Reflection, PrayerRequest, Lesson } from '../types';
import { INITIAL_USER, INITIAL_GOALS, PLAYLISTS, BADGES } from '../constants';
import { feedback } from '../services/audioFeedback';
import { db, auth } from '../services/firebaseConfig';
import { 
  doc, setDoc, updateDoc, collection, addDoc, query, orderBy, limit, 
  onSnapshot, increment, arrayUnion, Timestamp, where, getDocs, writeBatch, deleteDoc 
} from "firebase/firestore";

const DB_KEY = 'ignite_youth_db';
const UPDATE_EVENT = 'ignite_db_update';

const sanitize = (obj: any): any => {
  if (Array.isArray(obj)) {
    return obj.map(sanitize);
  } else if (obj !== null && typeof obj === 'object') {
    // Skip Firebase internal objects (FieldValue, Timestamp, etc.)
    // These objects are not "plain" objects and shouldn't be recursively sanitized.
    if (obj.constructor !== Object) {
      return obj;
    }
    const newObj: any = {};
    Object.keys(obj).forEach(key => {
      const val = sanitize(obj[key]);
      if (val !== undefined && val !== null) {
        newObj[key] = val;
      }
    });
    return newObj;
  }
  return obj;
};

export const toJS = (obj: any): any => {
  if (Array.isArray(obj)) {
    return obj.map(toJS);
  } else if (obj !== null && typeof obj === 'object') {
    // Handle Firestore Timestamp
    if (typeof obj.toDate === 'function') {
      return obj.toDate().toISOString();
    }
    // Handle mangled objects from previous sanitize bug
    if (obj._methodName || obj.bc) {
      return 0; // Default for points/streak if mangled
    }
    const newObj: any = {};
    Object.keys(obj).forEach(key => {
      newObj[key] = toJS(obj[key]);
    });
    return newObj;
  }
  return obj;
};

export const loadDB = () => {
  try {
    const data = localStorage.getItem(DB_KEY);
    if (!data) return { 
      user: { ...INITIAL_USER }, goals: [...INITIAL_GOALS], playlists: [...PLAYLISTS], 
      notifications: [], reflections: [], prayerRequests: [], lessons: [], bibleCache: [] 
    };
    const parsed = toJS(JSON.parse(data));
    // Asegurar que campos críticos existan
    if (!parsed.user) parsed.user = { ...INITIAL_USER };
    if (!parsed.goals) parsed.goals = [...INITIAL_GOALS];
    return parsed;
  } catch (e) {
    return { 
      user: { ...INITIAL_USER }, goals: [...INITIAL_GOALS], playlists: [...PLAYLISTS], 
      notifications: [], reflections: [], prayerRequests: [], lessons: [], bibleCache: [] 
    };
  }
};

export const saveDB = (state: any) => {
  localStorage.setItem(DB_KEY, JSON.stringify(state));
  window.dispatchEvent(new CustomEvent(UPDATE_EVENT));
};

export const addFEPoints = async (amount: number, reason: string = 'Actividad') => {
  const state = loadDB();
  const currentPoints = state.user.points || 0;
  state.user.points = currentPoints + amount;
  
  const newLevel = Math.floor(Math.sqrt(state.user.points / 100));
  if (newLevel > (state.user.level || 0)) {
    state.user.level = newLevel;
    addNotification('¡Nivel Alcanzado!', `Has subido al nivel ${newLevel}`, 'award');
    feedback.playSuccess();
  }
  
  saveDB(state);

  if (auth.currentUser) {
    const userRef = doc(db, "users", auth.currentUser.uid);
    await updateDoc(userRef, sanitize({
      points: increment(amount),
      level: newLevel
    })).catch(err => console.error("Firebase points error:", err));
  }
};

export const handleDailyCheckIn = async () => {
  const state = loadDB();
  const now = new Date();
  const todayStr = now.toLocaleDateString('en-CA');
  
  const lastLoginStr = state.user.lastLoginDate 
    ? new Date(state.user.lastLoginDate).toLocaleDateString('en-CA') 
    : null;

  if (lastLoginStr === todayStr) return;

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const yesterdayStr = yesterday.toLocaleDateString('en-CA');

  let newStreak = 1;
  if (lastLoginStr === yesterdayStr) {
    newStreak = (state.user.streak || 0) + 1;
  }

  state.user.streak = newStreak;
  state.user.lastLoginDate = now.toISOString();
  state.user.totalLogins = (state.user.totalLogins || 0) + 1;
  
  saveDB(state);
  await addFEPoints(15, 'Fidelidad diaria');

  if (auth.currentUser) {
    const userRef = doc(db, "users", auth.currentUser.uid);
    await updateDoc(userRef, sanitize({
      streak: newStreak,
      lastLoginDate: state.user.lastLoginDate,
      totalLogins: state.user.totalLogins
    })).catch(console.error);
  }
};

export const subscribeToLessons = (callback: (lessons: Lesson[]) => void) => {
  const q = query(collection(db, "lessons"), orderBy("timestamp", "desc"), limit(50));
  return onSnapshot(q, (snapshot) => {
    const lessons = snapshot.docs.map(doc => toJS({ id: doc.id, ...doc.data() }) as Lesson);
    callback(lessons);
  }, (err) => console.error("Snapshot lessons error:", err));
};

export const subscribeToPlaylists = (callback: (playlists: Playlist[]) => void) => {
  const q = query(collection(db, "playlists"), orderBy("timestamp", "desc"));
  return onSnapshot(q, (snapshot) => {
    const pls = snapshot.docs.map(doc => toJS({ id: doc.id, ...doc.data() }) as Playlist);
    callback(pls);
  });
};

export const subscribeToReflections = (callback: (refs: Reflection[]) => void) => {
  const q = query(collection(db, "reflections"), orderBy("timestamp", "desc"), limit(50));
  return onSnapshot(q, (snapshot) => {
    const refs = snapshot.docs.map(doc => toJS({ id: doc.id, ...doc.data() }) as Reflection);
    callback(refs);
  });
};

export const subscribeToPrayers = (callback: (prayers: PrayerRequest[]) => void) => {
  const q = query(collection(db, "prayerRequests"), orderBy("createdAt", "desc"), limit(50));
  return onSnapshot(q, (snapshot) => {
    const prayers = snapshot.docs.map(doc => toJS({ id: doc.id, ...doc.data() }) as PrayerRequest);
    callback(prayers);
  });
};

export const addReflection = async (ref: Partial<Reflection>) => {
  const state = loadDB();
  const user = auth.currentUser;
  if (!user) return;
  
  const userName = user.displayName || state.user.name || 'Joven';
  const newRef = sanitize({
    userId: user.uid,
    userName: userName,
    userPhoto: state.user.photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`,
    text: ref.text,
    verseReference: ref.verseReference || '',
    timestamp: new Date().toISOString(),
    likes: 0
  });
  
  await addDoc(collection(db, "reflections"), newRef);
  await addFEPoints(50, 'Nueva reflexión');
};

export const likeReflection = async (id: string) => {
  const ref = doc(db, "reflections", id);
  await updateDoc(ref, { likes: increment(1) });
};

export const addPrayerRequest = async (req: { text: string, category: string }) => {
  const state = loadDB();
  const user = auth.currentUser;
  if (!user) return;

  const userName = user.displayName || state.user.name || 'Joven';
  const newReq = sanitize({
    userId: user.uid,
    userName: userName,
    userPhoto: state.user.photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`,
    request: req.text,
    category: req.category,
    createdAt: new Date().toISOString(),
    prayersCount: 0,
    prayers: [],
    status: 'active'
  });
  
  await addDoc(collection(db, "prayerRequests"), newReq);
};

export const joinPrayer = async (id: string) => {
  const user = auth.currentUser;
  if (!user) return;
  const reqRef = doc(db, "prayerRequests", id);
  await updateDoc(reqRef, {
    prayersCount: increment(1),
    prayers: arrayUnion(user.uid)
  });
};

export const updatePrayerStatus = async (id: string, status: string) => {
  const reqRef = doc(db, "prayerRequests", id);
  if (status === 'answered') {
    await deleteDoc(reqRef);
    await addFEPoints(200, 'Testimonio');
  } else {
    await updateDoc(reqRef, { status });
  }
};

export const addLesson = async (lesson: Partial<Lesson>) => {
  const state = loadDB();
  const user = auth.currentUser;
  if (!user) return;

  const userName = user.displayName || state.user.name || 'Líder';
  const newLesson = sanitize({
    userId: user.uid,
    userName: userName,
    userPhoto: state.user.photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`,
    title: lesson.title,
    content: lesson.content,
    category: lesson.category,
    attachment: lesson.attachment || null,
    timestamp: new Date().toISOString(),
    likes: 0
  });
  
  await addDoc(collection(db, "lessons"), newLesson);
  await addFEPoints(150, 'Enseñanza');
};

export const deleteLesson = async (id: string) => {
  await deleteDoc(doc(db, "lessons", id));
};

export const addPlaylistToCloud = async (playlist: Partial<Playlist>) => {
  const user = auth.currentUser;
  const state = loadDB();
  if (!user) return;
  
  const userName = user.displayName || state.user.name || 'Joven';
  const newPlaylist = sanitize({
    ...playlist,
    userId: user.uid,
    creator: userName,
    likes: 0,
    timestamp: new Date().toISOString()
  });
  await addDoc(collection(db, "playlists"), newPlaylist);
};

export const deletePlaylistFromCloud = async (id: string) => {
  await deleteDoc(doc(db, "playlists", id));
};

export const toggleFavorite = (verse: BibleVerse) => {
  const state = loadDB();
  const favorites = state.user.favorites || [];
  const idx = favorites.findIndex((f: any) => f.book === verse.book && f.verse === verse.verse && f.chapter === verse.chapter);
  if (idx >= 0) favorites.splice(idx, 1);
  else favorites.push(verse);
  state.user.favorites = favorites;
  saveDB(state);
  if (auth.currentUser) {
    updateDoc(doc(db, "users", auth.currentUser.uid), sanitize({ favorites: state.user.favorites }));
  }
};

export const addGoal = async (goal: Partial<Goal>) => {
  const state = loadDB();
  const newGoal: Goal = {
    id: Date.now().toString(),
    title: goal.title || '',
    description: goal.description || '',
    type: (goal.type as any) || 'Bronce',
    period: (goal.period as any) || 'Diario',
    progress: 0,
    total: goal.total || 1,
    completed: false
  };
  state.goals.push(newGoal);
  saveDB(state);
  if (auth.currentUser) {
    updateDoc(doc(db, "users", auth.currentUser.uid), sanitize({ goals: state.goals }));
  }
};

export const updateGoalProgress = async (id: string, amount: number) => {
  const state = loadDB();
  const goal = state.goals.find((g: any) => g.id === id);
  if (goal && !goal.completed) {
    goal.progress += amount;
    if (goal.progress >= goal.total) {
      goal.completed = true;
      addFEPoints(100, 'Meta');
    }
    saveDB(state);
    if (auth.currentUser) {
      updateDoc(doc(db, "users", auth.currentUser.uid), sanitize({ goals: state.goals }));
    }
  }
};

export const addNotification = (title: string, message: string, type: 'info' | 'award' | 'event' = 'info') => {
  const state = loadDB();
  const notifs = state.notifications || [];
  notifs.unshift({
    id: Date.now().toString(),
    title,
    message,
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    read: false,
    type
  });
  state.notifications = notifs.slice(0, 50); // Mantener historial manejable
  saveDB(state);
};

export const markNotificationsRead = () => {
  const state = loadDB();
  state.notifications.forEach((n: any) => n.read = true);
  saveDB(state);
};

export const subscribeToNotifications = (callback: (notifs: Notification[]) => void) => {
  const handler = () => callback(loadDB().notifications || []);
  window.addEventListener(UPDATE_EVENT, handler);
  handler();
  return () => window.removeEventListener(UPDATE_EVENT, handler);
};

export const subscribeToGlobalActivity = (callback: (activity: any) => void, since: string) => {
  const q = query(collection(db, "activities"), where("timestamp", ">", since), orderBy("timestamp", "desc"), limit(10));
  return onSnapshot(q, (snapshot) => {
    snapshot.docChanges().forEach((change) => {
      if (change.type === "added") callback(toJS(change.doc.data()));
    });
  }, (err) => console.warn("Activity stream restricted."));
};

export const updateUser = async (updater: (u: User) => User) => {
  const state = loadDB();
  state.user = updater(state.user);
  saveDB(state);
  if (auth.currentUser) {
    setDoc(doc(db, "users", auth.currentUser.uid), sanitize(state.user), { merge: true });
  }
};
