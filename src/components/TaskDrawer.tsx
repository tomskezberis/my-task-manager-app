import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Calendar, Check, Columns3, Lock, Plus, Repeat, Tag, Trash, UserRound, Users, X } from 'lucide-react'
import { sectionLabel } from '../i18n/translations'
import { useT } from '../i18n/useT'
import { allProjectNames, sortSections, useTaskStore } from '../store/useTaskStore'
import type { Task } from '../types/task'
import { projectColor } from '../utils/projectColor'
import RepeatField from './RepeatField'

const SLIDE_MS = 200

/** Blur the focused field so its onBlur saves a pending edit before the drawer closes. */
function flushFocusedField() {
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
}

export default function TaskDrawer() {
  const openTaskId = useTaskStore((s) => s.openTaskId)
  const tasks = useTaskStore((s) => s.tasks)
  const closeTask = useTaskStore((s) => s.closeTask)

  // Keep the drawer mounted while it slides out; `entered` drives the CSS transition.
  const [shownId, setShownId] = useState<string | null>(openTaskId)
  const [entered, setEntered] = useState(false)

  useEffect(() => {
    if (openTaskId) {
      setShownId(openTaskId)
      // Two frames: mount off-screen first, then slide in.
      let inner = 0
      const outer = requestAnimationFrame(() => {
        inner = requestAnimationFrame(() => setEntered(true))
      })
      return () => {
        cancelAnimationFrame(outer)
        cancelAnimationFrame(inner)
      }
    }
    setEntered(false)
    const timer = setTimeout(() => setShownId(null), SLIDE_MS)
    return () => clearTimeout(timer)
  }, [openTaskId])

  const close = () => {
    flushFocusedField()
    closeTask()
  }

  useEffect(() => {
    if (!openTaskId) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) {
        flushFocusedField()
        closeTask()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [openTaskId, closeTask])

  const task = tasks.find((t) => t.id === shownId)
  if (!shownId || !task) return null

  return (
    <div className="fixed inset-0 z-40" aria-hidden={!entered}>
      <div
        onClick={close}
        className={`absolute inset-0 bg-neutral-900/20 dark:bg-black/50 transition-opacity duration-200 ${
          entered ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-drawer-title"
        className={`absolute inset-y-0 right-0 flex w-full max-w-lg flex-col border-l border-neutral-200 bg-surface shadow-xl transition-transform duration-200 ease-out ${
          entered ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Key by task id so drafts reset when another task is opened. */}
        <DrawerBody key={task.id} task={task} onClose={close} />
      </aside>
    </div>
  )
}

// ---------------------------------------------------------------------------

function DrawerBody({ task, onClose }: { task: Task; onClose: () => void }) {
  const t = useT()
  const sections = useTaskStore((s) => s.sections)
  const allTasks = useTaskStore((s) => s.tasks)
  const updateTask = useTaskStore((s) => s.updateTask)
  const moveTask = useTaskStore((s) => s.moveTask)
  const deleteTask = useTaskStore((s) => s.deleteTask)
  const toggleTaskComplete = useTaskStore((s) => s.toggleTaskComplete)

  const sortedSections = useMemo(() => sortSections(sections), [sections])
  const projectRows = useTaskStore((s) => s.projectRows)
  const knownProjects = useMemo(() => allProjectNames(allTasks, projectRows), [allTasks, projectRows])

  const [title, setTitle] = useState(task.title)
  const [description, setDescription] = useState(task.description)
  const [assignee, setAssignee] = useState(task.assignee ?? '')
  const [dueDraft, setDueDraft] = useState(task.due_date ?? '')
  const [projectDraft, setProjectDraft] = useState('')
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  // Pick up changes made elsewhere (rules, a reload after a failed save).
  useEffect(() => setTitle(task.title), [task.title])
  useEffect(() => setDescription(task.description), [task.description])
  useEffect(() => setAssignee(task.assignee ?? ''), [task.assignee])
  useEffect(() => setDueDraft(task.due_date ?? ''), [task.due_date])

  const closeButton = useRef<HTMLButtonElement>(null)
  useEffect(() => closeButton.current?.focus(), [])

  const commitTitle = () => {
    const clean = title.trim()
    if (!clean) return setTitle(task.title) // A task always needs a title.
    if (clean !== task.title) updateTask(task.id, { title: clean })
  }
  const commitDescription = () => {
    if (description !== task.description) updateTask(task.id, { description })
  }
  const commitAssignee = () => {
    const clean = assignee.trim() || null
    if (clean !== task.assignee) updateTask(task.id, { assignee: clean })
  }

  const addProject = (raw: string) => {
    const name = raw.trim().replace(/\s+/g, ' ')
    setProjectDraft('')
    if (!name) return
    // Reuse the existing spelling when the name differs only by case.
    const existing = knownProjects.find((p) => p.toLowerCase() === name.toLowerCase()) ?? name
    if (task.projects.some((p) => p.toLowerCase() === existing.toLowerCase())) return
    updateTask(task.id, { projects: [...task.projects, existing] })
  }
  const removeProject = (name: string) =>
    updateTask(task.id, { projects: task.projects.filter((p) => p !== name) })

  const isPrivate = task.projects.length === 0

  return (
    <>
      <div className="flex items-center gap-2 border-b border-neutral-200 px-4 py-3">
        <button
          type="button"
          onClick={() => toggleTaskComplete(task.id)}
          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-sm transition-colors ${
            task.is_completed
              ? 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700'
              : 'border-neutral-200 text-neutral-700 hover:border-emerald-600 hover:text-emerald-700'
          }`}
        >
          <Check className="size-4" aria-hidden />
          {t(task.is_completed ? 'drawer.completed' : 'task.markComplete')}
        </button>

        <div className="ml-auto flex items-center gap-1">
          {confirmingDelete ? (
            <>
              <span className="mr-1 text-xs text-neutral-600">{t('drawer.confirmDelete')}</span>
              <button
                type="button"
                onClick={() => deleteTask(task.id)}
                className="rounded bg-red-600 px-2 py-1 text-xs font-medium text-white hover:bg-red-700"
              >
                {t('common.delete')}
              </button>
              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                className="rounded px-2 py-1 text-xs text-neutral-600 hover:bg-neutral-100"
              >
                {t('common.cancel')}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              aria-label={t('drawer.deleteTask')}
              title={t('drawer.deleteTask')}
              className="rounded p-1.5 text-neutral-500 hover:bg-red-50 hover:text-red-600"
            >
              <Trash className="size-4" aria-hidden />
            </button>
          )}
          <button
            ref={closeButton}
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            title={t('common.closeEsc')}
            className="rounded p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div
          className={`flex items-start gap-2 border-b px-5 py-3 text-sm ${
            isPrivate
              ? 'border-neutral-200 bg-neutral-50 text-neutral-700'
              : 'border-blue-100 bg-blue-50 text-blue-900'
          }`}
        >
          {isPrivate ? (
            <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
          ) : (
            <Users className="mt-0.5 size-4 shrink-0" aria-hidden />
          )}
          <p>
            {isPrivate ? (
              <>
                <span className="font-medium">{t('drawer.privateTitle')}</span> {t('drawer.privateBody')}
              </>
            ) : (
              <>
                <span className="font-medium">
                  {t('drawer.sharedTitle', { projects: task.projects.join(', ') })}
                </span>{' '}
                {t('drawer.sharedBody', { count: task.projects.length })}
              </>
            )}
          </p>
        </div>

        <div className="space-y-5 px-5 py-4">
          <div>
            <textarea
              id="task-drawer-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={commitTitle}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  e.currentTarget.blur()
                }
              }}
              rows={1}
              maxLength={200}
              aria-label={t('drawer.title')}
              className={`field-sizing-content w-full resize-none rounded-md border border-transparent px-2 py-1 -mx-2 text-xl font-semibold outline-none hover:border-neutral-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 ${
                task.is_completed ? 'text-neutral-400 line-through' : 'text-neutral-900'
              }`}
            />
            {task.assigned_by && (
              <p className="mt-1 text-xs text-neutral-500">{t('drawer.assignedBy', { name: task.assigned_by })}</p>
            )}
          </div>

          <dl className="grid grid-cols-[7.5rem_1fr] items-center gap-x-3 gap-y-3 text-sm">
            <Field icon={<UserRound className="size-4" aria-hidden />} label={t('drawer.assignee')} htmlFor="td-assignee">
              <input
                id="td-assignee"
                value={assignee}
                onChange={(e) => setAssignee(e.target.value)}
                onBlur={commitAssignee}
                onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                placeholder={t('drawer.unassigned')}
                maxLength={40}
                className={inputClass}
              />
            </Field>

            <Field icon={<Calendar className="size-4" aria-hidden />} label={t('drawer.dueDate')} htmlFor="td-due">
              <div className="flex items-center gap-1">
                <input
                  id="td-due"
                  type="date"
                  value={dueDraft}
                  onChange={(e) => {
                    const value = e.target.value
                    setDueDraft(value)
                    // The browser reports '' for a half-typed date, and 0002-…, 0020-…, 0202-… while
                    // a year is typed digit by digit. Saving those would clear the date or make the
                    // task look overdue and fire rules, so only save complete, plausible dates.
                    // Use the clear button to remove a due date.
                    if (value && Number(value.slice(0, 4)) >= 1900 && value !== task.due_date) {
                      updateTask(task.id, { due_date: value })
                    }
                  }}
                  className={`${inputClass} w-auto`}
                />
                {task.due_date && (
                  <button
                    type="button"
                    onClick={() => updateTask(task.id, { due_date: null })}
                    aria-label={t('drawer.clearDue')}
                    title={t('drawer.clearDue')}
                    className="rounded p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
                  >
                    <X className="size-4" aria-hidden />
                  </button>
                )}
              </div>
            </Field>

            {/* A completed task's follow-up is already on the board; change the repeat there. */}
            {!task.is_completed && (
              <Field icon={<Repeat className="size-4" aria-hidden />} label={t('repeat.label')} htmlFor="td-repeat" alignTop>
                <RepeatField id="td-repeat" task={task} />
              </Field>
            )}

            <Field icon={<Columns3 className="size-4" aria-hidden />} label={t('drawer.section')} htmlFor="td-section">
              <select
                id="td-section"
                value={task.section_id}
                // Moving to another section places the task at the end of it.
                onChange={(e) => moveTask(task.id, e.target.value, Number.MAX_SAFE_INTEGER)}
                className={`${inputClass} w-auto`}
              >
                {sortedSections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {sectionLabel(s, t)}
                  </option>
                ))}
              </select>
            </Field>

            <Field icon={<Tag className="size-4" aria-hidden />} label={t('drawer.projects')} htmlFor="td-project" alignTop>
              <div className="flex flex-wrap items-center gap-1.5">
                {task.projects.map((p) => (
                  <span
                    key={p}
                    className={`inline-flex items-center gap-1 rounded-full py-0.5 pl-2 pr-1 text-xs font-medium ${projectColor(p)}`}
                  >
                    {p}
                    <button
                      type="button"
                      onClick={() => removeProject(p)}
                      aria-label={t('drawer.removeProject', { name: p })}
                      className="rounded-full p-0.5 hover:bg-black/10"
                    >
                      <X className="size-3" aria-hidden />
                    </button>
                  </span>
                ))}
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    addProject(projectDraft)
                  }}
                  className="flex items-center"
                >
                  <input
                    id="td-project"
                    value={projectDraft}
                    onChange={(e) => setProjectDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape' && projectDraft) {
                        e.preventDefault() // Clear the field instead of closing the drawer.
                        setProjectDraft('')
                      }
                    }}
                    list="td-project-options"
                    placeholder={t(isPrivate ? 'drawer.addProject' : 'drawer.addAnother')}
                    maxLength={40}
                    className="w-32 rounded-md border border-dashed border-neutral-300 px-2 py-0.5 text-xs outline-none placeholder:text-neutral-400 focus:border-solid focus:border-blue-500"
                  />
                  <datalist id="td-project-options">
                    {knownProjects
                      .filter((p) => !task.projects.includes(p))
                      .map((p) => (
                        <option key={p} value={p} />
                      ))}
                  </datalist>
                  {projectDraft.trim() && (
                    <button
                      type="submit"
                      aria-label={t('drawer.addProjectButton')}
                      className="ml-1 rounded p-0.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800"
                    >
                      <Plus className="size-4" aria-hidden />
                    </button>
                  )}
                </form>
              </div>
            </Field>
          </dl>

          <div>
            <label htmlFor="td-description" className="mb-1.5 block text-sm font-medium text-neutral-700">
              {t('drawer.description')}
            </label>
            <textarea
              id="td-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onBlur={commitDescription}
              rows={5}
              placeholder={t('drawer.descriptionPlaceholder')}
              className="w-full resize-y rounded-md border border-neutral-200 px-3 py-2 text-sm text-neutral-800 outline-none placeholder:text-neutral-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>
    </>
  )
}

const inputClass =
  'w-full rounded-md border border-neutral-200 bg-surface px-2 py-1 text-sm text-neutral-800 outline-none placeholder:text-neutral-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500'

function Field({
  icon,
  label,
  htmlFor,
  alignTop = false,
  children,
}: {
  icon: ReactNode
  label: string
  htmlFor: string
  alignTop?: boolean
  children: ReactNode
}) {
  return (
    <>
      <dt className={`flex items-center gap-2 text-neutral-500 ${alignTop ? 'self-start pt-1' : ''}`}>
        {icon}
        <label htmlFor={htmlFor}>{label}</label>
      </dt>
      <dd className="min-w-0">{children}</dd>
    </>
  )
}
