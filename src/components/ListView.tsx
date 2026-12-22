import { useMemo } from 'react'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { sortSections, useTaskStore } from '../store/useTaskStore'
import { sectionLabel } from '../i18n/translations'
import { useT } from '../i18n/useT'
import type { Section } from '../types/task'
import SortableTask from './dnd/SortableTask'
import TaskDndProvider from './dnd/TaskDndProvider'
import { useSectionDroppable, useTaskDnd } from './dnd/taskDnd'
import { AddSectionButton, AddTaskInline, SectionHeader } from './SectionControls'
import TaskRow from './TaskRow'

export default function ListView() {
  return (
    <TaskDndProvider renderOverlay={(task) => <TaskRow task={task} overlay />}>
      <ListSections />
    </TaskDndProvider>
  )
}

function ListSections() {
  // Zustand v5: select raw arrays, derive with useMemo.
  const sections = useTaskStore((s) => s.sections)
  const sorted = useMemo(() => sortSections(sections), [sections])

  return (
    <div className="space-y-4">
      {sorted.map((section) => (
        <ListSection key={section.id} section={section} />
      ))}
      <AddSectionButton variant="list" />
    </div>
  )
}

function ListSection({ section }: { section: Section }) {
  const t = useT()
  const label = sectionLabel(section, t)
  const { columns, activeId, overSectionId } = useTaskDnd()
  const openTaskId = useTaskStore((s) => s.openTaskId)
  const toggleSectionCollapsed = useTaskStore((s) => s.toggleSectionCollapsed)
  const { setNodeRef } = useSectionDroppable(section.id)

  const tasks = columns[section.id] ?? []
  const ids = tasks.map((t) => t.id)
  const collapsed = section.is_collapsed
  const Chevron = collapsed ? ChevronRight : ChevronDown
  const isDropTarget = activeId !== null && overSectionId === section.id

  return (
    <section
      ref={setNodeRef}
      className={`overflow-hidden rounded-lg border bg-surface shadow-sm transition-colors ${
        isDropTarget ? 'border-blue-300 ring-1 ring-blue-300' : 'border-neutral-200'
      }`}
    >
      <SectionHeader
        section={section}
        count={tasks.length}
        className="border-b border-neutral-100 bg-neutral-50/60 px-2 py-1"
        leading={
          <button
            type="button"
            onClick={() => toggleSectionCollapsed(section.id)}
            aria-expanded={!collapsed}
            aria-label={t(collapsed ? 'section.expand' : 'section.collapse', { name: label })}
            className="rounded p-1 text-neutral-500 hover:bg-neutral-200/60"
          >
            <Chevron className="size-4" aria-hidden />
          </button>
        }
      />

      {!collapsed && (
        <div>
          <SortableContext items={ids} strategy={verticalListSortingStrategy}>
            {tasks.map((task) => (
              <SortableTask key={task.id} task={task}>
                {(bindings) => <TaskRow task={task} selected={task.id === openTaskId} sortable={bindings} />}
              </SortableTask>
            ))}
          </SortableContext>
          {tasks.length === 0 && (
            <p className="px-4 py-3 text-sm text-neutral-400">
              {t(section.is_locked ? 'section.intakeEmpty' : 'section.noTasks')}
            </p>
          )}
          <AddTaskInline sectionId={section.id} variant="row" />
        </div>
      )}
    </section>
  )
}
