export type Progress = Record<string, string[]>;

const STORAGE_KEY = 'genshin_exploration_progress_v1';

/** Returns null when the text is not a region -> string[] map (bad import or foreign storage value). */
export function parseProgress(raw: string | null): Progress | null {
  if (raw === null) return {};
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  for (const ids of Object.values(data)) {
    if (!Array.isArray(ids) || !ids.every((id) => typeof id === 'string')) return null;
  }
  return data as Progress;
}

export function percent(checked: string[], ids: string[]): number {
  if (ids.length === 0) return 0;
  const done = new Set(checked.filter((id) => ids.includes(id)));
  return Math.round((done.size / ids.length) * 100);
}

export function loadProgress(): Progress {
  try {
    return parseProgress(localStorage.getItem(STORAGE_KEY)) ?? {};
  } catch {
    return {};
  }
}

export function saveProgress(progress: Progress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

function idsOf(el: HTMLElement): string[] {
  return (el.dataset.ids ?? '').split(' ').filter(Boolean);
}

/** Fills every [data-progress-region][data-ids] element with the stored percentage. */
export function renderProgressBadges(): void {
  const progress = loadProgress();
  for (const el of document.querySelectorAll<HTMLElement>('[data-progress-region]')) {
    const value = percent(progress[el.dataset.progressRegion ?? ''] ?? [], idsOf(el));
    el.textContent = `${value}%`;
    el.closest('.region-progress')?.querySelector('progress')?.setAttribute('value', String(value));
  }
}

/** Wires the checkboxes [data-check-id] of one region page to localStorage. */
export function initRegionChecklist(region: string): void {
  const boxes = Array.from(document.querySelectorAll<HTMLInputElement>('input[data-check-id]'));
  const checked = new Set(loadProgress()[region] ?? []);
  for (const box of boxes) {
    box.checked = checked.has(box.dataset.checkId ?? '');
    box.addEventListener('change', () => {
      const progress = loadProgress();
      const ids = new Set(progress[region] ?? []);
      const id = box.dataset.checkId ?? '';
      if (box.checked) ids.add(id);
      else ids.delete(id);
      progress[region] = [...ids];
      saveProgress(progress);
      renderProgressBadges();
    });
  }
  renderProgressBadges();
}
