import type { JournalEntry } from '../../types/story';
import { getSave, updateSave } from '../core/GameState';

let jCounter = 0;

export function addJournal(entry: Omit<JournalEntry, 'id' | 'at' | 'chapterId'>): void {
  const chapterId = getSave().story.chapterId;
  updateSave((s) => {
    s.journal.push({ ...entry, id: `j_${Date.now().toString(36)}_${jCounter++}`, at: Date.now(), chapterId });
    if (s.journal.length > 300) s.journal.splice(0, s.journal.length - 300);
  });
}
