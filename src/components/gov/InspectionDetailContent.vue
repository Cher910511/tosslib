<template>
  <div class="inspection-page">
    <div v-if="tab==='intro'" class="inspection-detail-grid">
      <section class="inspection-card">
        <h2>{{ snapshot.name }}</h2><p>{{ snapshot.desc || '当前软件版本的治理与扫描结果。' }}</p>
        <table class="inspection-table"><tbody>
          <tr v-for="field in introFields" :key="field.key"><th>{{ field.label }}</th><td class="wrap">{{ snapshot[field.key] ?? '—' }}</td></tr>
        </tbody></table>
      </section>
      <section class="inspection-card">
        <h2>本次治理结果</h2>
        <div class="inspection-section-list" style="margin-top:16px">
          <div v-for="step in flowStepsOf(snapshot)" :key="step.key">
            <strong>{{ step.label }}</strong><span class="inspection-status" style="margin-left:10px">{{ stateText(step.status) }}</span>
            <p>{{ step.data }}</p>
          </div>
        </div>
      </section>
    </div>
    <template v-else>
      <section v-for="row in visibleRows" :key="row.key" class="inspection-card">
        <header class="inspection-toolbar">
          <h2>{{ row.label }}</h2>
          <span class="inspection-muted">{{ snapshot.modules?.[row.key]?.at || '历史数据' }}</span>
        </header>
        <p>{{ snapshot.modules?.[row.key]?.summary || fallback(row.key) }}</p>
        <table class="inspection-table">
          <thead><tr><th>结果内容</th><th>扫描工具</th><th>结果生成时间</th></tr></thead>
          <tbody><tr><td class="wrap">{{ row.fields }}</td><td>{{ snapshot.modules?.[row.key]?.engine || '历史记录未提供' }}</td><td>{{ snapshot.modules?.[row.key]?.at || '—' }}</td></tr></tbody>
        </table>
        <table v-if="row.key==='license'" class="inspection-table" style="margin-top:16px">
          <thead><tr><th>许可证名称</th><th>是否主许可证</th></tr></thead>
          <tbody><tr><td>{{ snapshot.license || '—' }}</td><td>主许可证</td></tr></tbody>
        </table>
      </section>
    </template>
  </div>
</template>
<script setup>
import { computed } from 'vue'
import { scanSections,flowStepsOf } from '../../views/admin/governance-latest/data/scanFlow.js'
const props=defineProps({snapshot:{type:Object,required:true},tab:String})
const introFields=[
  {key:'version',label:'软件版本'},{key:'lang',label:'主语言'},{key:'developer',label:'开发商'},
  {key:'license',label:'主许可证'},{key:'repoUrl',label:'源码仓库'},{key:'codeSize',label:'代码量（KL）'},
  {key:'vulnCount',label:'漏洞数'},{key:'eolDate',label:'社区 EOL 日期'},
]
const visibleRows=computed(()=>{
  const keys={deps:['sbom'],vuln:['vuln'],malware:['malware'],sbom:['sbom'],license:['license'],contrib:['contributors','codesize','eol']}[props.tab] || []
  return scanSections.flatMap(s=>s.rows).filter(row=>keys.includes(row.key))
})
function fallback(key) {
  if(key==='vuln')return '当前版本漏洞数 '+(props.snapshot.vulnCount ?? '—')
  if(key==='license')return '当前版本主许可证 '+(props.snapshot.license || '—')
  return '当前快照未保存该模块的明细结果。'
}
function stateText(state){return {ok:'成功',run:'扫描中',fail:'失败',partial:'部分完成',idle:'待扫描'}[state]}
</script>
<style scoped>
.inspection-detail-grid{display:grid;grid-template-columns:minmax(0,2fr) minmax(280px,1fr);gap:18px}
@media(max-width:850px){.inspection-detail-grid{grid-template-columns:1fr}}
</style>