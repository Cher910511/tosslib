<template>
  <InspectionModal :open="visible" title="扫描配置" width="820px" @close="$emit('close')">
    <ScanToolCards v-model:selected="selected" v-model:config="draft" hide-checkbox />
    <template #footer>
      <button class="gov-btn" type="button" @click="$emit('close')">取消</button>
      <button class="gov-btn gov-btn--primary" type="button" @click="confirm()">保存并扫描</button>
    </template>
  </InspectionModal>
</template>
<script setup>
import { ref, watch } from 'vue'
import InspectionModal from './InspectionModal.vue'
import ScanToolCards from './ScanToolCards.vue'
import { scanTools } from '../../views/admin/governance-latest/data/scanFlow.js'
import { normalizeScanConfig } from '../../views/admin/governance-latest/data/scanEngines.js'
const props=defineProps({ visible:Boolean, config:Object })
const emit=defineEmits(['close','confirm'])
const selected=ref([]),draft=ref({})
watch(()=>props.visible, visible=>{
  if (!visible) return
  draft.value=normalizeScanConfig(props.config)
  // 不再逐项勾选：默认扫描全部可用工具（scanTools 已排除暂未接入的内容安全）。
  selected.value=scanTools.map(tool => tool.selectionKey)
}, { immediate:true })
function confirm() {
  const config=normalizeScanConfig(draft.value)
  for(const tool of scanTools) for(const output of tool.outputs)config[output]=config[tool.key]
  emit('confirm', { scanNow:true, sections:[...selected.value], config })
}
</script>
<style scoped src="../../styles/governance.css"></style>
<style scoped>
.cfg-tip{margin:0 0 14px;padding:9px 12px;border-radius:8px;background:#f3f7fd;color:#52657f;font-size:12px;line-height:1.6}
</style>
