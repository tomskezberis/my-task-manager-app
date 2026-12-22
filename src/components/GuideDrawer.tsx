import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  BookOpen,
  ChevronDown,
  GripVertical,
  Keyboard,
  LayoutGrid,
  Rocket,
  SquarePen,
  SunMoon,
  Users,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { GUIDE, type GuideSection, type GuideSectionId, type GuideShortcut } from '../i18n/guide'
import { useT } from '../i18n/useT'
import { useTaskStore } from '../store/useTaskStore'
import { useSlideOver } from './useSlideOver'

const ICONS: Record<GuideSectionId, { icon: LucideIcon; color: string }> = {
  quickStart: { icon: Rocket, color: 'text-blue-500' },
  views: { icon: LayoutGrid, color: 'text-violet-500' },
  dragging: { icon: GripVertical, color: 'text-teal-500' },
  sharing: { icon: Users, color: 'text-emerald-500' },
  details: { icon: SquarePen, color: 'text-sky-500' },
  rules: { icon: Zap, color: 'text-amber-500' },
  appearance: { icon: SunMoon, color: 'text-pink-500' },
  shortcuts: { icon: Keyboard, color: 'text-neutral-500' },
}

/** Static, read-only help for first-time users. Content lives in `src/i18n/guide.ts`. */
export default function GuideDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { mounted, entered } = useSlideOver(open)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!mounted) return null

  return (
    <div className="fixed inset-0 z-40" aria-hidden={!entered}>
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-neutral-900/20 dark:bg-black/50 transition-opacity duration-200 ${
          entered ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="guide-drawer-title"
        className={`absolute inset-y-0 right-0 flex w-full max-w-lg flex-col border-l border-neutral-200 bg-surface shadow-xl transition-transform duration-200 ease-out ${
          entered ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <GuideBody onClose={onClose} />
      </aside>
    </div>
  )
}

function GuideBody({ onClose }: { onClose: () => void }) {
  const t = useT()
  const language = useTaskStore((s) => s.language)
  const guide = GUIDE[language]

  const [openIds, setOpenIds] = useState<Set<GuideSectionId>>(() => new Set(['quickStart']))
  const allOpen = openIds.size === guide.sections.length

  const scroller = useRef<HTMLDivElement>(null)
  const sectionRefs = useRef(new Map<GuideSectionId, HTMLElement>())

  const closeButton = useRef<HTMLButtonElement>(null)
  useEffect(() => closeButton.current?.focus(), [])

  const toggle = (id: GuideSectionId) =>
    setOpenIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const jumpTo = (id: GuideSectionId) => {
    setOpenIds((prev) => new Set(prev).add(id))
    // Scroll after the section has opened, so the position is final.
    requestAnimationFrame(() => {
      const el = sectionRefs.current.get(id)
      const box = scroller.current
      if (!el || !box) return
      box.scrollTo({ top: el.offsetTop - box.offsetTop, behavior: 'smooth' })
      el.querySelector('button')?.focus({ preventScroll: true })
    })
  }

  return (
    <>
      <div className="flex items-center gap-2 border-b border-neutral-200 px-4 py-3">
        <BookOpen className="size-4 text-blue-500" aria-hidden />
        <h2 id="guide-drawer-title" className="text-base font-semibold text-neutral-900">
          {t('guide.title')}
        </h2>
        <button
          type="button"
          onClick={() =>
            setOpenIds(allOpen ? new Set() : new Set(guide.sections.map((s) => s.id)))
          }
          className="ml-auto rounded px-2 py-1 text-xs font-medium text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800"
        >
          {t(allOpen ? 'guide.collapseAll' : 'guide.expandAll')}
        </button>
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

      <nav aria-label={t('guide.jump')} className="border-b border-neutral-200 px-4 py-2">
        <ul className="flex flex-wrap gap-1.5">
          {guide.sections.map((section) => {
            const { icon: Icon, color } = ICONS[section.id]
            return (
              <li key={section.id}>
                <button
                  type="button"
                  onClick={() => jumpTo(section.id)}
                  className="inline-flex items-center gap-1 rounded-full border border-neutral-200 px-2.5 py-0.5 text-xs text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
                >
                  <Icon className={`size-3 ${color}`} aria-hidden />
                  {section.title}
                </button>
              </li>
            )
          })}
        </ul>
      </nav>

      <div ref={scroller} className="relative flex-1 overflow-y-auto overscroll-contain">
        <p className="px-5 pt-4 pb-2 text-sm text-neutral-600">{guide.intro}</p>
        <div className="divide-y divide-neutral-100 pb-6">
          {guide.sections.map((section) => (
            <GuideSectionItem
              key={section.id}
              section={section}
              shortcuts={guide.shortcuts}
              open={openIds.has(section.id)}
              onToggle={() => toggle(section.id)}
              sectionRef={(el) => {
                if (el) sectionRefs.current.set(section.id, el)
                else sectionRefs.current.delete(section.id)
              }}
            />
          ))}
        </div>
      </div>
    </>
  )
}

function GuideSectionItem({
  section,
  shortcuts,
  open,
  onToggle,
  sectionRef,
}: {
  section: GuideSection
  shortcuts: GuideShortcut[]
  open: boolean
  onToggle: () => void
  sectionRef: (el: HTMLElement | null) => void
}) {
  const { icon: Icon, color } = ICONS[section.id]
  const panelId = `guide-${section.id}`

  return (
    <section ref={sectionRef} aria-labelledby={`${panelId}-heading`}>
      <h3 id={`${panelId}-heading`}>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={panelId}
          className="flex w-full items-center gap-2.5 px-5 py-3 text-left text-sm font-semibold text-neutral-900 hover:bg-neutral-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-500"
        >
          <Icon className={`size-4 shrink-0 ${color}`} aria-hidden />
          <span className="flex-1">{section.title}</span>
          <ChevronDown
            className={`size-4 shrink-0 text-neutral-400 transition-transform ${open ? '' : '-rotate-90'}`}
            aria-hidden
          />
        </button>
      </h3>
      {open && (
        <div id={panelId} className="px-5 pb-4 pl-11.5">
          {section.id === 'shortcuts' ? (
            <ShortcutTable shortcuts={shortcuts} />
          ) : (
            <ul className="list-disc space-y-1.5 pl-4 text-sm leading-relaxed text-neutral-700 marker:text-neutral-300">
              {section.points.map((point, i) => (
                <li key={i}>{renderInline(point)}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  )
}

function ShortcutTable({ shortcuts }: { shortcuts: GuideShortcut[] }) {
  const t = useT()
  return (
    <table className="w-full text-sm">
      <thead className="sr-only">
        <tr>
          <th scope="col">{t('guide.key')}</th>
          <th scope="col">{t('guide.action')}</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-neutral-100">
        {shortcuts.map((s) => (
          <tr key={s.keys.join()}>
            <td className="py-1.5 pr-3 align-top whitespace-nowrap">
              <span className="inline-flex gap-1">
                {s.keys.map((k) => (
                  <Kbd key={k}>{k}</Kbd>
                ))}
              </span>
            </td>
            <td className="py-1.5 text-neutral-700">{s.action}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded border border-neutral-200 border-b-2 bg-neutral-50 px-1.5 py-px font-sans text-xs font-medium text-neutral-700">
      {children}
    </kbd>
  )
}

/** Renders the guide's tiny markup: **bold**, [[Key]] and `code`. */
function renderInline(text: string): ReactNode {
  return text.split(/(\*\*[^*]+\*\*|\[\[[^\]]+\]\]|`[^`]+`)/g).map((part, i) => {
    if (part.startsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-neutral-900">
          {part.slice(2, -2)}
        </strong>
      )
    }
    if (part.startsWith('[[')) return <Kbd key={i}>{part.slice(2, -2)}</Kbd>
    if (part.startsWith('`')) {
      return (
        <code key={i} className="rounded bg-neutral-100 px-1 py-px font-mono text-xs text-neutral-800">
          {part.slice(1, -1)}
        </code>
      )
    }
    return <Fragment key={i}>{part}</Fragment>
  })
}
