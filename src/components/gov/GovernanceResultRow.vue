<template>
  <tr>
    <td class="col-chk"><input type="checkbox" :checked="selected" :aria-label="'选择 '+item.name+' '+item.version" @change="$emit('select',$event.target.checked)"></td>
    <td>{{ item.name }}</td>
    <td><button type="button" class="gov-link" @click="$emit('version')">{{ item.version }}</button></td>
    <slot name="identity" />
    <td>{{ item.lang || '—' }}</td>
    <td>{{ item.license || '—' }}</td>
    <td><button type="button" class="gov-baseline-cell" :class="baselineTone || (stats.fail?'gov-score-bad':stats.pass===stats.total?'gov-score-ok':'gov-score-empty')"
      :title="baselineHint || ('合格 '+stats.pass+'/'+stats.total)" @click="$emit('baseline')">
      <span class="gov-baseline-state">{{ baselineLabel || (stats.fail?'不合格':stats.pass===stats.total?'合格':'待核查') }}</span>
    </button></td>
    <td class="gov-muted">{{ time || '—' }}</td>
    <slot name="extra" />
    <td v-for="step in flowStepsOf(flowItem || item)" :key="step.key">
      <span class="gov-scan-sub" :class="badge(step.status)">{{ stateText(step.status) }}</span>
    </td>
    <slot name="status" />
    <td class="col-op"><slot name="actions" /></td>
  </tr>
</template>
<script setup>
import { computed } from 'vue'
import { flowStepsOf } from '../../views/admin/governance-latest/data/scanFlow.js'
import { baselineStats } from '../../views/admin/governance-latest/data/governanceStore.js'
const props=defineProps({item:{type:Object,required:true},selected:Boolean,time:String,baselineLabel:String,baselineTone:String,baselineHint:String,flowItem:Object})
defineEmits(['select','version','baseline'])
const stats=computed(()=>baselineStats(props.item))
function stateText(state){return {ok:'成功',run:'扫描中',fail:'失败',partial:'部分完成',idle:'待扫描'}[state]}
function badge(state){return {ok:'badge--ok',run:'badge--run',fail:'badge--fail',partial:'badge--run',idle:'badge--pending'}[state]}
</script>
<style scoped src="../../styles/governance.css"></style>
