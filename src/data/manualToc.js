/**
 * 使用手册目录树：一级 → 二级 → 三级
 * doc 对应 src/docs/manual/{doc}.md
 */
export const manualToc = [
  {
    id: 'platform-intro',
    title: '平台介绍',
    doc: 'platform-intro',
  },
  {
    id: 'homepage',
    title: '首页',
    doc: 'home',
  },
  {
    id: 'software-library',
    title: '软件库',
    children: [
      { id: 'sl-filter', title: '软件筛选', doc: 'sl-filter' },
      { id: 'sl-detail', title: '软件详情', doc: 'sl-detail' },
    ],
  },
  {
    id: 'component-library',
    title: '组件库',
    doc: 'component-library',
  },
  {
    id: 'assistant',
    title: 'AI 助手',
    children: [
      { id: 'ai-intro', title: 'AI 助手介绍', doc: 'ai-intro' },
      { id: 'ai-guide', title: '使用指南', doc: 'assistant' },
    ],
  },
  {
    id: 'signature-verify',
    title: '签名验证',
    doc: 'signature-verify',
  },
  {
    id: 'organization',
    title: '组织管理',
    children: [
      { id: 'org-detail', title: '组织详情', doc: 'org-detail' },
      { id: 'version-train', title: '版本火车', doc: 'version-train' },
    ],
  },
  {
    id: 'personal-settings',
    title: '个人设置',
    doc: 'personal-settings',
  },
  {
    id: 'feedback',
    title: '软件入库需求反馈',
    doc: 'feedback',
  },
  {
    id: 'software-care',
    title: '看护与治理',
    children: [
      { id: 'software-care-intro', title: '软件治理', doc: 'software-care' },
      { id: 'component-care', title: '组件治理', doc: 'component-care' },
      { id: 'governance-template-guide', title: '治理模板说明', doc: 'governance-template-guide' },
    ],
  },
  {
    id: 'about-us',
    title: '关于我们',
    children: [{ id: 'user-notice', title: '用户须知', doc: 'user-notice' }],
  },
]

/** 扁平化所有带 doc 的叶子节点 */
export function flattenManualLeaves(nodes = manualToc, out = []) {
  for (const n of nodes) {
    if (n.doc) out.push(n)
    if (n.children?.length) flattenManualLeaves(n.children, out)
  }
  return out
}

export const manualLeaves = flattenManualLeaves()

export function findLeafByDoc(doc) {
  return manualLeaves.find((l) => l.doc === doc) ?? null
}

export function getDefaultDoc() {
  return manualLeaves[0]?.doc ?? 'software-library'
}

/** 根据 doc 反查一级、二级 id，用于展开侧栏 */
export function findPathToDoc(doc, nodes = manualToc, path = []) {
  for (const n of nodes) {
    const next = [...path, n.id]
    if (n.doc === doc) return next
    if (n.children?.length) {
      const found = findPathToDoc(doc, n.children, next)
      if (found) return found
    }
  }
  return null
}
