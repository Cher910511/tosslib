<template>
  <InspectionModal :open="!!row" title="治理历史" width="1100px" @close="$emit('close')">
    <template v-if="row">
      <h2>{{ row.name }} <span class="inspection-muted">{{ row.version }}</span></h2>
      <div class="inspection-table-wrap" style="margin-top:16px">
        <table class="inspection-table">
          <thead><tr><th>入库数据</th><th>治理负责人</th><th>治理时间</th><th>治理范围</th><th>审批人</th><th>入库时间</th><th>审批意见</th><th>操作</th></tr></thead>
          <tbody>
            <tr v-for="entry in history" :key="entry.release.id">
              <td>{{ entry.release.title }} <span v-if="entry.current" class="inspection-status">当前生效</span></td>
              <td>{{ entry.owner }}</td>
              <td>{{ entry.at }}</td>
              <td class="wrap">{{ entry.scope }}</td>
              <td>{{ entry.release.operator || '历史记录未提供' }}</td>
              <td>{{ entry.release.at }}</td>
              <td class="wrap">{{ entry.release.opinion || '—' }}</td>
              <td><button class="inspection-link" @click="openRelease(entry.release)">查看详情</button></td>
            </tr>
            <tr v-if="!history.length"><td colspan="8" class="inspection-empty">暂无入库历史</td></tr>
          </tbody>
        </table>
      </div>
    </template>
  </InspectionModal>
</template>
<script setup>
import { computed } from 'vue'
import { useRoute,useRouter } from 'vue-router'
import InspectionModal from './InspectionModal.vue'
import { inspections,versionKey,prepareInspectionHistory } from '../../data/inspectionStore.js'
import { scopeCategoryText } from '../../views/admin/governance-latest/data/scanFlow.js'
const props=defineProps({row:Object})
const emit=defineEmits(['close'])
const route=useRoute(),router=useRouter()
const asset=computed(()=>props.row ? inspections.assets[versionKey(props.row)] : null)
const releases=computed(()=>asset.value?.releases || (props.row ? [{
  id:'source',title:'原始入库',operator:props.row.reviewHistory?.at(-1)?.operator || '历史记录未提供',
  owner:props.row.govOwner,at:props.row.reviewHistory?.at(-1)?.timestamp || props.row.publishTime || '—',
  opinion:props.row.reviewOpinion || '—',snapshot:props.row,
}] : []))
const history=computed(()=>releases.value.map(release=>{
  const round=inspections.rounds.find(round=>round.id===release.roundId)
  return {release,owner:release.owner || round?.owner || '历史记录未提供',
    at:round?.scanRuns.at(-1)?.finishedAt || round?.createdAt || release.at,
    scope:release.sections?.length ? scopeCategoryText(release.sections) : '—',
    current:release.revision===asset.value?.revision || (!asset.value && release.id==='source')}
}).sort((a,b)=>String(b.release.at).localeCompare(String(a.release.at))))
function openRelease(release){
  const key=prepareInspectionHistory(props.row)
  emit('close')
  router.push({name:'inspection-software-detail',query:{
    asset:key,round:release.roundId || undefined,source:'release',snapshot:release.id==='source'?'original':release.id,
    from:route.name==='patch-plan'?'shelf':route.name==='inspection-approval'?'approval':'inspection',user:route.query.user,
  }})
}
</script>
