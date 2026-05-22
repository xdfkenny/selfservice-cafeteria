import { toast } from 'vue-sonner'

const defaultOptions = {
  duration: 3000,
  position: 'top-center' as const,
  closeButton: false,
  style: {
    fontSize: '1.25rem',
    padding: '16px 24px',
    borderRadius: '12px',
    textAlign: 'center' as const,
  },
}

export function useKioskToast() {
  function showSuccess(title: string, description?: string) {
    toast.success(title, {
      ...defaultOptions,
      description,
    })
  }

  function showWarning(title: string, description?: string) {
    toast.warning(title, {
      ...defaultOptions,
      description,
      duration: 4000,
    })
  }

  function showError(title: string, description?: string) {
    toast.error(title, {
      ...defaultOptions,
      description,
      duration: 5000,
    })
  }

  function showInfo(title: string, description?: string) {
    toast.info(title, {
      ...defaultOptions,
      description,
    })
  }

  return {
    showSuccess,
    showWarning,
    showError,
    showInfo,
  }
}
