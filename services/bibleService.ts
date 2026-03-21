
import { BibleVerse } from "../types";
import { fetchFullChapter, searchLocalBible } from "./bibleRepository";
import { BIBLE_TOPICS, BIBLE_BOOKS } from "../constants";

const LOCAL_VERSES: BibleVerse[] = [
  { book: 'Josué', chapter: 1, verse: 9, text: 'Mira que te mando que te esfuerces y seas valiente; no temas ni desmayes, porque Jehová tu Dios estará contigo en dondequiera que vayas.' },
  { book: 'Salmos', chapter: 23, verse: 1, text: 'Jehová es mi pastor; nada me faltará.' },
  { book: 'Proverbios', chapter: 3, verse: 5, text: 'Fíate de Jehová de todo tu corazón, y no te apoyes en tu propia prudencia.' },
  { book: 'Filipenses', chapter: 4, verse: 13, text: 'Todo lo puedo en Cristo que me fortalece.' },
  { book: 'Jeremías', chapter: 29, verse: 11, text: 'Porque yo sé los pensamientos que tengo acerca de vosotros, dice Jehová, pensamientos de paz, y no de mal, para daros el fin que esperáis.' },
  { book: 'Salmos', chapter: 119, verse: 105, text: 'Lámpara es a mis pies tu palabra, y lumbrera a mi camino.' },
  { book: 'Mateo', chapter: 11, verse: 28, text: 'Venid a mí todos los que estáis trabajados y cargados, y yo os haré descansar.' },
  { book: 'Romanos', chapter: 8, verse: 28, text: 'Y sabemos que a los que aman a Dios, todas las cosas les ayudan a bien.' },
  { book: '1 Corintios', chapter: 16, verse: 14, text: 'Todas vuestras cosas sean hechas con amor.' },
  { book: 'Salmos', chapter: 46, verse: 1, text: 'Dios es nuestro amparo y fortaleza, nuestro pronto auxilio en las tribulaciones.' },
  { book: 'Proverbios', chapter: 4, verse: 23, text: 'Sobre toda cosa guardada, guarda tu corazón; porque de él mana la vida.' },
  { book: 'Juan', chapter: 3, verse: 16, text: 'Porque de tal manera amó Dios al mundo, que ha dado a su Hijo unigénito, para que todo aquel que en él cree, no se pierda, mas tenga vida eterna.' },
  { book: 'Isaías', chapter: 41, verse: 10, text: 'No temas, porque yo estoy contigo; no desmayes, porque yo soy tu Dios que te esfuerzo; siempre te ayudaré, siempre te sustentaré con la diestra de mi justicia.' },
  { book: 'Romanos', chapter: 12, verse: 2, text: 'No os conforméis a este siglo, sino transformaos por medio de la renovación de vuestro entendimiento.' }
];

const normalizeText = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

export const getRandomVerse = async (): Promise<BibleVerse> => {
  const dayOfYear = Math.floor((new Date().getTime() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000);
  const index = dayOfYear % LOCAL_VERSES.length;
  return LOCAL_VERSES[index];
};

const findDirectReference = (query: string) => {
  const normalized = normalizeText(query);
  const allBooks = [...BIBLE_BOOKS.antiguo, ...BIBLE_BOOKS.nuevo].flatMap(g => g.books);
  
  for (const book of allBooks) {
    const bookNorm = normalizeText(book);
    if (normalized.startsWith(bookNorm)) {
      const remaining = normalized.replace(bookNorm, "").trim();
      const match = remaining.match(/^(\d+)(?:[:\s](\d+))?$/);
      if (match) {
        return { 
          book, 
          chapter: parseInt(match[1]), 
          verse: match[2] ? parseInt(match[2]) : null 
        };
      }
      if (remaining === "") return { book, chapter: 1, verse: null };
    }
  }
  return null;
};

export const searchBible = async (params: any): Promise<BibleVerse[]> => {
  if (params.book && params.chapter && !params.query) {
    return await fetchFullChapter(params.book, params.chapter);
  }

  const queryText = typeof params === 'string' ? params : params.query;
  if (!queryText || queryText.length < 2) return [];
  const normalizedQuery = normalizeText(queryText);

  const directRef = findDirectReference(queryText);
  if (directRef) {
    const verses = await fetchFullChapter(directRef.book, directRef.chapter);
    if (directRef.verse) {
      const specific = verses.find(v => v.verse === directRef.verse);
      return specific ? [specific] : verses.slice(0, 10);
    }
    return verses.slice(0, 15);
  }

  const topicMatch = Object.keys(BIBLE_TOPICS).find(topic => normalizedQuery.includes(topic));
  if (topicMatch) return BIBLE_TOPICS[topicMatch];

  const localResults = LOCAL_VERSES.filter(v => 
    normalizeText(v.text).includes(normalizedQuery) || 
    normalizeText(v.book).includes(normalizedQuery)
  );

  const historyResults = searchLocalBible(queryText);

  const combined = [...localResults, ...historyResults];
  return combined.filter((v, index, self) =>
    index === self.findIndex((t) => (
      t.book === v.book && t.chapter === v.chapter && t.verse === v.verse
    ))
  ).slice(0, 30);
};
