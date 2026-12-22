import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  closestCenter,
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type Announcements,
  type Over,
} from '@dnd-kit/core'
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { activeProjectOf, tasksInSection, useTaskStore, visibleTasksInSection } from '../../store/useTaskStore'
import type { Task } from '../../types/task'
import { sectionLabel } from '../../i18n/translations'
import { useT } from '../../i18n/useT'
import { TaskDndContext, type DragData } from './taskDnd'

type Columns = Record<string, string[]>

const dataOf = (x: { data: { current?: unknown } }) => x.data.current as DragData | undefined

const sectionOfTask = (cols: Columns, taskId: string) =>
  Object.keys(cols).find((sectionId) => cols[sectionId].includes(taskId))

function sectionOfOver(cols: Columns, over: Over): string | undefined {
  const data = dataOf(over)
  return data?.type === 'section' ? data.sectionId : sectionOfTask(cols, String(over.id))
}

/**
 * Shared drag-and-drop for List and Board views. Both read and write the same store state;
 * during a drag the provider keeps a preview of the new order, and on drop it calls
 * `moveTask`, which updates Zustand immediately and syncs section_id/position to Supabase.
 */
export default function TaskDndProvider({
  children,
  renderOverlay,
}: {
  children: ReactNode
  renderOverlay: (task: Task) => ReactNode
}) {
  const t = useT()
  const sections = useTaskStore((s) => s.sections)
  const tasks = useTaskStore((s) => s.tasks)
  const showCompleted = useTaskStore((s) => s.showCompleted)
  const sortBy = useTaskStore((s) => s.sortBy)
  // In a project view only that project's tasks are shown; sections stay the same.
  const project = useTaskStore((s) => activeProjectOf(s.activeView))
  const moveTask = useTaskStore((s) => s.moveTask)
  // Live updates are held during a drag so the list doesn't shift under the pointer.
  const setDragging = useTaskStore((s) => s.setDragging)
  useEffect(() => () => setDragging(false), [setDragging])
  const dragEnabled = sortBy === 'manual'

  const baseColumns = useMemo(() => {
    const cols: Columns = {}
    for (const s of sections) {
      cols[s.id] = visibleTasksInSection(tasks, s.id, { showCompleted, sortBy, project }).map(
        (t) => t.id,
      )
    }
    return cols
  }, [sections, tasks, showCompleted, sortBy, project])

  const [dragColumns, setDragColumns] = useState<Columns | null>(null)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [overSectionId, setOverSectionId] = useState<string | null>(null)

  const idsBySection = dragColumns ?? baseColumns
  // Collision detection runs outside React's render cycle; give it the latest preview.
  const columnsRef = useRef(idsBySection)
  columnsRef.current = idsBySection

  const taskById = useMemo(() => new Map(tasks.map((t) => [t.id, t])), [tasks])
  const columns = useMemo(() => {
    const out: Record<string, Task[]> = {}
    for (const [sectionId, ids] of Object.entries(idsBySection)) {
      out[sectionId] = ids.map((id) => taskById.get(id)).filter((t): t is Task => !!t)
    }
    return out
  }, [idsBySection, taskById])

  const sensors = useSensors(
    // A short distance keeps plain clicks working (open task, toggle checkbox).
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      // Enter is reserved for opening a task; Space picks it up, Space/Enter drops it.
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space', 'Enter'] },
    }),
  )

  /**
   * Find the section under the pointer first, then the closest task inside that section.
   * Falling back to the section itself lets tasks drop into empty or collapsed sections.
   */
  const collisionDetection: CollisionDetection = (args) => {
    const sectionHit = pointerWithin(args).find((c) => {
      const container = args.droppableContainers.find((d) => d.id === c.id)
      return container && dataOf(container)?.type === 'section'
    })
    if (!sectionHit) return closestCorners(args)

    const container = args.droppableContainers.find((d) => d.id === sectionHit.id)!
    const sectionId = (dataOf(container) as { sectionId: string }).sectionId
    const ids = new Set(columnsRef.current[sectionId] ?? [])
    const taskTargets = args.droppableContainers.filter((d) => ids.has(String(d.id)))
    if (taskTargets.length > 0) {
      const closest = closestCenter({ ...args, droppableContainers: taskTargets })
      if (closest.length > 0) return [closest[0]]
    }
    return [sectionHit]
  }

  const reset = () => {
    setDragColumns(null)
    setActiveId(null)
    setOverSectionId(null)
  }

  const onDragStart = ({ active }: DragStartEvent) => {
    setDragging(true)
    setActiveId(String(active.id))
    setDragColumns(baseColumns)
    setOverSectionId(sectionOfTask(baseColumns, String(active.id)) ?? null)
  }

  // Moving between sections happens here so the target list opens a gap under the pointer.
  // Reordering within a section is previewed by SortableContext and applied on drop.
  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!over || !dragColumns) return
    const cols = columnsRef.current
    const id = String(active.id)
    const from = sectionOfTask(cols, id)
    const to = sectionOfOver(cols, over)
    if (to && to !== overSectionId) setOverSectionId(to)
    if (!from || !to || from === to) return

    const target = cols[to].filter((x) => x !== id)
    let index = target.length
    if (dataOf(over)?.type === 'task') {
      const overIndex = target.indexOf(String(over.id))
      if (overIndex >= 0) {
        const dragged = active.rect.current.translated
        const below = dragged ? dragged.top > over.rect.top + over.rect.height / 2 : false
        index = overIndex + (below ? 1 : 0)
      }
    }
    const next: Columns = {
      ...cols,
      [from]: cols[from].filter((x) => x !== id),
      [to]: [...target.slice(0, index), id, ...target.slice(index)],
    }
    columnsRef.current = next
    setDragColumns(next)
  }

  const onDragEnd = (event: DragEndEvent) => {
    // The move is queued as a save before live updates resume, so they wait for it.
    try {
      drop(event)
    } finally {
      setDragging(false)
    }
  }

  const onDragCancel = () => {
    reset()
    setDragging(false)
  }

  const drop = ({ active, over }: DragEndEvent) => {
    // The ref holds the newest preview even if the last dragOver hasn't re-rendered yet.
    const cols = dragColumns ? columnsRef.current : null
    reset()
    if (!cols || !over) return

    const id = String(active.id)
    const sectionId = sectionOfTask(cols, id)
    if (!sectionId) return

    let ids = cols[sectionId]
    if (dataOf(over)?.type === 'task' && over.id !== active.id) {
      const from = ids.indexOf(id)
      const to = ids.indexOf(String(over.id))
      if (from >= 0 && to >= 0) ids = arrayMove(ids, from, to)
    }

    // The list on screen may hide completed tasks or other projects' tasks. Translate the visible drop position into an
    // index in the section's full order by anchoring on the visible neighbour.
    const pos = ids.indexOf(id)
    const next = ids[pos + 1]
    const prev = ids[pos - 1]
    const full = tasksInSection(useTaskStore.getState().tasks, sectionId)
      .filter((t) => t.id !== id)
      .map((t) => t.id)
    const toIndex = next ? full.indexOf(next) : prev ? full.indexOf(prev) + 1 : full.length
    moveTask(id, sectionId, Math.max(0, toIndex))
  }

  const activeTask = activeId ? taskById.get(activeId) : undefined

  // Screen reader announcements in the interface language (dnd-kit's defaults are English).
  const titleOf = (id: string | number) => taskById.get(String(id))?.title ?? ''
  const targetOf = (over: Over) => {
    const data = dataOf(over)
    if (data?.type === 'section') {
      const section = sections.find((s) => s.id === data.sectionId)
      return section ? sectionLabel(section, t) : ''
    }
    return titleOf(over.id)
  }
  const announcements: Announcements = {
    onDragStart: ({ active }) => t('dnd.start', { title: titleOf(active.id) }),
    onDragOver: ({ active, over }) =>
      over ? t('dnd.over', { title: titleOf(active.id), target: targetOf(over) }) : undefined,
    onDragEnd: ({ active }) => t('dnd.end', { title: titleOf(active.id) }),
    onDragCancel: ({ active }) => t('dnd.cancel', { title: titleOf(active.id) }),
  }

  return (
    <TaskDndContext.Provider value={{ columns, dragEnabled, activeId, overSectionId }}>
      <DndContext
        sensors={sensors}
        accessibility={{ announcements, screenReaderInstructions: { draggable: t('dnd.instructions') } }}
        collisionDetection={collisionDetection}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={onDragCancel}
      >
        {children}
        <DragOverlay dropAnimation={{ duration: 180, easing: 'cubic-bezier(0.2, 0, 0, 1)' }}>
          {activeTask ? renderOverlay(activeTask) : null}
        </DragOverlay>
      </DndContext>
    </TaskDndContext.Provider>
  )
}
