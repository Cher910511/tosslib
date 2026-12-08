<template>
  <aside class="bcs">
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
      class="bcs-list"
      :item="item"
      :highlight-id="highlightId"
      @select="(id) => emit('select', id)"
      @saved="(it) => emit('saved', it)"
    />

    <footer class="bcs-ft">
      <span class="bcs-tip">选择即保存 · 14 项全部合格后可提交入库</span>
    </footer>
  </aside>
</template>

<script setup>
import BaselineCheckList from './BaselineCheckList.vue'

defineProps({
  item: { type: Object, default: null },
  highlightId: { type: String, default: '' },
})
const emit = defineEmits(['toggle', 'select', 'saved'])
</script>

<style scoped>
.bcs {
  display: flex;
  flex-direction: column;
  width: 340px;
  flex-shrink: 0;
  /* 高度由外层 grid 拉伸决定（与左侧同高），自身不再限制高度 */
  min-height: 0;
  border: 1px solid #eef0f3;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 2px 10px rgba(17, 24, 39, 0.04);
  overflow: hidden;
}
.bcs-hd {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 12px;
  border-bottom: 1px solid #f0f2f4;
  background: #fcfcfd;
}
.bcs-hd-main { min-width: 0; }
.bcs-title { display: block; font-size: 13px; font-weight: 600; color: #111827; }
.bcs-sub {
  display: block;
  margin-top: 2px;
  font-size: 11.5px;
  color: #6b7280;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bcs-sub em { margin-left: 4px; font-style: normal; color: #2563eb; }
.bcs-toggle {
  flex-shrink: 0;
  width: 22px;
  height: 22px;
  border: 1px solid #e5e7eb;
  border-radius: 5px;
  background: #fff;
  font-size: 12px;
  line-height: 1;
  color: #6b7280;
  cursor: pointer;
}
.bcs-toggle:hover { background: #f3f4f6; }
.bcs-list { flex: 1; min-height: 0; padding: 0 12px; }
.bcs-ft {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 12px;
  border-top: 1px solid #f0f2f4;
  background: #fcfcfd;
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