import { computed, reactive } from 'vue'
import { readInspectionState,writeInspectionState } from './inspectionStorage.js'
import { inspectionExampleSpecs } from './inspectionExamples.js'
import { USERS } from './orgData.js'
import { getMemberRolesOf } from './permissionData.js'
import { scanSections, scanTools, toolsForSelection, scopeText } from '../views/admin/governance-latest/data/scanFlow.js'
import { INDICATOR_CAPABILITY, nodeForCapabilityType } from '../views/admin/governance-latest/data/scanEngines.js'
import { autoBaselineResult,TOOL_UNSUPPORTED_IDS } from '../views/admin/governance-latest/data/baselineEvaluation.js'
import { engineDisplayName } from '../views/admin/governance-latest/data/scanEngines.js'
import {
  defaultScanConfig, fmtNow, initBaseline, recordScan, applyScanAutoResults,
  isBaselinePassed, baselineStats,
} from '../views/admin/governance-latest/data/governanceStore.js'

const STORAGE_KEY = 'tosslib-governance-inspection-v1'
export const copy = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value))
let saved
try { saved = readInspectionState(localStorage.getItem(STORAGE_KEY)) } catch { saved = null }
export const inspections = reactive(saved?.version === 1 ? saved : { version:1, assets:{}, rounds:[] })
const runningTimers = new Map()
for (const round of inspections.rounds) {
  if (round.status === '扫描中') {
    round.status = '待扫描'
    round.events.push({ at:fmtNow(), actor:'系统', action:'扫描中断', text:'页面已重新加载，请重新发起扫描。' })
    toolsForSelection(round.selected).forEach(tool=>{
      round.draft[tool.task+'Progress']=0
      round.draft[tool.task+'Status']='待扫描'
    })
  }
}
function persist() {
  try { localStorage.setItem(STORAGE_KEY, writeInspectionState(inspections)) }
  catch { throw new Error('浏览器存储空间不足，本次操作未保存。请释放空间后重试。') }
}
function transaction(update) {
  const before=copy(inspections)
  try { const result=update(); persist(); return result }
  catch(error) {
    Object.assign(inspections,before)
    throw error
  }
}
export function rolesOf(user) {
  return new Set([...(getMemberRolesOf(user?.id) || []), ...(user?.platformRoles || [])])
}
export function isInspectionAdmin(user) {
  return rolesOf(user).has('platform-admin') || user?.role==='superadmin'
}
export function canApprove(user) {
  return isInspectionAdmin(user) || rolesOf(user).has('audit-expert')
}
export function canGovern(user) {
  return isInspectionAdmin(user) || rolesOf(user).has('governor')
}
export const governors = computed(()=>USERS.filter(user=>rolesOf(user).has('governor')))
export function canEditRound(user, round) {
  return canGovern(user) && (isInspectionAdmin(user) || round.ownerId === user.id)
}
export const versionKey = row => JSON.stringify([row.name, row.version])
export function currentAsset(row) {
  return inspections.assets[versionKey(row)]
}
export function activeRound(row) {
  return inspections.rounds.find(round=>round.key===versionKey(row) && !['已更新','已取消'].includes(round.status))
}
function baselineSnapshot(row) {
  const data={
    ...copy(row), scanConfig:defaultScanConfig(), scanResults:{},
    modules:{}, baselineLogs:copy(row.baselineLogs || []),
    repoUrl:row.repoUrl || '', license:row.license || '—',
  }
  // 原入库结果作为基准保留，未知数据按未提供展示。
  for (const tool of scanTools) {
    data[tool.task+'Progress']=100
    data[tool.task+'Status']='成功'
  }
  if (!data.baselineChecks) initBaseline(data,{allPass:row.shelfStatus==='已入库'})
  return data
}
function ensureAsset(row) {
  const key=versionKey(row)
  if (!inspections.assets[key]) {
    const snapshot=baselineSnapshot(row)
    const lastEntry=[...(row.reviewHistory || [])].reverse().find(item=>item.action==='入库')
    inspections.assets[key]={
      key, sourceId:row.id, name:row.name, version:row.version, revision:0,
      shelfStatus:row.shelfStatus || '已入库', published:copy(snapshot),
      releases:[{
        id:'original', title:'原始入库', revision:0, roundId:null,
        at:lastEntry?.timestamp || row.publishTime || '—',
        operator:lastEntry?.operator || '历史记录未提供',
        opinion:lastEntry?.opinion || row.reviewOpinion || '历史记录未提供',
        snapshot, reviewHistory:copy(row.reviewHistory || []),
      }],
    }
  }
  return inspections.assets[key]
}
export function prepareInspectionHistory(row) {
  return transaction(()=>ensureAsset(row).key)
}
function addEvent(round,user,action,text='') {
  round.events.push({ at:fmtNow(), actor:user.name, actorId:user.id, action,text })
}
function freshInspectionDraft(published) {
  // 新巡检从上次入库结果开始，只在实际扫描时重置所选工具及相关自动核查项。
  return copy(published)
}
export function inspectionScanReady(round) {
  const latest=round?.scanRuns?.at(-1)
  if(!latest || latest.status!=='成功' || round.status==='扫描中' || round.error)return false
  const tools=toolsForSelection(latest.sections)
  return tools.length>0 && tools.every(tool=>round.draft[tool.task+'Status']==='成功' && round.draft[tool.task+'Progress']>=100)
}
function invalidateScanChecks(round,tools) {
  const outputs=new Set(tools.flatMap(tool=>tool.outputs))
  for(const [id,capability] of Object.entries(INDICATOR_CAPABILITY)){
    if(!capability.auto || TOOL_UNSUPPORTED_IDS.includes(id) || !outputs.has(nodeForCapabilityType(capability.type)))continue
    const current=round.draft.baselineChecks[id]
    if(current)round.draft.baselineChecks[id]={...current,result:'pending'}
  }
}
export function startInspections(rows, ownerId, note, actor) {
  if (!isInspectionAdmin(actor)) throw new Error('仅平台管理员可发起治理巡检。')
  const owner=governors.value.find(user=>user.id===ownerId)
  if (!owner) throw new Error('请选择具有治理人员角色的负责人。')
  return transaction(()=>{
    const created=[], duplicates=[]
    for (const row of rows) {
      if (row.shelfStatus !== '已入库') throw new Error('仅支持已入库的软件版本。')
      const prior=activeRound(row)
      if (prior) { duplicates.push(prior); continue }
      const asset=ensureAsset(row)
      const round={
        id:crypto.randomUUID(), key:asset.key, number:inspections.rounds.filter(r=>r.key===asset.key).length+1,
        name:row.name, version:row.version, ownerId, owner:owner.name,
        creator:actor.name, createdAt:fmtNow(), note:note.trim(),
        status:'待扫描', baseRevision:asset.revision, baselineVersion:2,
        draft:freshInspectionDraft(asset.published), before:copy(asset.published),
        updatedSections:[], selected:[], scanRuns:[], events:[], submissions:[], submission:null,
      }
      addEvent(round,actor,'发起巡检','分配给 '+owner.name)
      inspections.rounds.unshift(round)
      created.push(round)
    }
    return { created,duplicates }
  })
}
function mutableRound(id, actor) {
  const round=inspections.rounds.find(row=>row.id===id)
  if (!round || !canEditRound(actor,round)) throw new Error('无权操作该巡检任务。')
  if (!['待扫描','待提交','已退回'].includes(round.status)) throw new Error('当前状态不可修改，请刷新后重试。')
  return round
}
export function saveInspectionConfig(ids, config, actor) {
  transaction(()=>{
    const rounds=ids.map(id=>mutableRound(id,actor))
    for (const round of rounds) {
      round.draft.scanConfig=copy(config)
      addEvent(round,actor,'保存扫描配置')
    }
  })
}
export function scanInspections(ids, sections, config, actor) {
  if (!sections.length) throw new Error('请至少选择一个扫描节点。')
  const tools=toolsForSelection(sections)
  const valid=tools.map(tool=>tool.selectionKey)
  if (!tools.length) throw new Error('扫描范围无效。')
  const rounds=ids.map(id=>mutableRound(id,actor))
  transaction(()=>{
    for (const round of rounds) {
      round.draft.scanConfig=copy(config)
      for (const tool of tools) {
        for (const key of tool.outputs) round.draft.scanConfig[key]=config[tool.key]
        round.draft[tool.task+'Progress']=0
        round.draft[tool.task+'Status']='扫描中'
      }
      invalidateScanChecks(round,tools)
      delete round.error
      round.selected=[...valid]
      round.status='扫描中'
      const run={
        id:crypto.randomUUID(), at:fmtNow(), actor:actor.name, actorId:actor.id,
        sections:[...valid], status:'扫描中', config:copy(round.draft.scanConfig),
      }
      round.scanRuns.push(run)
      addEvent(round,actor,'启动扫描',scopeText(valid))
    }
  })
  // 批量巡检共用一个进度任务，集中保存结果，避免逐条反复写入全部历史数据。
  const idsToRun=new Set(rounds.map(round=>round.id))
  const stop=()=>{clearInterval(timer);for(const id of idsToRun)runningTimers.delete(id)}
  const timer=setInterval(()=>{
    const currentRounds=inspections.rounds.filter(round=>idsToRun.has(round.id)&&round.status==='扫描中')
    if(!currentRounds.length){stop();return}
    try{
      const done=currentRounds.every(round=>tools.every(tool=>round.draft[tool.task+'Progress']>=100))
      if(!done){
        for(const round of currentRounds)for(const tool of tools)round.draft[tool.task+'Progress']=Math.min(100,round.draft[tool.task+'Progress']+20)
        return
      }
      transaction(()=>{
        for(const current of currentRounds){
          const data=current.draft
          for(const tool of tools){
            data[tool.task+'Status']='成功'
            for(const output of tool.outputs){
              recordScan(data,output)
              const node=scanSections.flatMap(section=>section.rows).find(row=>row.key===output)
              data.modules[output]={label:node.label,fields:node.fields,
                engine:engineDisplayName(data.scanConfig[output]),at:fmtNow(),
                summary:output==='vuln'?'漏洞数 '+(data.vulnCount ?? '—')
                  :output==='license'?'主许可证 '+(data.license || '—')
                  :output==='codesize'?'千行代码量 '+(data.codeSize ?? '—')+' KL'
                  :'扫描完成，可查看本轮工具及时间记录'}
            }
          }
          applyScanAutoResults(data,tools.flatMap(tool=>tool.outputs))
          const outputs=new Set(tools.flatMap(tool=>tool.outputs))
          let judged=0
          for(const [id,capability] of Object.entries(INDICATOR_CAPABILITY)){
            if(!capability.auto || TOOL_UNSUPPORTED_IDS.includes(id))continue
            const node=nodeForCapabilityType(capability.type) || 'profile'
            if(!outputs.has(node))continue
            const result=autoBaselineResult(id,data,{requireScan:true,scanReady:true})
            if(result==='pending')continue
            data.baselineChecks[id]={...data.baselineChecks[id],result,source:'auto',engine:data.scanConfig[node] || '',note:'根据本次扫描结果自动核查',by:'系统自动核查',at:fmtNow()}
            judged++
          }
          if(judged){
            data.baselineLogs ||= []
            data.baselineLogs.push({at:fmtNow(),actor:'系统',action:'auto',text:'根据本次扫描结果自动核查 '+judged+' 项指标'})
            addEvent(current,actor,'自动核查基线','根据本次扫描结果自动核查 '+judged+' 项指标')
          }
          current.updatedSections=[...new Set([...current.updatedSections,...valid])]
          current.status='待提交'
          Object.assign(current.scanRuns.at(-1),{status:'成功',finishedAt:fmtNow(),result:copy(data)})
          addEvent(current,actor,'扫描完成','本轮结果已保存，等待核查及提交')
        }
      })
      stop()
    }catch(error){
      for(const current of inspections.rounds.filter(round=>idsToRun.has(round.id)&&round.status==='扫描中')){
        current.status='已退回';current.error=error.message
        for(const tool of tools)current.draft[tool.task+'Status']='失败'
        current.scanRuns.at(-1).status='失败'
      }
      stop()
    }
  },500)
  for(const round of rounds)runningTimers.set(round.id,timer)
}
export function inspectionSourceState(source,rows=[]){
  const requests=new Map((inspections.requests || []).map(request=>[request.id,request]))
  const keys=new Set(rows.filter(row=>row.dataSource===source).map(versionKey))
  const pending=inspections.rounds.filter(round=>{
    if(['已更新','已取消'].includes(round.status))return false
    const assignedSource=round.dataSource || requests.get(round.requestId)?.source
    return assignedSource ? assignedSource===source : keys.has(round.key)
  })
  const request=(inspections.requests || []).find(request=>request.source===source&&pending.some(round=>round.requestId===request.id))
  const owner=request?.owner || pending[0]?.owner || ''
  const ownerId=request?.ownerId || pending[0]?.ownerId || ''
  return {active:pending.length>0,owner,ownerId,owners:owner?[owner]:[],pending:pending.length}
}

export function submitInspectionRequest(rows,sections,config,actor,source,ownerId){
  if(!isInspectionAdmin(actor))throw new Error('仅平台管理员可提交巡检需求。')
  if(!source)throw new Error('请选择数据来源。')
  if(!toolsForSelection(sections).length)throw new Error('请选择需要更新的内容。')
  const candidates=rows.filter(row=>row.dataSource===source&&(row.shelfStatus || '已入库')==='已入库')
  if(!candidates.length)throw new Error('该来源暂无已入库版本。')
  const state=inspectionSourceState(source,rows)
  if(state.active)throw new Error('该数据来源正在巡检，治理负责人：'+state.owner+'。全部更新入库或取消巡检后方可再次提交。')
  const owner=governors.value.find(user=>user.id===ownerId)
  if(!owner)throw new Error('请选择具有治理人员角色的负责人。')
  return transaction(()=>{
    const request={id:crypto.randomUUID(),source,at:fmtNow(),by:actor.name,actorId:actor.id,owner:owner.name,ownerId:owner.id,
      sections:[...sections],count:candidates.length,skipped:0}
    const {created,duplicates}=startInspections(candidates,owner.id,'按数据来源提交巡检：'+source,actor)
    if(duplicates.length)throw new Error('该数据来源存在进行中的巡检，暂不能重复提交。')
    for(const round of created){round.requestId=request.id;round.dataSource=source;round.requestedSections=[...sections]}
    inspections.requests ||= []
    inspections.requests.unshift(request)
    scanInspections(created.map(round=>round.id),sections,config,actor)
    return request
  })
}

export function saveInspectionBaseline(id, checks, actor) {
  transaction(()=>{
    const round=mutableRound(id,actor)
    if(!inspectionScanReady(round))throw new Error('请先完成本轮扫描，再保存基线核查结果。')
    round.draft.baselineChecks=Object.fromEntries(Object.entries(copy(checks)).map(([key,value])=>[
      key,{...value,by:actor.name,at:fmtNow()},
    ]))
    round.draft.baselineLogs.push({ at:fmtNow(), actor:actor.name, action:'save', text:'保存巡检基线核查结果' })
    addEvent(round,actor,'基线核查','合格 '+baselineStats(round.draft).pass+'/'+baselineStats(round.draft).total)
  })
}
export function submitInspections(ids, note, actor) {
  transaction(()=>{
    const rounds=ids.map(id=>mutableRound(id,actor))
    for (const round of rounds) {
      if (!round.updatedSections.length || !inspectionScanReady(round)) throw new Error(round.name+'尚未完成本轮扫描。')
      if (!isBaselinePassed(round.draft)) throw new Error(round.name+'的基线尚未全部合格，请先核查。')
    }
    for (const round of rounds) {
      round.submission={
        id:crypto.randomUUID(),at:fmtNow(),by:actor.name,actorId:actor.id,
        note:note.trim(), sections:[...round.updatedSections], snapshot:copy(round.draft),
      }
      round.submissions.push(copy(round.submission))
      round.status='待审批'
      addEvent(round,actor,'提交更新审批',note.trim())
    }
  })
}
export function reviewInspections(ids, approved, opinion, actor) {
  if (!canApprove(actor)) throw new Error('仅审核人员或平台管理员可审批。')
  if (!opinion.trim()) throw new Error('请填写审批意见。')
  transaction(()=>{
    const rounds=ids.map(id=>inspections.rounds.find(round=>round.id===id))
    for (const round of rounds) {
      if (!round || round.status!=='待审批' || !round.submission) throw new Error('申请状态已变化，请刷新后重试。')
      const asset=inspections.assets[round.key]
      if (approved && asset.shelfStatus!=='已入库') throw new Error(round.name+'当前已出库，请先确认出入库状态。')
      if (approved && asset.revision!==round.baseRevision) throw new Error('库内数据已变化，请退回后重新治理。')
      if (approved && !isBaselinePassed(round.submission.snapshot)) throw new Error('基线核查未通过，无法更新入库。')
    }
    for (const round of rounds) {
      const review={ at:fmtNow(),by:actor.name,actorId:actor.id, approved,opinion:opinion.trim() }
      round.submission.review=copy(review)
      round.submissions.at(-1).review=copy(review)
      round.review=review
      round.status=approved?'已更新':'已退回'
      addEvent(round,actor,approved?'审批通过并更新入库':'退回治理',opinion.trim())
      if (!approved) continue
      const asset=inspections.assets[round.key]
      const current=copy(asset.published)
      const candidate=round.submission.snapshot
      // 只合并本轮重扫模块，其余发布数据保留。
      for (const tool of toolsForSelection(round.submission.sections)) {
        current[tool.task+'Progress']=candidate[tool.task+'Progress']
        current[tool.task+'Status']=candidate[tool.task+'Status']
        for (const output of tool.outputs) {
          current.scanConfig[output]=candidate.scanConfig[output]
          current.scanResults[output]=copy(candidate.scanResults[output])
          current.modules[output]=copy(candidate.modules[output])
          const fields={
            profile:['repoUrl','developer','lang','publishTime','desc'],sbom:['dependencies'],
            vuln:['vulnCount'],license:['license'],malware:['malwareCount'],sensitive:['sensitiveCount'],
            content:['contentCount'],copyright:['copyright'],rules:['vitality','risk'],
            codesize:['codeSize'],eol:['eolDate'],contributors:['contributors'],
          }[output] || []
          fields.forEach(field=>{if(Object.hasOwn(candidate,field))current[field]=copy(candidate[field])})
        }
      }
      current.baselineChecks=copy(candidate.baselineChecks)
      current.baselineLogs=copy(candidate.baselineLogs)
      asset.revision++
      asset.published=current
      asset.releases.unshift({
        id:crypto.randomUUID(),title:'第 '+round.number+' 轮更新入库',revision:asset.revision,
        roundId:round.id,at:review.at,operator:review.by,opinion:review.opinion,
        owner:round.owner,sections:copy(round.submission.sections),snapshot:copy(current),
      })
    }
  })
}
export function rememberShelfStatus(row) {
  const asset=currentAsset(row)
  if (asset) transaction(()=>{ asset.shelfStatus=row.shelfStatus })
}
export function cancelInspection(id, actor, opinion = '') {
  // 治理负责人可取消自己负责的任务，平台管理员可取消所有任务。
  transaction(()=>{
    const round=inspections.rounds.find(item=>item.id===id)
    if (!round || !canEditRound(actor,round) || !['待扫描','扫描中','待提交','已退回'].includes(round.status)) throw new Error('当前状态不可取消，待审批任务需先退回。')
    round.status='已取消'
    addEvent(round,actor,'取消巡检',opinion.trim())
  })
}

function seedInspectionExamples() {
  if (inspections.exampleVersion === 3) return
  const owners = governors.value
  if (!owners.length) return
  const administrator = USERS.find(user=>isInspectionAdmin(user))
  const auditor = USERS.find(user=>canApprove(user) && !isInspectionAdmin(user)) || administrator
  if (!administrator || !auditor) return
  transaction(()=>{
    inspectionExampleSpecs.forEach((spec,index)=>{
      const [name,version,lang,license,repository,state,number] = spec
      const exampleId='inspection-example-round-'+index
      const existingIndex=inspections.rounds.findIndex(round=>round.id===exampleId)
      const existing=inspections.rounds[existingIndex]
      // 仅升级旧版已取消的预置示例，不重置用户已提交或正在处理的任务。
      if(existing && !(['待提交','待审批','已退回'].includes(state) && existing.example && !existing.requestId && existing.status==='已取消'))return
      const source = {
        id:'inspection-example-'+index,name,version,lang,license,
        repoUrl:'https://github.com/'+repository,developer:repository.split('/')[0],
        codeSize:Number((8.4+index*16.35).toFixed(1)),malwareCount:0,
        vulnCount:index%4,publishTime:'2026-09-01',shelfStatus:'已入库',
        dataSource:'软件看护治理',
        desc:name+' 的库内版本治理示例，用于演示扫描复核与审批更新。',
        reviewHistory:[{action:'入库',operator:auditor.name,timestamp:'2026-09-02 10:00:00',opinion:'原始版本通过审核入库'}],
      }
      const key=versionKey(source)
      if (inspections.rounds.some(round=>round.key===key && !round.example)) return
      const asset=ensureAsset(source)
      const owner=['已更新','已取消'].includes(state)?owners[index%owners.length]:owners[0]
      const at='2026-12-'+String(10+index%12).padStart(2,'0')+' 10:00:00'
      const sections=index%3===0?['tool:sbom','tool:malware']:index%3===1?['tool:sbom']:scanTools.map(tool=>tool.selectionKey)
      const data=copy(asset.published)
      const ready=state!=='待扫描' && state!=='已取消'
      initBaseline(data,{allPass:ready})
      if(!ready){
        for(const tool of scanTools){
          data[tool.task+'Progress']=0
          data[tool.task+'Status']='待扫描'
        }
      }
      if(ready){
        data.vulnCount=Math.max(0,(data.vulnCount || 0)-1)
        for(const tool of toolsForSelection(sections)){
          data[tool.task+'Status']='成功'
          data[tool.task+'Progress']=100
          {
            for(const output of tool.outputs){
              recordScan(data,output,{startedAt:at,finishedAt:at})
              const row=scanSections.flatMap(section=>section.rows).find(row=>row.key===output)
              data.modules[output]={
                label:row.label,fields:row.fields,engine:engineDisplayName(data.scanConfig[output]),
                at,summary:output==='vuln'?'本轮检出 '+data.vulnCount+' 个漏洞（示例）':output==='license'?'主许可证 '+license:'模块扫描及复核完成（示例）',
              }
            }
          }
        }
      }
      const notes=['许可证信息复核','漏洞数据定期更新','版权与维护状态复查','恶意代码引擎切换复扫']
      const round={
        id:exampleId,key,number,name,version,example:true,baselineVersion:2,dataSource:'软件看护治理',
        ownerId:owner.id,owner:owner.name,creator:administrator.name,createdAt:at,
        note:notes[index%notes.length]+'（示例）',status:state,baseRevision:asset.revision,
        draft:data,before:copy(asset.published),
        requestedSections:[...sections],updatedSections:ready?[...sections]:[],selected:ready?[...sections]:[],
        scanRuns:[],events:[{at,actor:administrator.name,actorId:administrator.id,action:'发起巡检',text:'分配给 '+owner.name}],
        submissions:[],submission:null,
      }
      if(ready){
        round.scanRuns.push({id:round.id+'-scan',at,finishedAt:at,actor:owner.name,sections:[...sections],status:'成功',config:copy(data.scanConfig),result:copy(data)})
        round.events.push({at,actor:owner.name,action:'扫描完成',text:scopeText(sections)})
      }
      if(['待审批','已更新','已退回'].includes(state)){
        round.submission={id:round.id+'-submission',at,by:owner.name,actorId:owner.id,note:'已完成本次扫描及基线复核',sections:[...sections],snapshot:copy(data)}
        round.events.push({at,actor:owner.name,action:'提交更新审批',text:round.submission.note})
        if(state!=='待审批'){
          const review={at,by:auditor.name,actorId:auditor.id,approved:state==='已更新',opinion:state==='已更新'?'复核通过，发布本轮更新':'请补充漏洞处置说明后重新提交'}
          round.review=review
          round.submission.review=copy(review)
          round.events.push({at,actor:auditor.name,action:state==='已更新'?'审批通过并更新入库':'退回治理',text:review.opinion})
        }
        round.submissions.push(copy(round.submission))
      }
      if(state==='已更新'){
        asset.revision++
        asset.published=copy(data)
        asset.releases.unshift({id:round.id+'-release',title:'第 '+number+' 轮更新入库',revision:asset.revision,
          roundId:round.id,at,operator:auditor.name,opinion:round.review.opinion,owner:owner.name,
          sections:[...sections],snapshot:copy(data)})
      }
      if(state==='已取消')round.events.push({at,actor:administrator.name,action:'取消巡检',text:'演示取消记录'})
      if(existingIndex>=0)inspections.rounds.splice(existingIndex,1,round)
      else inspections.rounds.push(round)
    })
    inspections.exampleVersion=3
  })
}
seedInspectionExamples()

// 为旧演示任务补回尚未更新模块的入库结果，不改写已保存的历史快照。
let baselineMigration=false
for(const round of inspections.rounds){
  if(round.baselineVersion===2)continue
  const baseline=round.before || inspections.assets[round.key]?.published
  if(!baseline)continue
  if(!round.scanRuns.length && !round.submission){
    const config=copy(round.draft.scanConfig)
    round.draft=freshInspectionDraft(baseline)
    round.draft.scanConfig=config
  }else if(['待扫描','扫描中','待提交','已退回'].includes(round.status)){
    const attempted=toolsForSelection(round.scanRuns.flatMap(run=>run.sections))
    const tasks=new Set(attempted.map(tool=>tool.task))
    const outputs=new Set(attempted.flatMap(tool=>tool.outputs))
    for(const tool of scanTools){
      if(tasks.has(tool.task))continue
      for(const suffix of ['Status','Progress']){
        const key=tool.task+suffix
        if(baseline[key]!==undefined)round.draft[key]=baseline[key]
      }
      for(const output of tool.outputs){
        if(baseline.modules?.[output])round.draft.modules[output]=copy(baseline.modules[output])
        if(baseline.scanResults?.[output])round.draft.scanResults[output]=copy(baseline.scanResults[output])
      }
    }
    for(const [id,check] of Object.entries(baseline.baselineChecks || {})){
      const current=round.draft.baselineChecks?.[id]
      const capability=INDICATOR_CAPABILITY[id]
      if(current?.result==='pending' && !current.by && (!capability?.auto || !outputs.has(nodeForCapabilityType(capability.type)))){
        round.draft.baselineChecks[id]=copy(check)
      }
    }
  }
  round.baselineVersion=2
  baselineMigration=true
}
if(baselineMigration)persist()

// 演示数据只保留一个来源处于巡检中，并使用同一位负责人；真实提交的需求保持原样。
if(inspections.sourceExampleVersion!==1 && governors.value.length){
  const owner=governors.value[0]
  let changed=false
  for(const round of inspections.rounds){
    if(!round.example || round.requestId || ['已更新','已取消'].includes(round.status))continue
    round.dataSource='软件看护治理'
    round.ownerId=owner.id
    round.owner=owner.name
    changed=true
  }
  inspections.sourceExampleVersion=1
  if(changed)persist()
}

// 同一来源可包含多条待提交任务，仍作为同一批次由同一负责人治理。
