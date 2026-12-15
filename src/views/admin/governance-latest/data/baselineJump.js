/**
 * 基线指标 → 软件详情页跳转位置
 *
 * 来源：入库-评分.xlsx「基线指标项」表的「跳转位置」列，
 * 换算为软件详情页的页签 key（详情页通过 ?tab= 定位）。
 *
 * 页签说明（SoftwareDetailView.vue）：
 *   intro   版本信息（README、说明文档）
 *   vuln    供应链漏洞
 *   malware 恶意代码
 *   license 许可证信息
 * 说明：敏感数据、不良信息在软件详情页暂无独立页签，统一落到版本信息页（说明文档区）。
 */
export const BASELINE_JUMP = {
  'bs-01': { tab: 'vuln', label: '漏洞信息' },
  'bs-02': { tab: 'vuln', label: '漏洞信息' },
  'bs-03': { tab: 'vuln', label: '漏洞信息' },
  'bs-04': { tab: 'malware', label: '恶意代码' },
  'bs-05': { tab: 'intro', label: 'README 说明' },
  'bs-06': { tab: 'intro', label: 'README 说明' },
  'bs-07': { tab: 'intro', label: '敏感数据说明' },
  'bs-08': { tab: 'intro', label: 'README 说明' },
  'bs-09': { tab: 'license', label: '许可证信息' },
  'bs-10': { tab: 'intro', label: '内容合规说明' },
  'bs-11': { tab: 'intro', label: 'README 说明' },
  'bs-12': { tab: 'intro', label: 'README 说明' },
  'bs-13': { tab: 'intro', label: 'README 说明' },
  'bs-14': { tab: 'intro', label: 'README 说明' },
}
