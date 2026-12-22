import { useMemo } from 'react'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { sortSections, useTaskStore } from '../store/useTaskStore'
import { useT } from '../i18n/useT'
import type { Section } from '../types/task'
import SortableTask from './dnd/SortableTask'
import TaskDndProvider from './dnd/TaskDndProvider'
import { useSectionDroppable, useTaskDnd } from './dnd/taskDnd'
import { AddSectionButton, AddTaskInline, SectionHeader } from './SectionControls'
import TaskCard from './TaskCard'

/** Board view: the same sections as List view, laid out as horizontally scrolling columns. */
export default function BoardView() {
  return (
    <TaskDndProvider renderOverlay={(task) => <TaskCard task={task} overlay />}>
      <BoardColumns />
    </TaskDndProvider>
  )
}

function BoardColumns() {
  const sections = useTaskStore((s) => s.sections)
  const sorted = useMemo(() => sortSections(sections), [sections])

  return (
    <div className="flex items-start gap-3 overflow-x-auto pb-4">
      {sorted.map((section) => (
        <BoardColumn key={section.id} section={section} />
      ))}
      <AddSectionButton variant="board" />
    </div>
  )
}

function BoardColumn({ section }: { section: Section }) {
  const t = useT()
  const { columns, activeId, overSectionId } = useTaskDnd()
  const openTaskId = useTaskStore((s) => s.openTaskId)
  const { setNodeRef } = useSectionDroppable(section.id)

  const tasks = columns[section.id] ?? []
  const ids = tasks.map((t) => t.id)
  const isDropTarget = activeId !== null && overSectionId === section.id

  return (
    <div
      ref={setNodeRef}
      className={`flex max-h-[calc(100vh-10rem)] w-72 shrink-0 flex-col rounded-lg border transition-colors ${
        isDropTarget ? 'border-blue-300 bg-blue-50/50' : 'border-neutral-200 bg-neutral-100/70'
      }`}
    >
      <SectionHeader section={section} count={tasks.length} className="px-3 pt-1.5" />

      <div className="flex min-h-12 flex-1 flex-col gap-2 overflow-y-auto px-2 pb-1 pt-1">
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <SortableTask key={task.id} task={task}>
              {(bindings) => <TaskCard task={task} selected={task.id === openTaskId} sortable={bindings} />}
            </SortableTask>
          ))}
        </SortableContext>
        {tasks.length === 0 && section.is_locked && (
          <p className="px-1 py-2 text-xs text-neutral-400">{t('section.intakeEmpty')}</p>
        )}
      </div>

      <div className="p-2 pt-1">
        <AddTaskInline sectionId={section.id} variant="card" />
      </div>
    </div>
  )
}
