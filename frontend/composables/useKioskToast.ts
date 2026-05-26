import { ElMessage, ElNotification } from 'element-plus'

export function useKioskToast() {
  function showSuccess(title: string, description?: string) {
    if (description) {
      ElNotification.success({ title, message: description, duration: 3000 })
    } else {
      ElMessage.success({ message: title, duration: 3000 })
    }
  }

  function showWarning(title: string, description?: string) {
    if (description) {
      ElNotification.warning({ title, message: description, duration: 4000 })
    } else {
      ElMessage.warning({ message: title, duration: 4000 })
    }
  }

  function showError(title: string, description?: string) {
    if (description) {
      ElNotification.error({ title, message: description, duration: 5000 })
    } else {
      ElMessage.error({ message: title, duration: 5000 })
    }
  }

  function showInfo(title: string, description?: string) {
    if (description) {
      ElNotification.info({ title, message: description, duration: 3000 })
    } else {
      ElMessage.info({ message: title, duration: 3000 })
    }
  }

  return {
    showSuccess,
    showWarning,
    showError,
    showInfo,
  }
}
