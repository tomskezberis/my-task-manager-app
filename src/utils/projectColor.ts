const PROJECT_COLORS = [
  'bg-violet-100 text-violet-800',
  'bg-emerald-100 text-emerald-800',
  'bg-sky-100 text-sky-800',
  'bg-amber-100 text-amber-800',
  'bg-rose-100 text-rose-800',
  'bg-teal-100 text-teal-800',
]

/** Same project name always gets the same color. */
export function projectColor(project: string): string {
  let hash = 0
  for (const ch of project) hash = (hash * 31 + ch.charCodeAt(0)) | 0
  return PROJECT_COLORS[Math.abs(hash) % PROJECT_COLORS.length]
}
