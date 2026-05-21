<template>
  <KioskLayout>
    <div class="kiosk-container py-8">
      <!-- Back Button -->
      <NuxtLink to="/menu">
        <KioskButton variant="ghost" class="mb-6">
          <el-icon class="mr-2"><ArrowLeft /></el-icon>
          {{ $t('backToMenu') }}
        </KioskButton>
      </NuxtLink>

      <!-- Loading State -->
      <div v-if="productStore.isLoading" class="text-center py-12">
        <el-skeleton :rows="10" animated />
      </div>

      <!-- Empty State -->
      <el-empty v-else-if="!product" :description="$t('noProductsFound')" class="py-12">
        <template #image>
          <el-icon :size="80" class="text-gray-300"><Goods /></el-icon>
        </template>
      </el-empty>

      <!-- Product Detail -->
      <div v-else class="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <!-- Image -->
        <div class="flex items-start justify-center">
          <img
            :src="product.image"
            :alt="translatedName"
            class="w-full max-w-[400px] h-[300px] object-cover rounded-2xl shadow-lg bg-muted"
          />
        </div>

        <div class="space-y-6">
          <!-- Name & Price -->
          <div>
            <h1 class="text-[28px] font-bold mb-2">{{ translatedName }}</h1>
            <PriceTag :price="currentPrice" size="xl" />
          </div>

          <!-- Stock Status -->
          <div>
            <el-tag
              v-if="product.stock === 0"
              type="danger"
              size="large"
              effect="dark"
            >
              {{ $t('soldOut') }}
            </el-tag>
            <el-tag
              v-else-if="product.stock <= 5"
              type="warning"
              size="large"
              effect="dark"
            >
              {{ $t('onlyLeft', { count: product.stock }) }}
            </el-tag>
            <el-tag
              v-else
              type="success"
              size="large"
            >
              {{ $t('inStock') }}
            </el-tag>
          </div>

          <!-- Description -->
          <el-card v-if="translatedDescription" shadow="never" class="bg-gray-50">
            <template #header>
              <h2 class="text-xl font-bold">{{ $t('description') }}</h2>
            </template>
            <p class="text-lg text-text/80 leading-relaxed">{{ translatedDescription }}</p>
          </el-card>

          <!-- Dietary Tags -->
          <div v-if="product.dietaryTags.length > 0" class="flex flex-wrap gap-2">
            <DietaryBadge
              v-for="tag in product.dietaryTags"
              :key="tag"
              :tag="tag"
            />
          </div>

          <!-- Allergen Warning -->
          <AllergenAlert
            v-if="product.allergens.length > 0"
            :allergens="product.allergens"
          />

          <!-- Nutritional Info -->
          <el-card shadow="never" class="bg-gray-50">
            <template #header>
              <h2 class="text-xl font-bold">{{ $t('nutritionInfo') }}</h2>
            </template>
            
            <div class="space-y-2">
              <NutritionalRow label="calories" :value="product.nutrition.calories" unit="" />
              <NutritionalRow label="protein" :value="product.nutrition.protein" unit="g" />
              <NutritionalRow label="carbs" :value="product.nutrition.carbs" unit="g" />
              <NutritionalRow label="fat" :value="product.nutrition.fat" unit="g" />
              <NutritionalRow label="sodium" :value="product.nutrition.sodium" unit="mg" />
              <NutritionalRow label="sugar" :value="product.nutrition.sugar" unit="g" />
            </div>
          </el-card>

          <!-- Portion Sizes -->
          <div v-if="portionSizes.length > 0">
            <h2 class="text-xl font-bold mb-3">{{ $t('portionSize') }}</h2>
            <el-segmented
              v-model="selectedPortion"
              :options="portionOptions"
              size="large"
              block
            />
          </div>

          <!-- Customizations -->
          <div v-if="customizations.length > 0">
            <h2 class="text-xl font-bold mb-3">{{ $t('customizations') }}</h2>
            <div class="space-y-2">
              <el-checkbox
                v-for="opt in customizations"
                :key="opt.name"
                v-model="selectedCustomizations"
                :label="opt.name"
                size="large"
                border
                class="w-full"
              >
                <span class="flex-1">{{ opt.name }}</span>
                <span v-if="opt.priceModifier !== 0" class="text-primary font-bold ml-2">
                  {{ opt.priceModifier > 0 ? '+' : '' }}{{ symbol }} {{ opt.priceModifier.toLocaleString() }}
                </span>
              </el-checkbox>
            </div>
          </div>

          <!-- Calorie Warning -->
          <el-alert
            v-if="projectedOverLimit"
            :title="$t('wouldPutYouAt', { current: projectedCalories, goal: calorieTracker.dailyCalorieGoal.value })"
            type="warning"
            :closable="false"
            show-icon
          />

          <!-- Quantity & Add to Cart -->
          <div class="flex items-center gap-4">
            <div class="flex items-center">
              <KioskButton
                variant="danger"
                :disabled="quantity <= 1"
                custom-class="!px-3"
                @click="quantity--"
              >
                -
              </KioskButton>
              
              <span class="text-xl font-bold w-16 text-center">{{ quantity }}</span>
              
              <KioskButton
                variant="primary"
                custom-class="!px-3"
                @click="quantity++"
              >
                +
              </KioskButton>
            </div>
            
            <KioskButton
              variant="primary"
              class="flex-1 !text-xl !py-5"
              :disabled="product.stock === 0"
              @click="handleAddToCart"
            >
              <el-icon class="mr-2"><ShoppingCart /></el-icon>
              {{ $t('addToCart') }}
            </KioskButton>
          </div>
        </div>
      </div>

      <!-- Related Products -->
      <div v-if="relatedProducts.length > 0" class="mt-12">
        <h2 class="text-2xl font-bold mb-6">{{ $t('relatedProducts') }}</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <ProductCard
            v-for="p in relatedProducts"
            :key="p.id"
            :product="p"
          />
        </div>
      </div>
    </div>
  </KioskLayout>
</template>

<script setup lang="ts">
import { ArrowLeft, Goods, ShoppingCart } from '@element-plus/icons-vue'
import KioskLayout from '~/components/templates/KioskLayout.vue'
import NutritionalRow from '~/components/molecules/NutritionalRow.vue'
import AllergenAlert from '~/components/molecules/AllergenAlert.vue'

definePageMeta({ middleware: 'auth', title: 'productDetail' })

const route = useRoute()
const productStore = useProductStore()
const cartStore = useCartStore()
const uiStore = useUiStore()
const { locale, t } = useI18n()
const { symbol } = useCurrency()

const quantity = ref(1)
const selectedPortion = ref('regular')
const selectedCustomizations = ref<string[]>([])
const calorieTracker = useCalorieTracker()

const product = computed(() =>
  productStore.products.find(p => p.id === route.params.id)
)

const existingCartCalories = computed(() => {
  if (!product.value) return 0
  const existing = cartStore.items.find(item => item.product.id === product.value!.id)
  return existing ? existing.product.nutrition.calories * existing.quantity : 0
})

const projectedCalories = computed(() => {
  if (!product.value) return 0
  return calorieTracker.todayCalories.value - existingCartCalories.value + (product.value.nutrition.calories * quantity.value)
})

const projectedOverLimit = computed(() =>
  projectedCalories.value > calorieTracker.dailyCalorieGoal.value
)

const translatedName = computed(() => {
  if (!product.value) return ''
  return product.value.nameTranslations[locale.value] || product.value.name
})

const translatedDescription = computed(() => {
  if (!product.value) return ''
  return product.value.descriptionTranslations[locale.value] || product.value.description
})

const portionSizes = computed(() => {
  if (!product.value) return []
  return product.value.portionSizes || [
    { name: 'small', priceModifier: -0.2 },
    { name: 'regular', priceModifier: 0 },
    { name: 'large', priceModifier: 0.3 }
  ]
})

const portionOptions = computed(() =>
  portionSizes.value.map(size => ({
    label: t(size.name) + (size.priceModifier !== 0 ? ` (${size.priceModifier > 0 ? '+' : ''}${Math.round(size.priceModifier * 100)}%)` : ''),
    value: size.name
  }))
)

const customizations = computed(() => {
  if (!product.value) return []
  return product.value.customizations || []
})

const currentPrice = computed(() => {
  if (!product.value) return 0
  let price = product.value.price
  const portion = portionSizes.value.find(p => p.name === selectedPortion.value)
  if (portion) {
    price *= (1 + portion.priceModifier)
  }
  for (const cust of selectedCustomizations.value) {
    const opt = customizations.value.find(c => c.name === cust)
    if (opt) {
      price += opt.priceModifier
    }
  }
  return Math.round(price)
})

const relatedProducts = computed(() => {
  if (!product.value) return []
  return productStore.products
    .filter(p => p.category === product.value!.category && p.id !== product.value!.id && p.isAvailable)
    .slice(0, 3)
})

function handleAddToCart() {
  if (!product.value || product.value.stock === 0) return

  const portion = selectedPortion.value !== 'regular' ? selectedPortion.value : undefined

  cartStore.addToCart(product.value, quantity.value, portion, [...selectedCustomizations.value])
  uiStore.showToast(t('itemAdded'), 'success')

  quantity.value = 1
  selectedPortion.value = 'regular'
  selectedCustomizations.value = []
}

onMounted(() => {
  if (productStore.products.length === 0) {
    productStore.loadProducts()
  }
})
</script>
