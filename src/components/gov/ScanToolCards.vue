<template>
  <div class="scan-tool-cards" :class="{'is-simple':simple}">
    <section v-for="(section,index) in scanSections" :key="section.key" class="cfg-section">
      <div v-if="section.tools.length>1" class="cfg-category-head"><strong>{{ index+1 }}. {{ section.label }}</strong></div>
      <div v-for="tool in section.tools" :key="tool.key" class="cfg-tool" :class="{picked:!hideCheckbox&&!tool.disabled&&selected.includes(tool.selectionKey), unavailable:tool.disabled, flat:section.key==='compliance'}">
        <template v-if="section.key==='compliance'">
        <div v-for="row in tool.outputs.map(key=>section.rows.find(row=>row.key===key))" :key="row.key" class="cfg-child cfg-child--flat">
          <span class="cfg-name">
            <input v-if="!hideCheckbox" type="checkbox" :checked="!tool.disabled&&selected.includes(tool.selectionKey)" :disabled="tool.disabled" :aria-label="'选择'+row.label" @change="toggle(tool.selectionKey,$event.target.checked)">
            <strong>{{ row.key==='sensitive'?'敏感数据安全':row.label }}</strong>
          </span><span>{{ row.fields }}</span>
          <SearchSelect :disabled="!!tool.disabled" :model-value="config[tool.key]" :options="tool.options.map(option=>({value:option.id,label:option.label}))" :aria-label="row.label+'扫描引擎'" @update:model-value="updateEngine(tool,$event)" />
        </div>
        </template>
        <template v-else>
        <div class="cfg-group-head" :class="{'without-engines':!showEngines}">
          <span class="cfg-name">
            <input v-if="!hideCheckbox" type="checkbox" :checked="!tool.disabled&&selected.includes(tool.selectionKey)" :disabled="tool.disabled" :aria-label="'选择'+tool.label" @change="toggle(tool.selectionKey,$event.target.checked)">
            <strong>{{ section.tools.length===1 ? (index+1)+'. '+section.label : tool.label }}</strong>
          </span>
          <SearchSelect v-if="showEngines" :disabled="!!tool.disabled" :model-value="config[tool.key]" :options="tool.options.map(option=>({value:option.id,label:option.label}))" :aria-label="tool.label+'扫描引擎'" @update:model-value="updateEngine(tool,$event)" />
        </div>
        <p v-if="simple" class="cfg-summary">{{ scanToolSummary(tool) }}</p>
        <template v-else>
        <div v-for="row in tool.outputs.map(key=>section.rows.find(row=>row.key===key))" :key="row.key" class="cfg-child">
          <strong>{{ row.key==='sensitive'?'敏感数据安全':row.label }}</strong><span>{{ row.fields }}</span>
        </div>
        </template>
        </template>
      </div>
    </section>
  </div>
</template>
<script setup>
import SearchSelect from '../common/SearchSelect.vue'
import { scanSections,scanToolSummary } from '../../views/admin/governance-latest/data/scanFlow.js'
const props=defineProps({selected:{type:Array,default:()=>[]},config:{type:Object,default:()=>({})},showEngines:{type:Boolean,default:true},simple:Boolean,hideCheckbox:Boolean})
const emit=defineEmits(['update:selected','update:config'])
function toggle(key,on){emit('update:selected',on?[...new Set([...props.selected,key])]:props.selected.filter(value=>value!==key))}
function updateEngine(tool,value){const config={...props.config,[tool.key]:value};for(const output of tool.outputs)config[output]=value;emit('update:config',config)}
</script>
<style scoped>
.cfg-section{border:1px solid #e0e6ef;border-radius:8px;overflow:hidden;background:white}
.cfg-section+.cfg-section{margin-top:10px}
.cfg-group-head{display:grid;grid-template-columns:1fr 220px;align-items:center;gap:12px;padding:9px 14px;background:#f3f5f8}
.cfg-group-head.without-engines{grid-template-columns:1fr}
.picked .cfg-group-head{background:#edf5ff}.cfg-group-head .cfg-name{display:flex;align-items:center;gap:8px;font-size:14px;cursor:pointer}
.cfg-category-head{padding:10px 14px;background:#f3f5f8;font-size:14px}.cfg-category-head+.cfg-tool .cfg-group-head{border-top:1px solid #e8edf3}
.cfg-tool+.cfg-tool{border-top:1px solid #e0e6ef}
input{accent-color:#075bd8}
.cfg-child{display:grid;grid-template-columns:130px 1fr;gap:12px;padding:9px 14px 9px 37px;border-top:1px solid #e8edf3;font-size:13px;line-height:1.55;color:#657287}
.cfg-child.has-row-engine{grid-template-columns:130px minmax(0,1fr) 220px;align-items:center}
.cfg-tool.flat+.cfg-tool{border-top:0}
.cfg-child--flat{grid-template-columns:130px minmax(0,1fr) 220px;align-items:center}
.cfg-child--flat strong{font-weight:500;color:#37465c}.cfg-child--flat span{line-height:1.55}
.unavailable .cfg-child--flat strong{color:#a4aab3}.unavailable .cfg-child--flat span{color:#a4aab3}
.cfg-child strong{font-weight:500;color:#37465c}.cfg-unavailable{font-size:12px;font-weight:400;color:#9ca3af;margin-left:8px}
.unavailable .cfg-group-head{background:#f7f7f8}.unavailable .cfg-name{cursor:not-allowed}.unavailable strong,.unavailable .cfg-child{color:#a4aab3}
.cfg-child--flat .cfg-name{display:flex;align-items:center;gap:8px;font-size:13px}
.is-simple .cfg-section{border:0;border-radius:0;background:transparent;overflow:visible}
.is-simple .cfg-section+.cfg-section{margin-top:0;border-top:1px solid #edf0f4}
.is-simple .cfg-group-head,.is-simple .picked .cfg-group-head,.is-simple .unavailable .cfg-group-head{padding:13px 0 0;background:transparent}
.is-simple .cfg-summary{margin:0;padding:5px 0 14px 22px;color:#7b8494;font-size:13px;line-height:1.6}
.is-simple .unavailable .cfg-summary{color:#a4aab3}
.is-simple .cfg-child{padding-top:10px;padding-bottom:10px}
.is-simple .cfg-category-head{background:transparent;padding:12px 0 0}
@media(max-width:620px){.cfg-child.has-row-engine{grid-template-columns:100px minmax(0,1fr)}.has-row-engine :deep(.ss){grid-column:1 / -1;width:100%}.cfg-group-head{grid-template-columns:1fr 170px}.cfg-child{padding-left:14px;grid-template-columns:100px 1fr}}
</style>
