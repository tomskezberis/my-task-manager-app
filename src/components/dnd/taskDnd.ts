import { createContext, useContext } from 'react'
import { useDroppable } from '@dnd-kit/core'
import type { Task } from '../../types/task'

export interface TaskDndState {
  /** Visible tasks per section id, in display order. Reflects the live drag preview while dragging. */
  columns: Record<string, Task[]>
  /** Dragging is only possible with manual sort; other sorts don't show the stored order. */
  dragEnabled: boolean
  activeId: string | null
  /** Section the dragged task is currently over, for highlighting. */
  overSectionId: string | null
}

export const TaskDndContext = createContext<TaskDndState | null>(null)

export function useTaskDnd(): TaskDndState {
  const value = useContext(TaskDndContext)
  if (!value) throw new Error('useTaskDnd must be used inside <TaskDndProvider>')
  return value
}

/** Drag data attached to droppables and sortables, so handlers can tell them apart. */
export type DragData = { type: 'task' } | { type: 'section'; sectionId: string }

/**
 * Board slugs and uuids never contain "@", so this prefix can't collide with a task id.
 */
export const sectionDropId = (sectionId: string) => `@section/${sectionId}`

/** Makes a whole section (List) or column (Board) a drop target, so empty sections accept tasks. */
export function useSectionDroppable(sectionId: string) {
  const { dragEnabled } = useTaskDnd()
  return useDroppable({
    id: sectionDropId(sectionId),
    data: { type: 'section', sectionId } satisfies DragData,
    disabled: !dragEnabled,
  })
}
