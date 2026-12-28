<template>
  <InspectionModal :open="open" title="提交治理巡检" @close="$emit('close')">
    <p class="inspection-notice">已选 {{ rows.length }} 个软件版本。请指定本轮治理负责人。</p>
    <div class="inspection-table-wrap" style="max-height:180px;margin-bottom:20px">
      <table class="inspection-table"><thead><tr><th>软件名称</th><th>版本</th></tr></thead>
        <tbody><tr v-for="row in batchRows.slice(0,10)" :key="row.id"><td>{{ row.name }}</td><td>{{ row.version }}</td></tr></tbody>
      </table>
    </div>
    <p v-if="batchRows.length>10" class="inspection-muted">仅预览前 10 条，本次共提交 {{ batchRows.length }} 条。</p>
    <div class="inspection-form">
      <label v-if="rows.length>1">提交批次
        <SearchSelect v-model="batchSize" :options="batchOptions" placeholder="请选择每批提交数量" />
        <span class="inspection-muted">本次提交 {{ batchRows.length }} 个版本<span v-if="rows.length>batchRows.length">，剩余 {{ rows.length-batchRows.length }} 个保留选择，可继续提交下一批</span>。</span>
      </label>
      <label>治理负责人（必选）
        <SearchSelect v-model="ownerId" :options="options" placeholder="请选择治理人员" />
      </label>
      <label>巡检说明（选填）<textarea v-model="note" rows="3" maxlength="300" placeholder="说明本次需要更新的模块或原因" /></label>
    </div>
    <p v-if="error" class="inspection-error" role="alert">{{ error }}</p>
    <template #footer>
      <button class="inspection-button" @click="$emit('close')">取消</button>
      <button class="inspection-button primary" :disabled="!ownerId" @click="submit">确认提交</button>
    </template>
  </InspectionModal>
</template>
<script setup>
import { ref, computed, watch } from 'vue'
import InspectionModal from './InspectionModal.vue'
import SearchSelect from '../common/SearchSelect.vue'
import { governors, startInspections } from '../../data/inspectionStore.js'
const props=defineProps({open:Boolean,rows:{type:Array,default:()=>[]},actor:Object})
const emit=defineEmits(['close','created'])
const ownerId=ref(''),note=ref(''),error=ref('')
const batchSize=ref(100)
const batchOptions=computed(()=>[10,50,100].filter(n=>n<props.rows.length).map(value=>({value,label:'每批 '+value+' 个版本'})).concat(props.rows.length<=100?[{value:props.rows.length,label:'全部提交（'+props.rows.length+' 个版本）'}]:[]))
const batchRows=computed(()=>props.rows.slice(0,batchSize.value))
const options=computed(()=>governors.value.map(user=>({value:user.id,label:user.name})))
watch(()=>props.open,open=>{if(open){ownerId.value='';note.value='';error.value='';batchSize.value=Math.min(100,props.rows.length)}})
function submit() {
  try { emit('created',startInspections(batchRows.value,ownerId.value,note.value,props.actor)) }
  catch(e){error.value=e.message}
}
</script>