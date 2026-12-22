import type { CSSProperties, ReactNode } from 'react'
import type { DraggableAttributes, DraggableSyntheticListeners } from '@dnd-kit/core'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Task } from '../../types/task'
import { useT } from '../../i18n/useT'
import { useTaskDnd, type DragData } from './taskDnd'

export interface SortableBindings {
  setNodeRef: (node: HTMLElement | null) => void
  style: CSSProperties
  attributes: DraggableAttributes
  listeners: DraggableSyntheticListeners
  /** True for the original element while its overlay copy is being dragged. */
  isDragging: boolean
}

/** Registers a task as sortable and hands the bindings to the row or card that renders it. */
export default function SortableTask({
  task,
  children,
}: {
  task: Task
  children: (bindings: SortableBindings) => ReactNode
}) {
  const t = useT()
  const { dragEnabled } = useTaskDnd()
  const { setNodeRef, transform, transition, attributes, listeners, isDragging } = useSortable({
    id: task.id,
    data: { type: 'task' } satisfies DragData,
    disabled: !dragEnabled,
    attributes: { roleDescription: t('dnd.sortable') },
  })

  return children({
    setNodeRef,
    style: { transform: CSS.Translate.toString(transform), transition },
    attributes,
    listeners,
    isDragging,
  })
}
