import type { ChapterId } from '../../types/story';
import { getUI, updateUI, type StoryDialog } from '../core/GameState';
import { audio } from '../../services/audioService';

/** Queues story dialogs and chapter banners so they never overlap. */
const dialogQueue: StoryDialog[] = [];
const bannerQueue: { chapterId: ChapterId; kind: 'start' | 'complete'; then?: () => void }[] = [];
let bannerTimer: number | null = null;
let currentBannerThen: (() => void) | undefined;

export function showDialog(d: StoryDialog): void {
  dialogQueue.push(d);
  pump();
}

export function closeDialog(): void {
  updateUI({ dialog: null });
  window.setTimeout(pump, 180);
}

function blocked(): boolean {
  const ui = getUI();
  return !!(ui.dialog || ui.chapterBanner || ui.naming || ui.reveal || ui.mode === 'hatching' || ui.mode === 'cinematic');
}

export function pump(): void {
  if (blocked()) return;
  const b = bannerQueue.shift();
  if (b) {
    currentBannerThen = b.then;
    updateUI({ chapterBanner: { chapterId: b.chapterId, kind: b.kind } });
    audio.chapter();
    bannerTimer = window.setTimeout(dismissBanner, b.kind === 'start' ? 4200 : 3400);
    return;
  }
  const d = dialogQueue.shift();
  if (d) updateUI({ dialog: d });
}

export function dismissBanner(): void {
  if (bannerTimer) window.clearTimeout(bannerTimer);
  bannerTimer = null;
  updateUI({ chapterBanner: null });
  const then = currentBannerThen;
  currentBannerThen = undefined;
  then?.();
  window.setTimeout(pump, 250);
}

export function showBanner(chapterId: ChapterId, kind: 'start' | 'complete', then?: () => void): void {
  bannerQueue.push({ chapterId, kind, then });
  pump();
}

export function clearPresenter(): void {
  dialogQueue.length = 0;
  bannerQueue.length = 0;
  if (bannerTimer) window.clearTimeout(bannerTimer);
  bannerTimer = null;
}
