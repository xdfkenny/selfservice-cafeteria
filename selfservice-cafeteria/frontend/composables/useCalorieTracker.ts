const CALORIE_GOAL_KEY = 'cic-kiosk-calorie-goal'

function loadGoal(): number {
  if (typeof window === 'undefined') return 2000
  try {
    const raw = localStorage.getItem(CALORIE_GOAL_KEY)
    if (!raw) return 2000
    const parsed = parseInt(raw, 10)
    return isNaN(parsed) || parsed <= 0 ? 2000 : parsed
  } catch {
    return 2000
  }
}

function saveGoal(goal: number) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(CALORIE_GOAL_KEY, String(goal))
  } catch {
    // Ignore storage errors
  }
}

export function useCalorieTracker() {
  const cartStore = useCartStore()
  const orderStore = useOrderStore()
  const authStore = useAuthStore()

  const dailyCalorieGoal = ref(loadGoal())

  const todayStart = computed(() => {
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    return d
  })

  const todayOrderCalories = computed(() => {
    const userId = authStore.user?.id
    if (!userId) return 0
    const orders = orderStore.userOrders(userId)
    const start = todayStart.value
    return orders
      .filter(o => new Date(o.createdAt) >= start)
      .reduce((sum, o) => {
        return sum + o.items.reduce((itemSum, item) => {
          return itemSum + (item.product.nutrition.calories * item.quantity)
        }, 0)
      }, 0)
  })

  const todayCalories = computed(() => todayOrderCalories.value + cartStore.totalCalories)
  const remainingCalories = computed(() => dailyCalorieGoal.value - todayCalories.value)
  const isOverLimit = computed(() => todayCalories.value > dailyCalorieGoal.value)

  function setDailyGoal(goal: number) {
    if (goal > 0) {
      dailyCalorieGoal.value = goal
      saveGoal(goal)
    }
  }

  return {
    dailyCalorieGoal,
    todayCalories,
    remainingCalories,
    isOverLimit,
    setDailyGoal
  }
}
