
import { BibleVerse } from '../types';

/**
 * bibleRepository.ts - MOTOR DE BÚSQUEDA PERSONALIZADO RVR1960
 */

const GITHUB_BASE = "https://raw.githubusercontent.com/JosueDaniel30/Biblia_1960_JSON/master";

const getPathVariations = (book: string) => {
  const clean = book.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const variations: {folder: string, file: string}[] = [];

  const numMatch = clean.match(/^(\d+)\s+(.+)$/);
  
  if (numMatch) {
    const num = numMatch[1];
    const name = numMatch[2].toLowerCase().replace(/\s+/g, '_');
    const nameNoSpaces = numMatch[2].replace(/\s+/g, '');

    variations.push({
      folder: `${num}${nameNoSpaces}`,
      file: `${num}_${name}`
    });
  }

  const simple = clean.replace(/\s+/g, '_');
  variations.push({
    folder: simple,
    file: simple.toLowerCase()
  });

  return variations;
};

export const fetchFullChapter = async (book: string, chapter: number): Promise<BibleVerse[]> => {
  const variations = getPathVariations(book);
  const cacheKey = `bible_v5_${book.replace(/\s/g, '')}_${chapter}`;

  const cached = localStorage.getItem(cacheKey);
  if (cached) {
    try { return parseVerses(JSON.parse(cached), book, chapter); } catch (e) { localStorage.removeItem(cacheKey); }
  }

  for (const v of variations) {
    const paths = [
      `${GITHUB_BASE}/${v.folder}/${v.file}_${chapter}.json`,
      `${GITHUB_BASE}/biblia/${v.folder}/${v.file}_${chapter}.json`
    ];

    for (const path of paths) {
      try {
        const response = await fetch(path);
        if (response.ok) {
          const data = await response.json();
          const finalData = (data.chapters) 
            ? data.chapters.find((c: any) => (c.chapter || c.number) === chapter) || data
            : data;

          localStorage.setItem(cacheKey, JSON.stringify(finalData));
          return parseVerses(finalData, book, chapter);
        }
      } catch (e) {}
    }
  }

  return [];
};

function parseVerses(data: any, book: string, chapter: number): BibleVerse[] {
  if (!data) return [];
  const versesSource = data.verses || (Array.isArray(data) ? data : []);
  return versesSource.map((v: any) => ({
    book: data.book || book,
    chapter: data.chapter || chapter,
    verse: v.verse || v.number,
    text: v.text,
    title: v.title || undefined
  }));
}

export const searchLocalBible = (query: string): BibleVerse[] => {
  const results: BibleVerse[] = [];
  const terms = query.toLowerCase().split(' ').filter(t => t.length > 2);
  if (terms.length === 0) return [];

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key?.startsWith('bible_v5_')) {
      try {
        const data = JSON.parse(localStorage.getItem(key) || '{}');
        const bookName = data.book || 'Libro';
        const chapterNum = data.chapter || 0;
        
        (data.verses || []).forEach((v: any) => {
          const text = v.text.toLowerCase();
          // Debe coincidir con al menos un término importante
          const matches = terms.some(term => text.includes(term));
          if (matches) {
            results.push({
              book: bookName,
              chapter: chapterNum,
              verse: v.verse || v.number,
              text: v.text
            });
          }
        });
      } catch (e) {}
    }
  }
  return results.sort((a, b) => a.book.localeCompare(b.book)).slice(0, 30);
};
