import type { CutProject } from './presets';

const STORAGE_KEY = 'kerfcraft_cutlist_projects_v1';

export function loadSavedProjects(): CutProject[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CutProject[]) : [];
  } catch {
    return [];
  }
}

export function saveProjectToLocal(project: CutProject): CutProject[] {
  const list = loadSavedProjects();
  const nextItem: CutProject = {
    ...project,
    updatedAt: new Date().toISOString(),
  };
  const idx = list.findIndex((p) => p.id === nextItem.id);
  const next = idx >= 0 ? list.map((p, i) => (i === idx ? nextItem : p)) : [nextItem, ...list];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors gracefully
  }
  return next;
}

export function deleteProjectFromLocal(id: string): CutProject[] {
  const next = loadSavedProjects().filter((p) => p.id !== id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}
