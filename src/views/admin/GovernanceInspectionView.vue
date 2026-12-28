<template>
  <main class="gov-page">
    <p v-if="!allowed" class="inspection-error">当前账号无权查看此页面。</p>
    <template v-else>
      <div class="gov-kpi" :class="{'gov-kpi--worklist':!approval}">
        <div v-for="(item,index) in kpis" :key="item.label" class="gov-kpi-item" :class="['','gov-kpi-item--warn','gov-kpi-item--blue','gov-kpi-item--purple','gov-kpi-item--green','gov-kpi-item--ok'][index]">
          <span class="gov-kpi-num">{{ item.count }}</span><span class="gov-kpi-label">{{ item.label }}</span>
        </div>
      </div>
      <div v-if="requestContext" class="gov-select-all-hint">
        <span>本次巡检需求：{{ requestContext.source }} · {{ requestContext.count }} 个软件版本 · 提交人：{{ requestContext.by }} · 治理负责人：{{ requestContext.owner }}<br>需求更新内容：{{ scopeCategoryText(requestContext.sections) }}</span>
        <RouterLink class="gov-link" :to="{name:'governance-inspection',query:{user:actor.id}}">查看全部巡检</RouterLink>
      </div>
      <div class="gov-content">
        <div class="gov-content-hd">
          <div class="gov-content-info"><h2 class="gov-content-title">{{ approval?'更新审批':'治理巡检' }}</h2></div>
          <div class="gov-content-actions">
            <button v-if="!approval" class="gov-btn" @click="submittedOpen=true">提交记录<span v-if="submittedPendingCount">（{{ submittedPendingCount }} 待审批）</span></button>
            <RouterLink v-if="approval" class="gov-btn" :to="{name:'governance-inspection',query:{user:actor.id}}">治理巡检</RouterLink>
            <template v-if="!approval && governor">
              <button class="gov-btn" :disabled="!cancellableSelected" @click="openAction('cancel',selected)">取消巡检</button>
              <button class="gov-btn" :disabled="!editableSelected" @click="openScan(selected)">批量配置扫描</button>
              <button class="gov-btn gov-btn--primary" :disabled="!submittableSelected" @click="openAction('submit',selected)">提交更新审批</button>
            </template>
            <template v-if="approval && reviewer">
              <button class="gov-btn gov-btn--primary" :disabled="!pendingSelected" @click="openAction('approve',selected)">批量通过更新</button>
              <button class="gov-btn" :disabled="!pendingSelected" @click="openAction('return',selected)">批量退回治理</button>
            </template>
          </div>
        </div>
        <div class="gov-filter-bar">
          <div class="gov-filter-field"><label class="gov-filter-label">软件名称</label><input v-model.trim="query" class="gov-filter-input" placeholder="请输入软件名称"></div>
          <div class="gov-filter-field"><label class="gov-filter-label">软件版本</label><input v-model.trim="versionQuery" class="gov-filter-input" placeholder="请输入软件版本"></div>
          <div class="gov-filter-field"><label class="gov-filter-label">巡检状态</label><SearchSelect v-model="status" :options="states" all-label="全部状态" /></div>
          <div v-if="admin || approval" class="gov-filter-field"><label class="gov-filter-label">治理负责人</label><SearchSelect v-model="ownerFilter" :options="ownerOptions" all-label="全部负责人" /></div>
          <button class="gov-btn" @click="resetFilters">重置</button>
        </div>
        <div class="gov-select-all-hint">
          <label class="gov-select-all-label"><input type="checkbox" :checked="allSelected" :indeterminate="someSelected" @change="togglePage($event.target.checked)">全选当前页 {{ paginated.length }} 条</label>
          <span v-if="selected.length" class="gov-select-all-count">已选 {{ selected.length }} 项</span>
        </div>
        <div class="gov-card">
          <div class="gov-table-wrap">
            <table class="gov-table">
              <thead><tr>
                <th class="col-chk"><input type="checkbox" :checked="allSelected" :indeterminate="someSelected" aria-label="全选当前页" @change="togglePage($event.target.checked)"></th>
                <th>名称</th><th>版本</th><th>巡检状态</th><th>主语言</th><th>开源许可证</th><th>基线指标</th>
                <th>{{ approval?'提交时间':'扫描时间' }}</th><th>治理负责人</th><th>需求更新内容</th>
                <th v-for="section in flowSections" :key="section.key">{{ section.label }}</th><th class="col-op">操作</th>
              </tr></thead>
              <tbody>
                <template v-for="round in paginated" :key="round.id">
                  <GovernanceResultRow :item="dataOf(round)" :flow-item="roundFlow(round)" :selected="selected.includes(round.id)"
                    :time="approval?round.submission?.at:round.scanRuns.at(-1)?.finishedAt || round.scanRuns.at(-1)?.at"
                    :baseline-label="baselineDisplayReady(round) ? '' : '待核查'"
                    :baseline-tone="baselineDisplayReady(round) ? '' : 'gov-score-empty'"
                    :baseline-hint="!round.scanRuns.length ? '沿用上次入库的基线核查结果' : inspectionScanReady(round) ? '' : '请先完成本轮扫描，再进行基线核查'"
                    @select="toggleRound(round.id,$event)" @version="result(round)" @baseline="openBaseline(round)">
                    <template #extra><td>{{ round.owner }}</td><td class="request-scope-cell" :title="requestedScopeOf(round)">{{ requestedScopeOf(round) }}</td></template>
                    <template #identity><td><span class="gov-badge" :class="roundTone(round.status)" :title="round.review?.opinion || round.note">{{ round.status }}</span></td></template>
                    <template #actions>
                      <button v-if="!approval && editable(round)" class="gov-link-sub" @click="openScan([round.id])">扫描</button>
                      <span v-if="!approval && editable(round)" class="gov-sep">|</span>
                      <button class="gov-link-sub" @click="historyRow={name:round.name,version:round.version}">历史</button>
                      <template v-if="!approval && editable(round)">
                        <span class="gov-sep">|</span><button class="gov-link-sub" :disabled="!canSubmit(round)" @click="openAction('submit',[round.id])">提交审批</button>
                      </template>
                      <template v-if="approval && round.status==='待审批' && reviewer">
                        <span class="gov-sep">|</span><button class="gov-link-sub" @click="openAction('approve',[round.id])">通过更新</button>
                        <span class="gov-sep">|</span><button class="gov-link-sub" @click="openAction('return',[round.id])">退回治理</button>
                      </template>
                      <template v-if="!approval && cancellable(round)">
                        <span class="gov-sep">|</span><button class="gov-link-sub gov-link-sub--danger" @click="openAction('cancel',[round.id])">取消</button>
                      </template>
                      <span class="gov-sep">|</span><button class="gov-link-sub" @click="expanded=expanded===round.id?'':round.id">{{ expanded===round.id?'▾':'▸' }}</button>
                    </template>
                  </GovernanceResultRow>
                  <tr v-if="expanded===round.id" class="gov-scan-detail-row"><td :colspan="11+flowSections.length" style="padding:12px 40px">
                    <GovernanceScanFlow :item="roundFlow(round)" />
                  </td></tr>
                </template>
                <tr v-if="!paginated.length"><td :colspan="11+flowSections.length" class="gov-empty">{{ approval?'暂无符合条件的更新申请':'暂无待处理的巡检任务' }}</td></tr>
              </tbody>
            </table>
          </div>
          <div class="gov-pagination">
            <span class="gov-page-info">共 {{ filtered.length }} 条</span>
            <div class="gov-page-controls">
              <button class="gov-page-btn" aria-label="上一页" :disabled="page===1" @click="page--">‹</button>
              <button v-for="number in displayPages" :key="number" class="gov-page-btn" :class="{'is-active':number===page}" @click="page=number">{{ number }}</button>
              <button class="gov-page-btn" aria-label="下一页" :disabled="page===pages" @click="page++">›</button>
              <SearchSelect v-model="pageSize" style="width:110px;margin-left:12px" :options="pageSizes" small />
            </div>
          </div>
        </div>
      </div>
    </template>
    <ScanConfigDialog :visible="!!scanIds.length" :config="scanFirst?.draft.scanConfig"
      @close="scanIds=[]" @confirm="confirmScan" />
    <InspectionModal :open="!!action" :title="actionTitle" @close="action=null">
      <p class="inspection-notice">本次处理 {{ action?.ids.length || 0 }} 个软件版本。</p>
      <p v-if="action?.type==='approve'">审批通过后，本轮重扫模块更新为当前入库结果，历史入库数据继续保留。</p>
      <p v-if="action?.type==='return'">退回后由治理负责人补充处理，再次提交更新审批。</p>
      <div class="inspection-form">
        <label>{{ action?.type==='submit'?'本次更新说明（选填）':'处理意见（必填）' }}
          <textarea v-model="opinion" rows="4" maxlength="500" placeholder="填写本次处理说明" />
        </label>
      </div>
      <p v-if="actionError" class="inspection-error" role="alert">{{ actionError }}</p>
      <template #footer>
        <button class="inspection-button" @click="action=null">取消</button>
        <button class="inspection-button primary" :disabled="action?.type!=='submit' && !opinion.trim()" @click="confirmAction">确认{{ actionVerb }}</button>
      </template>
    </InspectionModal>
    <BaselineCheckDialog :visible="!!baselineRound" :item="baselineDraft" :readonly="baselineReadonly" :require-scan="baselineRound?.status!=='已取消' && !!baselineRound?.scanRuns.length" preserve-saved-results :scan-ready="!!baselineRound && inspectionScanReady(baselineRound)" inspect-locally @inspect="inspectResultSection"
      @update:visible="!$event && (baselineRound=null)" @save="saveBaseline" />
    <InspectionModal :open="submittedOpen && !approval" title="提交记录" width="1180px" @close="submittedOpen=false">
      <div class="submission-records">
        <p class="inspection-notice">查看已提交更新审批的处理结果。退回的数据会重新进入治理巡检列表，审批通过后更新库内数据。</p>
        <div class="gov-filter-bar">
          <div class="gov-filter-field"><label class="gov-filter-label">软件名称</label><input v-model.trim="submittedQuery" class="gov-filter-input" placeholder="请输入软件名称"></div>
          <div class="gov-filter-field"><label class="gov-filter-label">软件版本</label><input v-model.trim="submittedVersion" class="gov-filter-input" placeholder="请输入软件版本"></div>
          <div class="gov-filter-field"><label class="gov-filter-label">审批状态</label><SearchSelect v-model="submittedStatus" :options="['待审批','已通过','已退回']" all-label="全部状态" /></div>
          <button class="gov-btn" @click="submittedQuery='';submittedVersion='';submittedStatus=''">重置</button>
        </div>
        <div class="gov-table-wrap">
          <table class="gov-table">
            <thead><tr><th>名称</th><th>版本</th><th>更新内容</th><th>提交人</th><th>提交时间</th><th>审批状态</th><th>审批人</th><th>审批时间</th><th>审批意见</th><th>操作</th></tr></thead>
            <tbody>
              <tr v-for="record in submittedPageRows" :key="record.submission.id">
                <td>{{ record.name }}</td><td><button class="gov-link-sub" @click="submittedDetail(record)">{{ record.version }}</button></td>
                <td class="request-scope-cell">{{ scopeCategoryText(record.submission.sections) }}</td>
                <td>{{ record.submission.by }}</td><td>{{ record.submission.at }}</td>
                <td><span class="gov-badge" :class="record.approvalStatus==='已通过'?'badge--ok':record.approvalStatus==='已退回'?'badge--fail':'badge--warn'">{{ record.approvalStatus }}</span></td>
                <td>{{ record.submission.review?.by || '—' }}</td><td>{{ record.submission.review?.at || '—' }}</td>
                <td class="request-scope-cell">{{ record.submission.review?.opinion || '等待审核人员处理' }}</td>
                <td><button class="gov-link-sub submission-detail-link" @click="submittedDetail(record)">查看详情</button></td>
              </tr>
              <tr v-if="!submittedFiltered.length"><td colspan="10" class="gov-empty">暂无符合条件的提交记录</td></tr>
            </tbody>
          </table>
        </div>
        <div class="gov-pagination">
          <span class="gov-page-info">共 {{ submittedFiltered.length }} 条</span>
          <div class="gov-page-controls"><button class="gov-page-btn" aria-label="提交记录上一页" :disabled="submittedPage===1" @click="submittedPage--">‹</button><span class="gov-page-info">{{ submittedPage }} / {{ submittedPages }}</span><button class="gov-page-btn" aria-label="提交记录下一页" :disabled="submittedPage===submittedPages" @click="submittedPage++">›</button></div>
        </div>
      </div>
      <template #footer><button class="inspection-button" @click="submittedOpen=false">关闭</button></template>
    </InspectionModal>
    <InspectionHistoryDialog :row="historyRow" @close="historyRow=null" />
  </main>
</template>
<script setup>
import { computed,ref,watch } from 'vue'
import { useRoute,useRouter } from 'vue-router'
import SearchSelect from '../../components/common/SearchSelect.vue'
import ScanConfigDialog from '../../components/gov/ScanConfigDialog.vue'
import InspectionModal from '../../components/gov/InspectionModal.vue'
import GovernanceResultRow from '../../components/gov/GovernanceResultRow.vue'
import GovernanceScanFlow from '../../components/gov/GovernanceScanFlow.vue'
import InspectionHistoryDialog from '../../components/gov/InspectionHistoryDialog.vue'
import BaselineCheckDialog from './governance-latest/components/BaselineCheckDialog.vue'
import { USERS } from '../../data/orgData.js'
import {
  inspectionScanReady,inspections,copy,isInspectionAdmin,canGovern,canApprove,canEditRound,
  scanInspections,submitInspections,reviewInspections,saveInspectionBaseline,cancelInspection,
} from '../../data/inspectionStore.js'
import { scopeCategoryText,scopeText,flowSections,scanSections,scanTools } from './governance-latest/data/scanFlow.js'
import { isBaselinePassed } from './governance-latest/data/governanceStore.js'
import '../../styles/inspection.css'
const props=defineProps({approval:Boolean})
const route=useRoute(),router=useRouter()
const actor=computed(()=>USERS.find(user=>user.id===route.query.user)||USERS[0])
const admin=computed(()=>isInspectionAdmin(actor.value))
const governor=computed(()=>canGovern(actor.value))
const reviewer=computed(()=>canApprove(actor.value))
const allowed=computed(()=>props.approval?reviewer.value:governor.value||reviewer.value)
const requestContext=computed(()=>inspections.requests?.find(request=>request.id===route.query.request))
const requestById=computed(()=>new Map((inspections.requests || []).map(request=>[request.id,request])))
function requestedScopeOf(round){
  const sections=round.requestedSections || requestById.value.get(round.requestId)?.sections
  return sections?.length ? scopeCategoryText(sections) : '—'
}
const rows=computed(()=>inspections.rounds.filter(round=>{
  if(route.query.request && round.requestId!==route.query.request)return false
  if(props.approval)return !!round.submission
  if(!['待扫描','扫描中','待提交','已退回'].includes(round.status))return false
  return admin.value || reviewer.value || round.ownerId===actor.value.id
}))
// 提交记录与待处理列表独立，使用提交时保存的快照和审批结果。
const submittedOpen=ref(false),submittedQuery=ref(''),submittedVersion=ref(''),submittedStatus=ref(''),submittedPage=ref(1)
const submittedRecords=computed(()=>inspections.rounds.filter(round=>round.submission
  && (!route.query.request || round.requestId===route.query.request)
  && (admin.value || reviewer.value || round.ownerId===actor.value.id))
  .flatMap(round=>(round.submissions?.length?round.submissions:[round.submission]).map(submission=>({...round,submission,approvalStatus:submission.review?(submission.review.approved?'已通过':'已退回'):'待审批'})))
  .sort((a,b)=>b.submission.at.localeCompare(a.submission.at)))
const submittedPendingCount=computed(()=>submittedRecords.value.filter(record=>record.approvalStatus==='待审批').length)
const submittedFiltered=computed(()=>submittedRecords.value.filter(record=>
  (!submittedQuery.value || record.name.toLowerCase().includes(submittedQuery.value.toLowerCase()))
  && (!submittedVersion.value || record.version.toLowerCase().includes(submittedVersion.value.toLowerCase()))
  && (!submittedStatus.value || record.approvalStatus===submittedStatus.value)))
const submittedPages=computed(()=>Math.max(1,Math.ceil(submittedFiltered.value.length/10)))
const submittedPageRows=computed(()=>submittedFiltered.value.slice((submittedPage.value-1)*10,submittedPage.value*10))
watch([submittedQuery,submittedVersion,submittedStatus,submittedOpen,()=>actor.value.id],()=>{submittedPage.value=1})
watch(submittedPages,count=>{if(submittedPage.value>count)submittedPage.value=count})
function submittedDetail(round){router.push({name:'inspection-software-detail',query:{round:round.id,source:'submitted',snapshot:round.submission.id,from:'inspection',user:actor.value.id,tab:'intro'}})}
const states=computed(()=>props.approval?['待审批','已更新','已退回']:['待扫描','扫描中','待提交','已退回'])
const query=ref(''),versionQuery=ref(''),status=ref(props.approval?'待审批':''),ownerFilter=ref(''),page=ref(1),pageSize=ref(10),selected=ref([])
const pageSizes=[10,20,50].map(value=>({value,label:value+'条/页'}))
const filtered=computed(()=>rows.value.filter(round=>(!query.value || round.name.toLowerCase().includes(query.value.toLowerCase()))
  && (!versionQuery.value || round.version.toLowerCase().includes(versionQuery.value.toLowerCase()))
  && (!status.value || round.status===status.value) && (!ownerFilter.value || round.ownerId===ownerFilter.value)))
const ownerOptions=computed(()=>[...new Map(rows.value.map(round=>[round.ownerId,{value:round.ownerId,label:round.owner}])).values()])
const displayPages=computed(()=>{
  const start=Math.min(Math.max(1,page.value-2),Math.max(1,pages.value-4))
  return Array.from({length:Math.min(5,pages.value)},(_,index)=>start+index)
})
const pages=computed(()=>Math.max(1,Math.ceil(filtered.value.length/pageSize.value)))
const paginated=computed(()=>filtered.value.slice((page.value-1)*pageSize.value,page.value*pageSize.value))
const kpis=computed(()=>[
  {label:'总计',count:rows.value.length},
  ...(props.approval?['待扫描','待提交','待审批','已退回','已更新']:['待扫描','扫描中','待提交','已退回']).map(label=>({label,count:rows.value.filter(r=>r.status===label).length})),
])
const selectedRows=computed(()=>rows.value.filter(round=>selected.value.includes(round.id)))
const editableState=round=>['待扫描','待提交','已退回'].includes(round.status)
const editable=round=>editableState(round)&&canEditRound(actor.value,round)
const cancellable=round=>canEditRound(actor.value,round)&&['待扫描','扫描中','待提交','已退回'].includes(round.status)
const cancellableSelected=computed(()=>selectedRows.value.some(cancellable))
const canSubmit=round=>editable(round)&&inspectionScanReady(round)&&round.updatedSections.length>0&&isBaselinePassed(round.draft)
const editableSelected=computed(()=>selectedRows.value.some(editable))
const submittableSelected=computed(()=>selectedRows.value.some(canSubmit))
const pendingSelected=computed(()=>selectedRows.value.some(r=>r.status==='待审批'))
const allSelected=computed(()=>paginated.value.length>0&&paginated.value.every(r=>selected.value.includes(r.id)))
const someSelected=computed(()=>!allSelected.value&&paginated.value.some(r=>selected.value.includes(r.id)))
function togglePage(checked){selected.value=checked?[...new Set([...selected.value,...paginated.value.map(r=>r.id)])]:selected.value.filter(id=>!paginated.value.some(r=>r.id===id))}
function resetFilters(){query.value='';versionQuery.value='';status.value='';ownerFilter.value=''}
function roundFlow(round) { return dataOf(round) }
function baselineDisplayReady(round){return round.status==='已取消' || !round.scanRuns.length || inspectionScanReady(round)}
function dataOf(round){if(round.status==='已取消')return round.before;return props.approval?round.submission?.snapshot || round.draft:round.draft}
const expanded=ref('')
watch(rows,items=>{
  const visible=new Set(items.map(item=>item.id))
  selected.value=selected.value.filter(id=>visible.has(id))
  if(!visible.has(expanded.value))expanded.value=''
})
watch([query,versionQuery,status,ownerFilter,pageSize,()=>props.approval,()=>actor.value.id],()=>{page.value=1;selected.value=[]})
watch(()=>props.approval,()=>{status.value=props.approval?'待审批':'';expanded.value=''})
watch(pages,count=>{if(page.value>count)page.value=count})
const scanIds=ref([])
const scanFirst=computed(()=>inspections.rounds.find(r=>r.id===scanIds.value[0]))
function eligibleRoundIds(ids,predicate) {
  return inspections.rounds.filter(round=>ids.includes(round.id)&&predicate(round)).map(round=>round.id)
}
function openScan(ids){scanIds.value=eligibleRoundIds(ids,editable)}
function confirmScan(payload){
  try {
    const eligible=eligibleRoundIds(scanIds.value,editable)
    if(!eligible.length)throw new Error('选中任务中没有符合扫描条件的数据。')
    scanInspections(eligible,payload.sections,payload.config,actor.value)
    expanded.value=eligible[0]
    scanIds.value=[]
    selected.value=[]
  } catch(e){window.alert(e.message)}
}
const action=ref(null),opinion=ref(''),actionError=ref('')
const actionVerb=computed(()=>({submit:'提交',approve:'通过更新',return:'退回',cancel:'取消巡检'}[action.value?.type] || '处理'))
const actionTitle=computed(()=>({submit:'提交更新审批',approve:'通过更新入库',return:'退回治理',cancel:'取消巡检'}[action.value?.type] || '处理'))
function actionEligibleIds(type,ids) {
  if(type==='submit')return eligibleRoundIds(ids,canSubmit)
  if(type==='cancel')return eligibleRoundIds(ids,cancellable)
  return reviewer.value?eligibleRoundIds(ids,round=>round.status==='待审批'):[]
}
function openAction(type,ids){
  const eligible=actionEligibleIds(type,ids)
  if(!eligible.length)return
  action.value={type,ids:eligible}
  opinion.value=''
  actionError.value=''
}
function confirmAction(){
  try {
    const type=action.value.type
    const ids=actionEligibleIds(type,action.value.ids)
    if(!ids.length)throw new Error('选中任务的状态已变化，暂无符合条件的数据。')
    if(type==='submit')submitInspections(ids,opinion.value,actor.value)
    else if(type==='cancel')ids.forEach(id=>cancelInspection(id,actor.value,opinion.value))
    else reviewInspections(ids,type==='approve',opinion.value,actor.value)
    selected.value=[]
    action.value=null
  }catch(e){actionError.value=e.message}
}
const baselineRound=ref(null),baselineDraft=ref(null),baselineReadonly=ref(true)
function openBaseline(round){
  baselineReadonly.value=props.approval || !editable(round) || !inspectionScanReady(round)
  baselineDraft.value=copy(dataOf(round))
  baselineRound.value=round
}
function saveBaseline(checks){
  try {saveInspectionBaseline(baselineRound.value.id,checks,actor.value)}
  catch(e){window.alert(e.message)}
  baselineRound.value=null
}
const historyRow=ref(null)
function inspectResultSection(jump) {
  const round=baselineRound.value
  baselineRound.value=null
  result(round,jump?.tab || 'intro')
}
function result(round, tab='intro') {
  router.push({name:'inspection-software-detail',query:{
    round:round.id,source:props.approval?'submitted':'draft',
    from:props.approval?'approval':'inspection',user:actor.value.id,tab,
  }})
}
function toggleRound(id,checked){
  selected.value=checked?[...new Set([...selected.value,id])]:selected.value.filter(key=>key!==id)
}
function roundTone(state){
  if(state==='已更新')return 'badge--ok'
  if(state==='已退回')return 'badge--fail'
  if(state==='待审批'||state==='待提交')return 'badge--warn'
  if(state==='扫描中')return 'badge--run'
  return 'badge--pending'
}
</script>
<style scoped src="../../styles/governance.css"></style>
<style scoped>
.gov-kpi--worklist{grid-template-columns:repeat(5,minmax(0,1fr))}
.submission-detail-link{color:var(--gov-primary,#005bd8)}
.request-scope-cell{min-width:180px;max-width:260px;white-space:normal;line-height:1.6;color:#6b7280}
.gov-content-actions .gov-btn{text-decoration:none}
.gov-filter-bar > .gov-btn{justify-self:end; min-width:70px}
.gov-filter-field :deep(.ss){flex:1;min-width:0}
</style>
