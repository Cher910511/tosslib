<template>
  <Teleport to="body">
    <div v-if="open" class="gov-overlay inspection-overlay" @click.self="!busy && $emit('close')">
      <section class="review-modal inspection-modal" role="dialog" aria-modal="true" :aria-label="title" :style="{ width }">
        <header class="review-modal-hd"><h2 class="review-modal-title">{{ title }}</h2><button class="review-modal-close" type="button" aria-label="关闭" :disabled="busy" @click="$emit('close')">×</button></header>
        <div class="review-modal-body inspection-modal-body"><slot /></div>
        <footer v-if="$slots.footer" class="review-modal-ft"><slot name="footer" /></footer>
      </section>
    </div>
  </Teleport>
</template>
<script setup>
defineProps({ open: Boolean, title: String, busy: Boolean, width: { type: String, default: '600px' } })
defineEmits(['close'])
</script>
<style scoped src="../../styles/governance.css"></style>
<style scoped>
.inspection-overlay{align-items:center;justify-content:center;padding:24px;z-index:1000}
.inspection-modal{max-width:94vw;max-height:92vh;display:flex;flex-direction:column}
.inspection-modal-body{overflow:auto}
</style>
