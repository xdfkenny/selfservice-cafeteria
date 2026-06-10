<script setup lang="ts">
interface Props {
  class?: string
  paddingBottom?: number | string
}

const props = withDefaults(defineProps<Props>(), {
  paddingBottom: 160,
})
</script>

<template>
  <main
    class="kiosk-main"
    :class="props.class"
    :style="{ paddingBottom: typeof props.paddingBottom === 'number' ? `${props.paddingBottom}px` : props.paddingBottom }"
  >
    <slot />
  </main>
</template>

<style scoped>
.kiosk-main {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  position: relative;
  padding:
    24px
    calc(var(--kiosk-safe-right) + 28px)
    160px
    calc(var(--kiosk-safe-left) + 28px);
}

</style>

<style>
html.layout-stack .kiosk-main,
html.viewport-phone .kiosk-main,
html.viewport-compact .kiosk-main {
  padding-inline: calc(var(--kiosk-safe-left) + 14px) calc(var(--kiosk-safe-right) + 14px);
}
</style>