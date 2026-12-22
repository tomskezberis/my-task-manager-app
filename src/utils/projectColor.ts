// Each entry pairs a soft pill style with a solid dot of the same hue.
// Red and grey are left out on purpose: red means overdue/delete and grey is the Private pill.
// Class names are written out in full so Tailwind generates them.
const PROJECT_COLORS = [
  { pill: 'bg-orange-100 text-orange-800', dot: 'bg-orange-500' },
  { pill: 'bg-amber-100 text-amber-800', dot: 'bg-amber-500' },
  { pill: 'bg-yellow-100 text-yellow-800', dot: 'bg-yellow-500' },
  { pill: 'bg-lime-100 text-lime-800', dot: 'bg-lime-500' },
  { pill: 'bg-green-100 text-green-800', dot: 'bg-green-500' },
  { pill: 'bg-emerald-100 text-emerald-800', dot: 'bg-emerald-500' },
  { pill: 'bg-teal-100 text-teal-800', dot: 'bg-teal-500' },
  { pill: 'bg-cyan-100 text-cyan-800', dot: 'bg-cyan-500' },
  { pill: 'bg-sky-100 text-sky-800', dot: 'bg-sky-500' },
  { pill: 'bg-blue-100 text-blue-800', dot: 'bg-blue-500' },
  { pill: 'bg-indigo-100 text-indigo-800', dot: 'bg-indigo-500' },
  { pill: 'bg-violet-100 text-violet-800', dot: 'bg-violet-500' },
  { pill: 'bg-purple-100 text-purple-800', dot: 'bg-purple-500' },
  { pill: 'bg-fuchsia-100 text-fuchsia-800', dot: 'bg-fuchsia-500' },
  { pill: 'bg-pink-100 text-pink-800', dot: 'bg-pink-500' },
  { pill: 'bg-rose-100 text-rose-800', dot: 'bg-rose-500' },
]

function colorIndex(project: string): number {
  let hash = 0
  for (const ch of project) hash = (hash * 31 + ch.charCodeAt(0)) | 0
  return Math.abs(hash) % PROJECT_COLORS.length
}

/** Pill classes for a project. The same name always gets the same color. */
export function projectColor(project: string): string {
  return PROJECT_COLORS[colorIndex(project)].pill
}

/** Solid dot class in the same hue as `projectColor(project)`. */
export function projectDotColor(project: string): string {
  return PROJECT_COLORS[colorIndex(project)].dot
}
