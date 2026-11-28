import { useState } from 'react'
import type { ForkPreferences } from '@deepseek-ai/dsh-api-session-controller/client'
import type { ConfigFormSnapshot } from '@deepseek-ai/dsh-client-ui-settings/client'
import type { HostObservable, InjectFace, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots/client'
import css from './ForkSettings.module.css'

export interface ForkSettingsInjected {
  hooks: { forkPreferences: HostObservable<ConfigFormSnapshot<ForkPreferences>> }
  updateForkPreference: <K extends keyof ForkPreferences>(field: K, value: ForkPreferences[K]) => Promise<boolean>
}

type ForkSettingsProps = PropsRuntime<'settings.general.group.interaction.item'>
  & PropsLocale<'workspace'> & InjectFace<ForkSettingsInjected>

const PLACEMENTS = [
  { id: 'top', label: 'forkSettings.top' },
  { id: 'below-source', label: 'forkSettings.below' },
  { id: 'normal', label: 'forkSettings.normal' },
] as const
const EXTRA_ROUNDS = [0, 32, 64, 96, 128, 256, 512] as const

export function ForkSettings({ useForkPreferences, updateForkPreference, t }: ForkSettingsProps) {
  const settings = useForkPreferences(snapshot => snapshot)
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)
  if (settings.status !== 'ready' || settings.value === undefined) return null

  const save = async <K extends keyof ForkPreferences>(field: K, value: ForkPreferences[K]): Promise<void> => {
    setPending(true)
    setFailed(false)
    try {
      setFailed(!await updateForkPreference(field, value))
    } catch {
      setFailed(true)
    } finally {
      setPending(false)
    }
  }
  const { forkSidebarPlacement, forkExtraGoalRounds } = settings.value
  const disabled = pending || !settings.writable
  return (
    <div className={css.section}>
      <label className={css.row}>
        <span className={css.text}>
          <span>{t('forkSettings.placement')}</span>
          <span className={css.description}>{t('forkSettings.placementDescription')}</span>
        </span>
        <select className={css.select} disabled={disabled} value={forkSidebarPlacement} onChange={(event) => {
          const placement = PLACEMENTS.find(item => item.id === event.currentTarget.value)
          if (placement !== undefined) void save('forkSidebarPlacement', placement.id)
        }}>
          {PLACEMENTS.map(item => <option key={item.id} value={item.id}>{t(item.label)}</option>)}
        </select>
      </label>
      <label className={css.row}>
        <span className={css.text}>
          <span>{t('forkSettings.rounds')}</span>
          <span className={css.description}>{t('forkSettings.roundsDescription')}</span>
        </span>
        <select className={css.select} disabled={disabled} value={forkExtraGoalRounds} onChange={(event) => {
          const rounds = EXTRA_ROUNDS.find(option => String(option) === event.currentTarget.value)
          if (rounds !== undefined) void save('forkExtraGoalRounds', rounds)
        }}>
          {EXTRA_ROUNDS.map(n => <option key={n} value={n}>
            {n === 0 ? t('forkSettings.off') : t('forkSettings.plus', { n })}
          </option>)}
        </select>
      </label>
      {forkExtraGoalRounds >= 96 && <p className={css.warning} role="status">{t('forkSettings.warning')}</p>}
      {failed && <p className={css.error} role="alert">{t('forkSettings.failed')}</p>}
    </div>
  )
}
