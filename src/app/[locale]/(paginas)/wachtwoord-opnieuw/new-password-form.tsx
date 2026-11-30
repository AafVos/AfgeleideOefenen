'use client'

import { useActionState, useState } from 'react'
import { useFormStatus } from 'react-dom'
import { useTranslations } from 'next-intl'

import { ErrorBanner } from '@/components/ui'
import { MIN_WACHTWOORD_LENGTE } from '@/lib/auth/wachtwoord'

import { newPasswordAction, type NewPasswordState } from './actions'

const initial: NewPasswordState = { errorKey: null }

export function NewPasswordForm({ oefenpad = null }: { oefenpad?: string | null }) {
  const t = useTranslations('NewPassword')
  const [state, action] = useActionState(newPasswordAction, initial)
  const [showPassword, setShowPassword] = useState(false)

  return (
    <form action={action} className="space-y-5">
      {oefenpad ? <input type="hidden" name="naar" defaultValue={oefenpad} /> : null}
      {state.errorKey && (
        <ErrorBanner>{t(state.errorKey, { min: MIN_WACHTWOORD_LENGTE })}</ErrorBanner>
      )}
      <label className="block">
        <span className="mb-1 block text-sm font-medium text-text">{t('passwordLabel')}</span>
        <div className="flex items-center gap-2">
          <input
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            minLength={MIN_WACHTWOORD_LENGTE}
            required
            className="w-full rounded-md border border-border bg-surface px-3 py-2 text-text outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            className="inline-flex min-h-11 shrink-0 items-center rounded-md border border-border px-3 text-xs font-medium text-text-muted hover:bg-surface-2 hover:text-text"
          >
            {showPassword ? t('hidePassword') : t('showPassword')}
          </button>
        </div>
        <p className="mt-1 text-xs text-text-muted">
          {t('passwordHint', { min: MIN_WACHTWOORD_LENGTE })}
        </p>
      </label>
      <SubmitBtn />
    </form>
  )
}

function SubmitBtn() {
  const { pending } = useFormStatus()
  const t = useTranslations('NewPassword')
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-md bg-accent px-4 py-2.5 font-medium text-white shadow-sm transition hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending ? t('submitPending') : t('submitLabel')}
    </button>
  )
}
