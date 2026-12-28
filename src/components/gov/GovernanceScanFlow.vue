<template>
                <div class="gov-scan-flow">
                  <div class="gov-flow-inner">
                  <div class="gov-flow-nodes">
                    <div
                      v-for="n in flowStepsOf(item)"
                      :key="n.key"
                      class="gov-flow-item"
                      :class="'is-' + n.status"
                      :title="n.label + '（' + statusTextOfState(n.status) + '）' + flowSummaries[n.key]"
                    >
                      <span class="gov-flow-name" :title="n.label">{{ n.label }}</span>
                      <span class="gov-flow-icon">
                        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                          <template v-if="n.icon === 'doc'">
                            <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
                            <path d="M14 3v5h5M9 13h6M9 17h4" />
                          </template>
                          <template v-else-if="n.icon === 'code'">
                            <path d="M9 8l-4 4 4 4M15 8l4 4-4 4" />
                          </template>
                          <template v-else-if="n.icon === 'clock'">
                            <circle cx="12" cy="12" r="9" />
                            <path d="M12 7v5l3 2" />
                          </template>
                          <template v-else-if="n.icon === 'rule'">
                            <path d="M12 4v16M6 8h12" />
                            <path d="M6 8l-3 6h6zM18 8l-3 6h6z" />
                          </template>
                          <template v-else-if="n.icon === 'shield'">
                            <path d="M12 3l7 4v5c0 4-3 6.5-7 9-4-2.5-7-5-7-9V7z" />
                            <path d="M12 9v4M12 16h.01" />
                          </template>
                          <template v-else-if="n.icon === 'deps'">
                            <rect x="3" y="4" width="7" height="6" rx="1.5" />
                            <rect x="14" y="14" width="7" height="6" rx="1.5" />
                            <path d="M6.5 10v4a2 2 0 0 0 2 2H14" />
                          </template>
                          <template v-else>
                            <circle cx="9" cy="9" r="3" />
                            <path d="M3 20a6 6 0 0 1 12 0M16 6a3 3 0 0 1 0 6M18 20a6 6 0 0 0-3-5.2" />
                          </template>
                        </svg>
                      </span>
                      <span class="gov-flow-desc" :title="flowSummaries[n.key]">{{ flowSummaries[n.key] }}</span>
                    </div>
                  </div>
                  </div>
                </div>
</template>
<script setup>
import { displayFlowStepsOf as flowStepsOf } from '../../views/admin/governance-latest/data/scanFlow.js'
defineProps({ item:{type:Object,required:true} })
const flowSummaries = {
  profile:'基础信息、综合画像',
  composition:'组件依赖、漏洞、许可证',
  tech:'恶意代码、敏感数据安全',
  compliance:'内容安全、版权报告',
  resilience:'停服断供风险、开源社区支持情况',
}
function statusTextOfState(state){return {ok:'成功',run:'扫描中',fail:'失败',partial:'部分完成',idle:'待扫描'}[state]}
</script>
<style scoped src="../../styles/governance.css"></style>
