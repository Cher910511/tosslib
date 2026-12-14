<template>
  <aside class="bcs" :style="sideHeight ? { height: sideHeight, maxHeight: sideHeight } : null">
    <header class="bcs-hd">
      <div class="bcs-hd-main">
        <span class="bcs-title">基线核查</span>
        <span class="bcs-sub">
          {{ item?.name || '未指定软件' }}
          <em v-if="item?.version">v{{ item.version }}</em>
        </span>
      </div>
      <button type="button" class="bcs-toggle" title="收起核查" @click="emit('toggle')">»</button>
    </header>

    <BaselineCheckList
      ref="listRef"
      class="bcs-list"
      :item="item"
      :highlight-id="highlightId"
      @select="(id) => emit('select', id)"
      @saved="(it) => emit('saved', it)"
    />
  </aside>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import BaselineCheckList from './BaselineCheckList.vue'

const props = defineProps({
  item: { type: Object, default: null },
  highlightId: { type: String, default: '' },
  /** 左侧卡片选择器：侧栏高度跟随它，保证两者始终等高 */
  matchSelector: { type: String, default: '.detail, .gsd-main' },
})
const emit = defineEmits(['toggle', 'select', 'saved'])

/** 与左侧卡片等高：实测高度，窗口缩放或内容变化时同步 */
const sideHeight = ref('')
let observer = null

function measureHeight() {
  const el = document.querySelector(props.matchSelector)
  if (!el) return
  const rect = el.getBoundingClientRect()
  const cs = getComputedStyle(el)
  const padB = parseFloat(cs.paddingBottom) || 0
  const marB = parseFloat(cs.marginBottom) || 0
  // 与左侧可见内容齐平：去掉容器自身的底部内边距与外边距
  const h = rect.height - padB - marB
  if (h > 0) sideHeight.value = `${Math.round(h)}px`
}

onMounted(() => {
  measureHeight()
  window.addEventListener('resize', measureHeight)
  const el = document.querySelector(props.matchSelector)
  if (el && typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(measureHeight)
    observer.observe(el)
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', measureHeight)
  if (observer) {
    observer.disconnect()
    observer = null
  }
})
</script>

<style scoped>
.bcs {
  display: flex;
  flex-direction: column;
  width: 340px;
  flex-shrink: 0;
  /* 不参与父容器拉伸，高度完全由实测的左侧卡片高度决定 */
  align-self: start;
  height: min(560px, calc(100vh - 200px));
  max-height: calc(100vh - 180px);
  border: 1px solid #dbe0e9;
  border-radius: 12px;
  /* 浅蓝灰底作为操作区底色：行本身用白底，灰化行再深一档，三层可辨 */
  background: #f2f5fa;
  box-shadow: 0 1px 5px rgba(17, 24, 39, 0.05);
  overflow: hidden;
}
.bcs-hd {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 12px;
  border-bottom: 1px solid #e1e6ef;
  background: #3355c4;
}
.bcs-hd-main { min-width: 0; }
.bcs-title { display: block; font-size: 13px; font-weight: 600; color: #fff; }
.bcs-sub {
  display: block;
  margin-top: 2px;
  font-size: 11.5px;
  color: rgba(255, 255, 255, 0.84);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bcs-sub em { margin-left: 4px; font-style: normal; color: #fff; }
.bcs-toggle {
  flex-shrink: 0;
  width: 22px;
  height: 22px;
  border: 1px solid rgba(255, 255, 255, 0.5);
  border-radius: 5px;
  background: rgba(255, 255, 255, 0.16);
  font-size: 12px;
  line-height: 1;
  color: #fff;
  cursor: pointer;
}
.bcs-toggle:hover { background: rgba(255, 255, 255, 0.28); }
.bcs-list { flex: 1; min-height: 0; overflow: hidden; padding: 0 12px; }
.bcs-ft {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 12px;
  border-top: 1px solid #eceff3;
  background: #fff;
}
.bcs-tip { font-size: 11px; color: #9ca3af; }
.bcs-save {
  padding: 5px 12px;
  border: 1px solid #da203e;
  border-radius: 6px;
  background: #da203e;
  font-family: inherit;
  font-size: 12px;
  color: #fff;
  cursor: pointer;
}
.bcs-save:hover { background: #c81c37; }
</style>