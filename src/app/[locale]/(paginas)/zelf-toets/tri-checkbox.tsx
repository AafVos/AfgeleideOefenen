export type CheckState = 'all' | 'none' | 'some'

export function checkStateFromCounts(selected: number, total: number): CheckState {
  if (total === 0 || selected === 0) return 'none'
  if (selected >= total) return 'all'
  return 'some'
}

export function TriCheckbox({
  state,
  onToggle,
  ariaLabel,
  disabled = false,
}: {
  state: CheckState
  onToggle: () => void
  ariaLabel: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={state === 'all' ? 'true' : state === 'some' ? 'mixed' : 'false'}
      aria-label={ariaLabel}
      onClick={onToggle}
      disabled={disabled}
      className={`flex size-11 shrink-0 items-center justify-center rounded border transition md:size-5 ${
        disabled
          ? 'cursor-default border-border bg-surface-2 text-text-muted'
          : state === 'all'
            ? 'border-accent bg-accent text-white'
            : state === 'some'
              ? 'border-accent bg-accent-light text-accent'
              : 'border-border bg-surface hover:border-accent'
      }`}
    >
      {state === 'all' && (
        <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor" aria-hidden>
          <path d="M6.4 11.6L3 8.2l1.1-1.1 2.3 2.3 5.5-5.5 1.1 1.1z" />
        </svg>
      )}
      {state === 'some' && (
        <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor" aria-hidden>
          <rect x="3.5" y="7.25" width="9" height="1.5" rx="0.75" />
        </svg>
      )}
    </button>
  )
}
