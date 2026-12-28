<template>
  <InspectionModal :open="!!snapshot" :title="title || '治理结果'" width="1000px" @close="$emit('close')">
    <template v-if="snapshot">
      <div class="inspection-detail-meta">
        <div><span>软件名称</span>{{ snapshot.name }}</div><div><span>软件版本</span>{{ snapshot.version }}</div>
        <div><span>基线核查</span>{{ stats.pass }} / {{ stats.total }} 项合格
          <button class="inspection-link" style="margin-left:10px" @click="baselineOpen=true">查看判定</button>
        </div>
        <div><span>主许可证</span>{{ snapshot.license || '—' }}</div>
        <div><span>漏洞数</span>{{ snapshot.vulnCount ?? '—' }}</div>
        <div><span>代码量（KL）</span>{{ snapshot.codeSize == null ? '—' : Number(snapshot.codeSize).toFixed(1) }}</div>
      </div>
      <div class="inspection-tabs">
        <button v-for="section in scanSections" :key="section.key" :class="{active:tab===section.key}" @click="tab=section.key">{{ section.label }}</button>
      </div>
      <div class="inspection-section-list">
        <article v-for="row in section.rows" :key="row.key" class="inspection-section-result">
          <h3>{{ row.label }}</h3>
          <div class="inspection-muted">{{ row.fields }}</div>
          <template v-if="snapshot.modules?.[row.key]">
            <p>{{ snapshot.modules[row.key].summary }}</p>
            <div class="inspection-detail-meta" style="margin:12px 0 0">
              <div><span>扫描工具</span>{{ snapshot.modules[row.key].engine }}</div>
              <div><span>扫描完成时间</span>{{ snapshot.modules[row.key].at }}</div>
            </div>
          </template>
          <p v-else class="inspection-muted">本次保存的数据未包含该模块明细。</p>
        </article>
      </div>
      <div v-if="reference" class="inspection-card" style="margin-top:18px">
        <h2>与本轮开始前对照</h2>
        <table class="inspection-table"><thead><tr><th>字段</th><th>本轮开始前</th><th>本次结果</th></tr></thead>
          <tbody><tr v-for="field in comparisonFields" :key="field.key"><td>{{ field.label }}</td><td>{{ reference[field.key] ?? '—' }}</td><td>{{ snapshot[field.key] ?? '—' }}</td></tr></tbody>
        </table>
      </div>
      <BaselineCheckDialog :visible="baselineOpen" :item="baselineCopy" readonly inspect-locally @inspect="inspectSection" @update:visible="baselineOpen=$event" />
    </template>
  </InspectionModal>
</template>
<script setup>
import { ref,computed,watch } from 'vue'
import InspectionModal from './InspectionModal.vue'
import BaselineCheckDialog from '../../views/admin/governance-latest/components/BaselineCheckDialog.vue'
import { scanSections } from '../../views/admin/governance-latest/data/scanFlow.js'
import { baselineStats } from '../../views/admin/governance-latest/data/governanceStore.js'
import { copy } from '../../data/inspectionStore.js'
const props=defineProps({snapshot:Object,title:String,reference:Object,initialTab:String})
defineEmits(['close'])
const tab=ref('profile'),baselineOpen=ref(false)
const baselineCopy=computed(()=>props.snapshot ? copy(props.snapshot) : null)
const stats=computed(()=>props.snapshot ? baselineStats(copy(props.snapshot)) : {})
const section=computed(()=>scanSections.find(section=>section.key===tab.value))
const comparisonFields=[{key:'license',label:'主许可证'},{key:'vulnCount',label:'漏洞数'},{key:'codeSize',label:'代码量（KL）'}]
function inspectSection(jump) {
  baselineOpen.value=false
  tab.value=({vuln:'composition',license:'composition',malware:'tech',intro:'profile'})[jump?.tab] || 'profile'
}
watch(()=>props.snapshot,()=>{tab.value=props.initialTab || 'profile';baselineOpen.value=false})
</script>