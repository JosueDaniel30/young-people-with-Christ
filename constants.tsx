
import React from 'react';
import { Badge, Goal, Study, Playlist, User, BibleVerse } from './types';

export const INITIAL_USER: User = {
  id: '1',
  name: 'Hijo de Dios',
  email: 'joven@iglesia.com',
  photoUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=IgniteYouth',
  points: 0,
  streak: 1,
  totalLogins: 1,
  level: 0,
  lastLoginDate: new Date().toISOString(),
  badges: [],
  theme: 'light',
  favorites: [],
  notificationsEnabled: false,
  notificationPrefs: {
    dailyVerse: true,
    goals: true,
    community: true
  }
};

export const INITIAL_GOALS: Goal[] = [
  { id: '1', title: 'Lectura Diaria', type: 'Bronce', period: 'Diario', progress: 0, total: 1, completed: false },
  { id: '2', title: 'Oración Matutina', type: 'Bronce', period: 'Diario', progress: 0, total: 1, completed: false },
  { id: '3', title: 'Compartir Reflexión', type: 'Plata', period: 'Semanal', progress: 0, total: 3, completed: false }
];

export const BADGES: Badge[] = [
  { id: '1', name: 'Recién Llegado', icon: 'Shield', color: 'bg-amber-500', dateEarned: '', description: 'Bienvenido a la comunidad.' },
  { id: '2', name: 'Fiel Guerrero', icon: 'Flame', color: 'bg-orange-600', dateEarned: '', description: '7 días de racha activa.' },
  { id: '3', name: 'Sabio Maestro', icon: 'Crown', color: 'bg-yellow-500', dateEarned: '', description: 'Alcanzaste el nivel 10.' }
];

export const PLAYLISTS: Playlist[] = [
  {
    id: 'p1',
    userId: 'system',
    title: 'Alabanza Matutina',
    creator: 'Ignite Music',
    likes: 12,
    cover: 'https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=800&q=80',
    shared: true,
    spotifyLink: 'https://open.spotify.com/playlist/37i9dQZF1DX8733m9Qq0uA'
  }
];

// Metadatos de capítulos para evitar errores de navegación (Zacarías, etc)
export const BIBLE_CHAPTER_COUNTS: Record<string, number> = {
  'Génesis': 50, 'Éxodo': 40, 'Levítico': 27, 'Números': 36, 'Deuteronomio': 34,
  'Josué': 24, 'Jueces': 21, 'Rut': 4, '1 Samuel': 31, '2 Samuel': 24, '1 Reyes': 22, '2 Reyes': 25,
  '1 Crónicas': 29, '2 Crónicas': 36, 'Esdras': 10, 'Nehemías': 13, 'Ester': 10,
  'Job': 42, 'Salmos': 150, 'Proverbios': 31, 'Eclesiastés': 12, 'Cantares': 8,
  'Isaías': 66, 'Jeremías': 52, 'Lamentaciones': 5, 'Ezequiel': 48, 'Daniel': 12,
  'Oseas': 14, 'Joel': 3, 'Amós': 9, 'Abdías': 1, 'Jonás': 4, 'Miqueas': 7, 'Nahúm': 3,
  'Habacuc': 3, 'Sofonías': 3, 'Hageo': 2, 'Zacarías': 14, 'Malaquías': 4,
  'Mateo': 28, 'Marcos': 16, 'Lucas': 24, 'Juan': 21, 'Hechos': 28,
  'Romanos': 16, '1 Corintios': 16, '2 Corintios': 13, 'Gálatas': 6, 'Efesios': 6,
  'Filipenses': 4, 'Colosenses': 4, '1 Tesalonicenses': 5, '2 Tesalonicenses': 3,
  '1 Timoteo': 6, '2 Timoteo': 4, 'Tito': 3, 'Filemón': 1, 'Hebreos': 13,
  'Santiago': 5, '1 Pedro': 5, '2 Pedro': 3, '1 Juan': 5, '2 Juan': 1, '3 Juan': 1,
  'Judas': 1, 'Apocalipsis': 22
};

export const BIBLE_BOOKS: Record<string, { cat: string; books: string[] }[]> = {
  antiguo: [
    { cat: 'Pentateuco', books: ['Génesis', 'Éxodo', 'Levítico', 'Números', 'Deuteronomio'] },
    { cat: 'Históricos', books: ['Josué', 'Jueces', 'Rut', '1 Samuel', '2 Samuel', '1 Reyes', '2 Reyes', '1 Crónicas', '2 Crónicas', 'Esdras', 'Nehemías', 'Ester'] },
    { cat: 'Poéticos', books: ['Job', 'Salmos', 'Proverbios', 'Eclesiastés', 'Cantares'] },
    { cat: 'Profetas Mayores', books: ['Isaías', 'Jeremías', 'Lamentaciones', 'Ezequiel', 'Daniel'] },
    { cat: 'Profetas Menores', books: ['Oseas', 'Joel', 'Amós', 'Abdías', 'Jonás', 'Miqueas', 'Nahúm', 'Habacuc', 'Sofonías', 'Hageo', 'Zacarías', 'Malaquías'] }
  ],
  nuevo: [
    { cat: 'Evangelios', books: ['Mateo', 'Marcos', 'Lucas', 'Juan'] },
    { cat: 'Historia', books: ['Hechos'] },
    { cat: 'Epístolas Paulinas', books: ['Romanos', '1 Corintios', '2 Corintios', 'Gálatas', 'Efesios', 'Filipenses', 'Colosenses', '1 Tesalonicenses', '2 Tesalonicenses', '1 Timoteo', '2 Timoteo', 'Tito', 'Filemón'] },
    { cat: 'Epístolas Generales', books: ['Hebreos', 'Santiago', '1 Pedro', '2 Pedro', '1 Juan', '2 Juan', '3 Juan', 'Judas'] },
    { cat: 'Profecía', books: ['Apocalipsis'] }
  ]
};

export const BIBLE_TOPICS: Record<string, BibleVerse[]> = {
  paz: [
    { book: 'Juan', chapter: 14, verse: 27, text: 'La paz os dejo, mi paz os doy; yo no os la doy como el mundo la da.' }
  ],
  amor: [
    { book: '1 Corintios', chapter: 13, verse: 4, text: 'El amor es sufrido, es benigno; el amor no tiene envidia, el amor no es jactancioso, no se envanece.' }
  ],
  ansiedad: [
    { book: 'Filipenses', chapter: 4, verse: 6, text: 'Por nada estéis afanosos, sino sean conocidas vuestras peticiones delante de Dios en toda oración y ruego, con acción de gracias.' }
  ]
};
