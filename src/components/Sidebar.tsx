import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { BookOpen, FolderPlus, House, PanelLeftClose, Pencil, Settings, Trash } from 'lucide-react'
import { activeProjectOf, allProjectNames, useTaskStore } from '../store/useTaskStore'
import type { ActiveView } from '../types/task'
import { projectDotColor } from '../utils/projectColor'
import { useT } from '../i18n/useT'
import LanguageSwitch from './LanguageSwitch'
import { InlineInput } from './SectionControls'

const isNarrow = () => !window.matchMedia('(min-width: 768px)').matches

/**
 * Left navigation: My Tasks plus one entry per project. On wide screens it sits beside the
 * content and can be collapsed; on narrow screens it opens as an overlay.
 */
export default function Sidebar({
  onOpenPreferences,
  onOpenGuide,
}: {
  onOpenPreferences: () => void
  onOpenGuide: () => void
}) {
  const t = useT()
  const open = useTaskStore((s) => s.sidebarOpen)
  const setSidebarOpen = useTaskStore((s) => s.setSidebarOpen)

  // Close the overlay with Escape on narrow screens.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && isNarrow()) setSidebarOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, setSidebarOpen])

  if (!open) return null

  return (
    <>
      {/* Backdrop only on narrow screens, where the sidebar overlays the content. */}
      <div
        className="fixed inset-0 z-30 bg-neutral-900/20 dark:bg-black/50 md:hidden"
        onClick={() => setSidebarOpen(false)}
        aria-hidden
      />
      <nav
        aria-label={t('sidebar.label')}
        className="fixed inset-y-0 left-0 z-30 flex w-64 shrink-0 flex-col border-r border-neutral-200 bg-surface md:sticky md:top-0 md:z-auto md:h-screen md:w-60"
      >
        <SidebarContent onCollapse={() => setSidebarOpen(false)} />
        <div className="border-t border-neutral-200 px-2 pt-2">
          <button
            type="button"
            onClick={() => {
              if (isNarrow()) setSidebarOpen(false)
              onOpenGuide()
            }}
            className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-neutral-700 hover:bg-neutral-100"
          >
            <BookOpen className="size-4 shrink-0" aria-hidden />
            <span className="truncate">{t('guide.title')}</span>
          </button>
        </div>
        <div className="flex items-center gap-2 px-2 pb-2">
          <button
            type="button"
            onClick={() => {
              if (isNarrow()) setSidebarOpen(false)
              onOpenPreferences()
            }}
            className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-neutral-700 hover:bg-neutral-100"
          >
            <Settings className="size-4 shrink-0" aria-hidden />
            <span className="truncate">{t('sidebar.preferences')}</span>
          </button>
          <LanguageSwitch />
        </div>
      </nav>
    </>
  )
}

function SidebarContent({ onCollapse }: { onCollapse: () => void }) {
  const t = useT()
  const tasks = useTaskStore((s) => s.tasks)
  const projectRows = useTaskStore((s) => s.projectRows)
  const activeView = useTaskStore((s) => s.activeView)
  const setActiveView = useTaskStore((s) => s.setActiveView)
  const setSidebarOpen = useTaskStore((s) => s.setSidebarOpen)
  const createProject = useTaskStore((s) => s.createProject)

  const projects = useMemo(() => allProjectNames(tasks, projectRows), [tasks, projectRows])
  const openCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const t of tasks) {
      if (t.is_completed) continue
      for (const p of t.projects) counts.set(p, (counts.get(p) ?? 0) + 1)
    }
    return counts
  }, [tasks])
  const openTotal = useMemo(() => tasks.filter((t) => !t.is_completed).length, [tasks])

  // If the open project disappears (deleted elsewhere, or a save failed), go back to My Tasks.
  const activeProject = activeProjectOf(activeView)
  useEffect(() => {
    if (activeProject && !projects.includes(activeProject)) setActiveView('my_tasks')
  }, [activeProject, projects, setActiveView])

  const [adding, setAdding] = useState(false)

  const go = (view: ActiveView) => {
    setActiveView(view)
    if (isNarrow()) setSidebarOpen(false)
  }

  return (
    <>
      <div className="flex items-center gap-2 px-3 py-3">
        <span className="flex size-7 items-center justify-center rounded-md bg-neutral-900 text-xs font-bold text-white dark:text-neutral-50">
          MT
        </span>
        <span className="text-sm font-semibold text-neutral-900">{t('sidebar.workspace')}</span>
        <button
          type="button"
          onClick={onCollapse}
          aria-label={t('sidebar.collapse')}
          title={t('sidebar.collapse')}
          className="ml-auto rounded p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800"
        >
          <PanelLeftClose className="size-4" aria-hidden />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2 pb-4">
        <NavItem
          active={activeView === 'my_tasks'}
          onClick={() => go('my_tasks')}
          icon={<House className="size-4" aria-hidden />}
          label={t('header.myTasks')}
          count={openTotal}
        />

        <div className="mt-5 flex items-center px-2 pb-1">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-neutral-400">{t('sidebar.projects')}</h2>
          <button
            type="button"
            onClick={() => setAdding(true)}
            aria-label={t('sidebar.newProject')}
            title={t('sidebar.newProject')}
            className="ml-auto rounded p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-800"
          >
            <FolderPlus className="size-4" aria-hidden />
          </button>
        </div>

        <ul className="space-y-0.5">
          {projects.map((name) => (
            <ProjectItem
              key={name}
              name={name}
              count={openCounts.get(name) ?? 0}
              active={activeProject === name}
              onOpen={() => go({ project: name })}
            />
          ))}
        </ul>

        {adding ? (
          <div className="mt-1 flex px-1">
            <InlineInput
              initial=""
              placeholder={t('sidebar.projectPlaceholder')}
              ariaLabel={t('sidebar.projectName')}
              className="text-sm"
              onSubmit={(name) => {
                if (createProject(name) && isNarrow()) setSidebarOpen(false)
                setAdding(false)
              }}
              onCancel={() => setAdding(false)}
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="mt-1 flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800"
          >
            <span className="flex size-4 items-center justify-center text-base leading-none">+</span>
            {t('sidebar.newProject')}
          </button>
        )}

        {projects.length === 0 && !adding && (
          <p className="px-2 pt-1 text-xs text-neutral-400">
            {t('sidebar.empty')}
          </p>
        )}
      </div>
    </>
  )
}

function NavItem({
  active,
  onClick,
  icon,
  label,
  count,
}: {
  active: boolean
  onClick: () => void
  icon: ReactNode
  label: string
  count: number
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm ${
        active ? 'bg-neutral-100 font-medium text-neutral-900' : 'text-neutral-700 hover:bg-neutral-50'
      }`}
    >
      {icon}
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {count > 0 && <span className="text-xs tabular-nums text-neutral-400">{count}</span>}
    </button>
  )
}

function ProjectItem({
  name,
  count,
  active,
  onOpen,
}: {
  name: string
  count: number
  active: boolean
  onOpen: () => void
}) {
  const t = useT()
  const tasks = useTaskStore((s) => s.tasks)
  const deleteProject = useTaskStore((s) => s.deleteProject)
  const renameProject = useTaskStore((s) => s.renameProject)
  const [confirming, setConfirming] = useState(false)
  const [renaming, setRenaming] = useState(false)
  /** A new name that was refused because another project has it. */
  const [takenName, setTakenName] = useState<string | null>(null)
  const startRenaming = () => {
    setTakenName(null)
    setConfirming(false)
    setRenaming(true)
  }
  const tagged = useMemo(() => tasks.filter((t) => t.projects.includes(name)).length, [tasks, name])

  if (renaming) {
    return (
      <li className="flex items-center gap-1.5 py-0.5 pl-3 pr-1">
        <span className={`size-2.5 shrink-0 rounded-full ${projectDotColor(name)}`} aria-hidden />
        <InlineInput
          initial={name}
          ariaLabel={t('sidebar.renameProjectNamed', { name })}
          className="text-sm"
          onSubmit={(newName) => {
            if (!renameProject(name, newName)) setTakenName(newName)
            setRenaming(false)
          }}
          onCancel={() => setRenaming(false)}
        />
      </li>
    )
  }

  return (
    <li>
      <div
        className={`group flex items-center rounded-md ${
          active ? 'bg-neutral-100' : 'hover:bg-neutral-50'
        }`}
      >
        <button
          type="button"
          onClick={onOpen}
          onDoubleClick={startRenaming}
          aria-current={active ? 'page' : undefined}
          className={`flex min-w-0 flex-1 items-center gap-2.5 px-2 py-1.5 text-left text-sm ${
            active ? 'font-medium text-neutral-900' : 'text-neutral-700'
          }`}
        >
          <span className={`ml-1 size-2.5 shrink-0 rounded-full ${projectDotColor(name)}`} aria-hidden />
          <span className="min-w-0 flex-1 truncate">{name}</span>
          {count > 0 && <span className="text-xs tabular-nums text-neutral-400 group-hover:hidden">{count}</span>}
        </button>
        {/* Touch screens have no hover, so the pencil is always there. */}
        <button
          type="button"
          onClick={startRenaming}
          aria-label={t('sidebar.renameProjectNamed', { name })}
          title={t('common.rename')}
          className="hidden rounded p-1 text-neutral-400 hover:bg-neutral-200/60 hover:text-neutral-800 group-hover:block focus:block pointer-coarse:block"
        >
          <Pencil className="size-3.5" aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => setConfirming(true)}
          aria-label={t('sidebar.deleteProjectNamed', { name })}
          title={t('sidebar.deleteProject')}
          className="mr-1 hidden rounded p-1 text-neutral-400 hover:bg-red-50 hover:text-red-600 group-hover:block focus:block"
        >
          <Trash className="size-3.5" aria-hidden />
        </button>
      </div>

      {takenName && (
        <p role="alert" className="mx-1 mt-1 mb-2 rounded-md bg-amber-50 px-2.5 py-2 text-xs text-amber-900">
          {t('sidebar.nameTaken', { name: takenName })}
        </p>
      )}

      {confirming && (
        <div className="mx-1 mt-1 mb-2 rounded-md bg-red-50 px-2.5 py-2 text-xs text-red-900">
          <p>
            <span className="font-medium">{t('sidebar.confirmDelete', { name })}</span>{' '}
            {tagged === 0 ? t('sidebar.noTasksUse') : t('sidebar.untagCount', { count: tagged })}
          </p>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => deleteProject(name)}
              className="rounded bg-red-600 px-2 py-0.5 font-medium text-white hover:bg-red-700"
            >
              {t('common.delete')}
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="rounded px-2 py-0.5 hover:bg-red-100"
            >
              {t('common.cancel')}
            </button>
          </div>
        </div>
      )}
    </li>
  )
}
