<template>
  <main class="gov-page inspection-request-page">
    <p v-if="!allowed" class="inspection-error">仅平台管理员可提交巡检需求。</p>
    <template v-else>
      <div class="gov-content-hd">
        <div class="gov-content-info"><h2 class="gov-content-title">提交巡检需求</h2><p class="gov-content-desc request-intro">选择数据来源、治理负责人及更新范围，提交后自动启动对应扫描。</p></div>
      </div>
      <section class="gov-card request-block">
        <h3 class="request-title">1. 选择数据来源与治理负责人</h3>
        <div class="request-settings">
          <label class="request-source"><span class="request-field-label">数据来源<span class="request-required" aria-hidden="true">*</span></span><SearchSelect v-model="source" :options="sourceOptions" placeholder="请选择数据来源" aria-label="数据来源" @disabled-select="onDisabledSource" @change="error=''" /></label>
          <label class="request-owner"><span class="request-field-label">治理负责人<span class="request-required" aria-hidden="true">*</span></span><SearchSelect v-model="ownerId" :options="governorOptions" placeholder="请选择治理负责人" aria-label="治理负责人" /></label>
        </div>
        <p v-if="source" class="request-note">该来源共 {{ sourceRows.length }} 个已入库版本，作为同一批次分配给所选治理负责人；全部更新入库或取消巡检后，才能再次提交。</p>
        <p v-else class="request-note">选择需要巡检的数据来源批次，正在巡检的来源不可选择，下拉选项中可直接查看当前治理负责人</p>
        <p v-if="error" class="inspection-error" role="alert">{{ error }}</p>
      </section>
      <section class="gov-card request-block">
        <div class="request-scope-head">
          <h3 class="request-title">2. 选择需要更新的内容</h3>
          <div class="gov-content-actions"><button class="gov-link" @click="selected=scanTools.map(tool=>tool.selectionKey)">全选</button><button class="gov-link" @click="selected=[]">清空选择</button></div>
        </div>
        <p class="request-note request-scope-note">同一工具产出的结果统一更新，未勾选的内容沿用已有结果及状态。</p>
        <ScanToolCards v-model:selected="selected" v-model:config="config" />
      </section>
      <div class="gov-card request-footer">
        <span class="request-note">{{ source ? '本次巡检 '+eligible.length+' 个软件版本，更新 '+selected.length+' 项内容。' : '请选择数据来源和更新内容' }}</span>
        <button class="gov-btn gov-btn--primary" :disabled="busy || !eligible.length || sourceState.active || !selected.length || !ownerId" @click="submit">{{ busy?'正在提交…':'提交巡检并开始扫描' }}</button>
      </div>
    </template>
  </main>
</template>
<script setup>
import { computed,ref,nextTick } from 'vue'
import { useRoute,useRouter } from 'vue-router'
import SearchSelect from '../../components/common/SearchSelect.vue'
import ScanToolCards from '../../components/gov/ScanToolCards.vue'
import { SOFTWARE_SOURCES,softwareShelfRows } from '../../data/softwareShelfData.js'
import { USERS } from '../../data/orgData.js'
import { governors,isInspectionAdmin,inspectionSourceState,submitInspectionRequest } from '../../data/inspectionStore.js'
import { scanTools } from './governance-latest/data/scanFlow.js'
import { defaultScanConfig } from './governance-latest/data/governanceStore.js'
const route=useRoute(),router=useRouter()
const actor=computed(()=>USERS.find(user=>user.id===route.query.user)||USERS[0])
const allowed=computed(()=>isInspectionAdmin(actor.value))
const ownerId=ref('')
const governorOptions=computed(()=>governors.value.map(user=>({value:user.id,label:user.name})))
const source=ref(''),selected=ref([]),config=ref(defaultScanConfig()),busy=ref(false),error=ref('')
const allSourceRows=computed(()=>softwareShelfRows.value.filter(row=>row.dataSource===source.value))
const sourceRows=computed(()=>allSourceRows.value.filter(row=>(row.shelfStatus || '已入库')==='已入库'))
const sourceState=computed(()=>inspectionSourceState(source.value,allSourceRows.value))
const eligible=computed(()=>sourceState.value.active?[]:sourceRows.value)
const sourceOptions=computed(()=>SOFTWARE_SOURCES.map(value=>{
  const rows=softwareShelfRows.value.filter(row=>row.dataSource===value)
  const state=inspectionSourceState(value,rows)
  return {value,label:value,tag:state.active?'巡检中':'',disabled:state.active,
    description:state.active?'治理负责人：'+state.owner:'',
    title:state.active?'该数据来源正在巡检，治理负责人：'+state.owner+'。全部更新入库或取消巡检后方可再次提交。':''}
}))
function onDisabledSource(option){source.value='';error.value=option.title}
async function submit(){
  if(busy.value)return
  busy.value=true;error.value=''
  await nextTick()
  await new Promise(resolve=>requestAnimationFrame(resolve))
  try{
    const request=submitInspectionRequest(allSourceRows.value,selected.value,config.value,actor.value,source.value,ownerId.value)
    await router.push({name:'governance-inspection',query:{request:request.id,user:actor.value.id}})
  }catch(problem){error.value=problem.message}
  finally{busy.value=false}
}
</script>
<style scoped src="../../styles/governance.css"></style>
<style scoped>
.request-intro{margin:6px 0 0;line-height:1.7;color:#6b7280}
.request-block{padding:20px 24px;margin-bottom:16px}
.request-title{font-size:14px;font-weight:600;color:#374151;margin:0 0 20px}
.request-settings{display:grid;grid-template-columns:repeat(2,minmax(0,400px));gap:24px 32px}
.request-source,.request-owner{display:grid;grid-template-columns:90px minmax(0,1fr);align-items:center;gap:12px;min-width:0}
.request-field-label{font-size:13px;color:#374151;white-space:nowrap}
.request-required{color:#ef4444;margin-left:4px}
.request-note{font-size:13px;color:#6b7280;line-height:1.7;margin:16px 0 0}
.request-scope-head{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:0}
.request-scope-head .request-title{margin:0}
.request-scope-head .gov-content-actions{gap:16px}
.request-scope-note{margin:6px 0 16px}
.request-footer{padding:16px 24px;display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
.request-footer .request-note{margin:0}
.request-footer .gov-btn{min-height:34px;white-space:nowrap}
.request-block :deep(.cfg-group-head){grid-template-columns:minmax(0,1fr) 240px}
.request-block :deep(.cfg-inline-row){grid-template-columns:140px minmax(0,1fr) 240px}
@media(max-width:900px){
  .request-settings{grid-template-columns:1fr}
  .request-source,.request-owner{max-width:520px}
}
@media(max-width:620px){
  .request-block{padding:16px}.request-footer{padding:16px}
  .request-source,.request-owner{grid-template-columns:1fr;gap:6px}
  .request-block :deep(.cfg-group-head){grid-template-columns:1fr;gap:8px}
  .request-block :deep(.cfg-inline-row){grid-template-columns:1fr}
  .request-block :deep(.cfg-inline-row .ss){grid-column:auto}
  .request-footer{align-items:stretch;flex-direction:column}
}
</style>
