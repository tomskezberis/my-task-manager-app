import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, CircleExclamationPoint, Play, Plus, Trash, X, Zap } from 'lucide-react'
import { sectionLabel, type Translate } from '../i18n/translations'
import { useT } from '../i18n/useT'
import { sortSections, useTaskStore, type RuleRunResult } from '../store/useTaskStore'
import type { Rule, RuleAction, RuleCondition, Section } from '../types/task'
import { describeCondition, isUsefulCombination } from '../utils/ruleEngine'
import { useSlideOver } from './useSlideOver'

/** Triggers offered when creating a rule. */
type Trigger = 'due_today' | 'due_within_days' | 'overdue' | 'is_completed'

const TRIGGERS: Trigger[] = ['due_today', 'due_within_days', 'overdue', 'is_completed']

const COMPLETE_VALUE = '@complete'

function describeAction(action: RuleAction, sectionsById: Map<string, Section>, t: Translate) {
  if (action.type === 'mark_complete') return { text: t('rules.action.complete'), broken: false }
  const section = sectionsById.get(action.section_id)
  return section
    ? { text: t('rules.action.move', { section: sectionLabel(section, t) }), broken: false }
    : { text: t('rules.action.moveDeleted'), broken: true }
}

function feedbackText({ moved, completed }: RuleRunResult, t: Translate): string {
  const parts = [
    moved > 0 && t('rules.feedback.moved', { count: moved }),
    completed > 0 && t('rules.feedback.completed', { count: completed }),
  ].filter(Boolean) as string[]
  if (parts.length === 0) return t('rules.feedback.none')
  return t('rules.feedback.done', { summary: parts.join(t('rules.feedback.and')) })
}

export default function RulesDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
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
        aria-labelledby="rules-drawer-title"
        className={`absolute inset-y-0 right-0 flex w-full max-w-lg flex-col border-l border-neutral-200 bg-surface shadow-xl transition-transform duration-200 ease-out ${
          entered ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <RulesBody onClose={onClose} />
      </aside>
    </div>
  )
}

// ---------------------------------------------------------------------------

function RulesBody({ onClose }: { onClose: () => void }) {
  const rules = useTaskStore((s) => s.rules)
  const sections = useTaskStore((s) => s.sections)
  const runRules = useTaskStore((s) => s.runRules)
  const t = useT()

  const sortedRules = useMemo(() => [...rules].sort((a, b) => a.position - b.position), [rules])
  const sortedSections = useMemo(() => sortSections(sections), [sections])
  const sectionsById = useMemo(() => new Map(sections.map((s) => [s.id, s])), [sections])

  // Keep the counts, not the sentence, so the message follows a language switch.
  const [feedback, setFeedback] = useState<RuleRunResult | null>(null)
  useEffect(() => {
    if (!feedback) return
    const timer = setTimeout(() => setFeedback(null), 5000)
    return () => clearTimeout(timer)
  }, [feedback])

  const closeButton = useRef<HTMLButtonElement>(null)
  useEffect(() => closeButton.current?.focus(), [])

  const enabledCount = rules.filter((r) => r.enabled).length

  return (
    <>
      <div className="flex items-center gap-2 border-b border-neutral-200 px-4 py-3">
        <Zap className="size-4 text-amber-500" aria-hidden />
        <h2 id="rules-drawer-title" className="text-base font-semibold text-neutral-900">
          {t('rules.title')}
        </h2>
        <span className="text-xs text-neutral-400">
          {t('rules.onCount', { on: enabledCount, total: rules.length })}
        </span>
        <button
          ref={closeButton}
          type="button"
          onClick={onClose}
          aria-label={t('common.close')}
          title={t('common.closeEsc')}
          className="ml-auto rounded p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800"
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="border-b border-neutral-200 bg-neutral-50 px-5 py-3 text-sm text-neutral-600">
          <p>{t('rules.intro')}</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setFeedback(runRules())}
              disabled={enabledCount === 0}
              className="inline-flex items-center gap-1.5 rounded-md bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white dark:text-neutral-50 hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Play className="size-3.5" aria-hidden />
              {t('rules.runNow')}
            </button>
            <p role="status" aria-live="polite" className="text-sm text-emerald-700 dark:text-emerald-400">
              {feedback && feedbackText(feedback, t)}
            </p>
          </div>
        </div>

        <ol className="divide-y divide-neutral-100">
          {sortedRules.map((rule, index) => (
            <RuleItem key={rule.id} rule={rule} index={index} sectionsById={sectionsById} />
          ))}
          {sortedRules.length === 0 && (
            <li className="px-5 py-6 text-sm text-neutral-400">{t('rules.empty')}</li>
          )}
        </ol>

        <NewRuleForm sections={sortedSections} sectionsById={sectionsById} />
      </div>
    </>
  )
}

function RuleItem({
  rule,
  index,
  sectionsById,
}: {
  rule: Rule
  index: number
  sectionsById: Map<string, Section>
}) {
  const updateRule = useTaskStore((s) => s.updateRule)
  const deleteRule = useTaskStore((s) => s.deleteRule)
  const t = useT()
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const action = describeAction(rule.action, sectionsById, t)

  return (
    <li className={`group px-5 py-3 ${rule.enabled ? '' : 'bg-neutral-50/70'}`}>
      <div className="flex items-start gap-3">
        <span className="mt-0.5 w-4 shrink-0 text-right text-xs tabular-nums text-neutral-400">{index + 1}</span>
        <div className="min-w-0 flex-1">
          <p className={`text-sm font-medium ${rule.enabled ? 'text-neutral-900' : 'text-neutral-500'}`}>
            {rule.name}
          </p>
          <p className="mt-0.5 flex flex-wrap items-center gap-1 text-xs text-neutral-500">
            {describeCondition(rule.condition, t)}
            <ArrowRight className="size-3" aria-label={t('rules.then')} />
            <span className={action.broken ? 'text-red-600 dark:text-red-400' : ''}>{action.text}</span>
          </p>
          {action.broken && (
            <p className="mt-1 flex items-center gap-1 text-xs text-red-600 dark:text-red-400">
              <CircleExclamationPoint className="size-3.5" aria-hidden />
              {t('rules.brokenTarget')}
            </p>
          )}
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={rule.enabled}
          aria-label={t(rule.enabled ? 'rules.turnOff' : 'rules.turnOn', { name: rule.name })}
          onClick={() => updateRule(rule.id, { enabled: !rule.enabled })}
          className={`relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ${
            rule.enabled ? 'bg-blue-600' : 'bg-neutral-300'
          }`}
        >
          <span
            className={`inline-block size-4 rounded-full bg-surface shadow transition-transform ${
              rule.enabled ? 'translate-x-[18px]' : 'translate-x-0.5'
            }`}
          />
        </button>

        <button
          type="button"
          onClick={() => setConfirmingDelete(true)}
          aria-label={t('rules.deleteNamed', { name: rule.name })}
          title={t('rules.deleteRule')}
          className="rounded p-1 text-neutral-400 hover:bg-red-50 hover:text-red-600"
        >
          <Trash className="size-4" aria-hidden />
        </button>
      </div>

      {confirmingDelete && (
        <div className="mt-2 ml-7 flex flex-wrap items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-xs text-red-900">
          <span className="mr-auto">{t('rules.confirmDelete')}</span>
          <button
            type="button"
            onClick={() => deleteRule(rule.id)}
            className="rounded bg-red-600 px-2 py-0.5 font-medium text-white hover:bg-red-700"
          >
            {t('common.delete')}
          </button>
          <button
            type="button"
            onClick={() => setConfirmingDelete(false)}
            className="rounded px-2 py-0.5 hover:bg-red-100"
          >
            {t('common.cancel')}
          </button>
        </div>
      )}
    </li>
  )
}

const fieldClass =
  'rounded-md border border-neutral-200 bg-surface px-2 py-1 text-sm text-neutral-800 outline-none placeholder:text-neutral-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500'

function NewRuleForm({
  sections,
  sectionsById,
}: {
  sections: Section[]
  sectionsById: Map<string, Section>
}) {
  const t = useT()
  const addRule = useTaskStore((s) => s.addRule)
  const defaultTarget = (sections.find((s) => !s.is_locked) ?? sections[0])?.id ?? COMPLETE_VALUE

  const [trigger, setTrigger] = useState<Trigger>('due_today')
  const [days, setDays] = useState('7')
  const [target, setTarget] = useState(defaultTarget)
  const [name, setName] = useState('')
  const [added, setAdded] = useState<string | null>(null)

  // If the chosen section disappears, fall back to a valid target.
  const targetValid = target === COMPLETE_VALUE || sectionsById.has(target)
  const effectiveTarget = targetValid ? target : defaultTarget

  const dayCount = Number(days)
  const daysValid = Number.isInteger(dayCount) && dayCount >= 1 && dayCount <= 365

  const condition: RuleCondition =
    trigger === 'due_within_days' ? { type: 'due_within_days', days: daysValid ? dayCount : 7 } : { type: trigger }
  const action: RuleAction =
    effectiveTarget === COMPLETE_VALUE
      ? { type: 'mark_complete' }
      : { type: 'move_to_section', section_id: effectiveTarget }

  const useful = isUsefulCombination(condition, action)
  const canSubmit = useful && (trigger !== 'due_within_days' || daysValid)
  // Used as the rule's name when none is typed. It is saved in the language active at creation,
  // like any other name a person types.
  const autoName = t('rules.autoName', {
    condition: describeCondition(condition, t),
    action: describeAction(action, sectionsById, t).text,
  })

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!canSubmit) return
        addRule({ name: name.trim() || autoName, condition, action })
        setAdded(name.trim() || autoName)
        setName('')
      }}
      className="m-5 rounded-lg border border-neutral-200 p-4"
    >
      <h3 className="text-sm font-semibold text-neutral-900">{t('rules.newRule')}</h3>

      <div className="mt-3 grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-3 text-sm">
        <label htmlFor="rule-trigger" className="text-neutral-500">
          {t('rules.when')}
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <select
            id="rule-trigger"
            value={trigger}
            onChange={(e) => setTrigger(e.target.value as Trigger)}
            className={fieldClass}
          >
            {TRIGGERS.map((value) => (
              <option key={value} value={value}>
                {t(`rules.trigger.${value}`)}
              </option>
            ))}
          </select>
          {trigger === 'due_within_days' && (
            <label className="flex items-center gap-1.5 text-neutral-600">
              <input
                type="number"
                min={1}
                max={365}
                value={days}
                onChange={(e) => setDays(e.target.value)}
                aria-label={t('rules.daysLabel')}
                aria-invalid={!daysValid}
                className={`${fieldClass} w-16 ${daysValid ? '' : 'border-red-400'}`}
              />
              {t('rules.days')}
            </label>
          )}
        </div>

        <label htmlFor="rule-action" className="text-neutral-500">
          {t('rules.thenLabel')}
        </label>
        <select
          id="rule-action"
          value={effectiveTarget}
          onChange={(e) => setTarget(e.target.value)}
          className={`${fieldClass} justify-self-start`}
        >
          {sections.map((s) => (
            <option key={s.id} value={s.id}>
              {t('rules.action.move', { section: sectionLabel(s, t) })}
            </option>
          ))}
          <option value={COMPLETE_VALUE} disabled={trigger === 'is_completed'}>
            {t('rules.action.complete')}
          </option>
        </select>

        <label htmlFor="rule-name" className="text-neutral-500">
          {t('rules.name')}
        </label>
        <input
          id="rule-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={autoName}
          maxLength={80}
          className={fieldClass}
        />
      </div>

      {!useful && (
        <p className="mt-3 text-xs text-red-600 dark:text-red-400">{t('rules.invalidCombo')}</p>
      )}
      {trigger === 'due_within_days' && !daysValid && (
        <p className="mt-3 text-xs text-red-600 dark:text-red-400">{t('rules.invalidDays')}</p>
      )}

      <div className="mt-4 flex items-center gap-3">
        <button
          type="submit"
          disabled={!canSubmit}
          className="inline-flex items-center gap-1.5 rounded-md border border-neutral-200 px-3 py-1.5 text-sm font-medium text-neutral-800 hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus className="size-4" aria-hidden />
          {t('rules.add')}
        </button>
        {added && (
          <p role="status" className="truncate text-xs text-neutral-500">
            {t('rules.added', { name: added })}
          </p>
        )}
      </div>
    </form>
  )
}
