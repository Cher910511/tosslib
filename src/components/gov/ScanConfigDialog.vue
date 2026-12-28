<template>
  <InspectionModal :open="visible" title="扫描配置" width="820px" @close="$emit('close')">
    <div class="cfg-toolbar"><span>已选 <b>{{ selected.length }}</b> 项扫描工具，仅更新所选工具对应的结果</span>
      <button type="button" @click="selected = scanTools.map(tool => tool.selectionKey)">全选</button>
      <button type="button" @click="selected = []">清空选择</button>
    </div>
    <ScanToolCards v-model:selected="selected" v-model:config="draft" />
    <template #footer>
      <button class="gov-btn" type="button" @click="$emit('close')">取消</button>
      <button class="gov-btn gov-btn--primary" type="button" :disabled="!selected.length" @click="confirm()">保存并扫描<span v-if="selected.length">（{{ selected.length }}）</span></button>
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
  selected.value=[]
}, { immediate:true })
function confirm() {
  if(!selected.value.length)return
  const config=normalizeScanConfig(draft.value)
  for(const tool of scanTools) for(const output of tool.outputs)config[output]=config[tool.key]
  emit('confirm', { scanNow:true, sections:[...selected.value], config })
}
</script>
<style scoped src="../../styles/governance.css"></style>
<style scoped>
.cfg-toolbar{display:flex;align-items:center;gap:16px;margin-bottom:16px;font-size:13px;color:#657287}
.cfg-toolbar span{margin-right:auto}.cfg-toolbar b,.cfg-toolbar button{color:var(--btn-bg,#075bd8)}
.cfg-toolbar button{border:0;background:none;padding:0;cursor:pointer;font:inherit;white-space:nowrap}
</style>
