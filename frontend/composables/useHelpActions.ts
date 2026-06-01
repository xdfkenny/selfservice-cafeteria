import { useI18n } from '#imports'
import { useKioskToast } from './useKioskToast'

export function useHelpActions() {
  const { t } = useI18n()
  const toast = useKioskToast()

  function notifyStaff() {
    toast.showSuccess(t('help.callStaffConfirm'), t('idle.announcements.help'))
  }

  return {
    notifyStaff,
  }
}
