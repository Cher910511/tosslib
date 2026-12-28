<template>
  <main class="inspection-detail-page">
    <div class="inspection-detail-nav">
      <RouterLink class="inspection-link" :to="{name:backRoute,query:{user:actor.id}}">返回{{ backLabel }}</RouterLink>
      <span v-if="round">{{ round.name }} {{ round.version }} · 第 {{ round.number }} 轮治理 · {{ sourceLabel }}</span>
      <span v-else-if="snapshot">{{ snapshot.name }} {{ snapshot.version }} · {{ sourceLabel }}</span>
      <span v-if="round">治理负责人 {{ round.owner }}</span>
    </div>
    <p v-if="!snapshot" class="inspection-error">未找到对应治理快照，或当前账号无权查看。</p>
    <p v-if="error" class="inspection-error">{{ error }}</p>
    <GovScanDetailView v-if="snapshot" :inspection-snapshot="snapshot" external-baseline @baseline="baselineOpen=true" />
    <BaselineCheckDialog :visible="baselineOpen" :item="baselineDraft" :readonly="readonly" :require-scan="route.query.source === 'draft' && round?.status!=='已取消' && !!round?.scanRuns.length" preserve-saved-results :scan-ready="inspectionScanReady(round)" inspect-locally
      @update:visible="baselineOpen=$event" @save="saveBaseline" @inspect="inspectSection" />
  </main>
</template>
<script setup>
import { computed,ref } from 'vue'
import { useRoute,useRouter } from 'vue-router'
import GovScanDetailView from '../software/GovScanDetailView.vue'
import BaselineCheckDialog from './governance-latest/components/BaselineCheckDialog.vue'
import { USERS } from '../../data/orgData.js'
import { inspectionScanReady,inspections,copy,canGovern,canApprove,isInspectionAdmin,canEditRound,saveInspectionBaseline } from '../../data/inspectionStore.js'
import '../../styles/inspection.css'
const route=useRoute(),router=useRouter()
const baselineOpen=ref(false),error=ref('')
const actor=computed(()=>USERS.find(user=>user.id===route.query.user)||USERS[0])
const backRoute=computed(()=>route.query.from==='shelf'?'patch-plan':route.query.from==='approval'?'inspection-approval':'governance-inspection')
const backLabel=computed(()=>route.query.from==='shelf'?'软件出入库':route.query.from==='approval'?'更新审批':'治理巡检')
const round=computed(()=>inspections.rounds.find(round=>round.id===route.query.round))
const sourceLabel=computed(()=>({submitted:'提交审批结果',draft:'本轮治理结果',release:'历史入库结果',run:'历次扫描结果'}[route.query.source || 'draft']))
const snapshot=computed(()=>{
  const row=round.value
  if(route.query.source==='release'){
    const asset=inspections.assets[route.query.asset || row?.key]
    const permitted=isInspectionAdmin(actor.value)||canApprove(actor.value)||(canGovern(actor.value)&&inspections.rounds.some(item=>item.key===asset?.key&&item.ownerId===actor.value.id))
    return permitted ? asset?.releases.find(release=>release.id===route.query.snapshot)?.snapshot || null : null
  }
  if(!row || !(isInspectionAdmin(actor.value)||canApprove(actor.value)||(canGovern(actor.value)&&row.ownerId===actor.value.id)))return null
  if(route.query.source==='submitted')return route.query.snapshot ? row.submissions.find(submission=>submission.id===route.query.snapshot)?.snapshot || null : row.submission?.snapshot
  if(route.query.source==='run')return row.scanRuns.find(run=>run.id===route.query.snapshot)?.result || null
  return row.status==='已取消'?row.before:row.draft
})
const readonly=computed(()=>route.query.source!=='draft'||!round.value||!canEditRound(actor.value,round.value)||!['待扫描','待提交','已退回'].includes(round.value.status)||!inspectionScanReady(round.value))
const baselineDraft=computed(()=>snapshot.value?copy(snapshot.value):null)
function saveBaseline(checks){
  try {saveInspectionBaseline(round.value.id,checks,actor.value);error.value=''}
  catch(problem){error.value=problem.message}
}
function inspectSection(jump){
  baselineOpen.value=false
  router.replace({query:{...route.query,tab:jump?.tab || 'intro'}})
}
</script>
<style scoped>
.inspection-detail-nav{display:flex;gap:20px;align-items:center;flex-wrap:wrap;padding:4px 0 18px;color:#6c7b91;font-size:13px}
.inspection-detail-nav .inspection-button{margin-left:auto}
</style>