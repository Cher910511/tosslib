import { ref,watch } from 'vue'
import { reviewResults } from './versionTrainData.js'
import { inspectionExampleSpecs } from './inspectionExamples.js'
import { inspections,versionKey } from './inspectionStore.js'
export const SOFTWARE_SOURCES=['HUAWEI','ISCAS','软件看护治理','企业需求']
const SOURCE_OPTIONS=SOFTWARE_SOURCES
const industryOptions=['工业','通信','金融','医疗','教育','互联网']

const SEED_SW = [
  {
    id: 'sw-1',
    name: 'requests',
    version: '2.32.3',
    score: 8.4,
    publishTime: '2026-03-26',
    industry: '通信,工业',
    vulnCount: 0,
    developer: 'Python Software Foundation',
    lang: 'Python',
    reviewOpinion: '许可证合规，版本稳定，准予入库',
    shelfStatus: '已入库',
    reviewHistory: [
      { action: '入库', operator: 'admin', timestamp: '2026-03-26 09:00', opinion: '许可证合规，版本稳定，准予入库' },
    ],
  },
  {
    id: 'sw-2',
    name: 'protobuf-java',
    version: '4.28.2',
    score: 7.6,
    publishTime: '2026-03-25',
    industry: '工业',
    vulnCount: 3,
    developer: 'Protocol Buffers',
    lang: 'Java',
    reviewOpinion: '存在3个已知CVE，但均为低风险，建议监控使用',
    shelfStatus: '已入库',
    reviewHistory: [
      { action: '入库', operator: 'admin', timestamp: '2026-03-25 11:20', opinion: '许可证检查通过，同意入库' },
    ],
  },
  {
    id: 'sw-3',
    name: 'openclaw',
    version: '0.1.0',
    score: null,
    publishTime: '2026-03-20',
    industry: '互联网',
    vulnCount: 16,
    developer: 'OpenClaw Contributors',
    lang: 'JavaScript',
    reviewOpinion: '漏洞过多且长期未修复，予以出库处理',
    shelfStatus: '已出库',
    reviewHistory: [
      { action: '入库', operator: 'admin', timestamp: '2026-03-20 10:00', opinion: '新项目入库，版本0.1.0' },
      { action: '出库', operator: 'admin', timestamp: '2026-04-01 16:00', opinion: '漏洞过多且长期未修复，予以出库处理' },
    ],
  },
]

function industriesForId(id) {
  const a = industryOptions[id % industryOptions.length]
  const b = industryOptions[(id + 2) % industryOptions.length]
  return id % 2 === 0 ? `${a},${b}` : a
}

function generateSoftwareData() {
  // 保留尚未发起巡检的版本，方便完整演示从库内提交治理的流程。
  const inspectionCandidates = [
    { ...SEED_SW[0], id:'sw-inspection-requests', version:'2.32.2', reviewHistory:[] },
    { ...SEED_SW[1], id:'sw-inspection-protobuf', version:'4.28.1', reviewHistory:[] },
    { ...SEED_SW[0], id:'sw-inspection-requests-previous', version:'2.32.1', reviewHistory:[] },
  ]
  const list = [...SEED_SW, ...inspectionCandidates]
  const usedNames = new Set(SEED_SW.map((s) => s.name))
  let seq = SEED_SW.length

  for (const base of reviewResults) {
    if (usedNames.has(base.name)) continue
    usedNames.add(base.name)
    seq += 1
    const month = 1 + (seq % 6)
    const day = 1 + (seq % 28)
    list.push({
      id: `sw-${seq}`,
      name: base.name,
      version: base.version,
      score: Math.round((6 + (base.stars % 3000) / 1000) * 10) / 10,
      publishTime: `2026-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
      industry: industriesForId(seq),
      vulnCount: base.vulnCount,
      developer: base.developer,
      lang: base.lang,
      license: base.license,
      shelfStatus: seq % 5 === 0 ? '已出库' : '已入库',
      reviewHistory: [],
    })
  }

  while (list.length < 5075) {
    const base = reviewResults[(list.length - 1) % reviewResults.length]
    seq += 1
    const suffix = Math.floor(list.length / reviewResults.length)
    list.push({
      id: `sw-${seq}`,
      name: suffix > 0 ? `${base.name}-${suffix}` : base.name,
      version: base.version,
      score: Math.round((5 + ((seq * 7) % 40) / 10) * 10) / 10,
      publishTime: `2026-0${1 + (seq % 6)}-${String(1 + (seq % 28)).padStart(2, '0')}`,
      industry: industryOptions[seq % industryOptions.length] + (seq % 3 === 0 ? ',通信' : ''),
      vulnCount: Math.max(0, base.vulnCount + (seq % 4) - 1),
      developer: base.developer,
      lang: base.lang,
      license: base.license,
      shelfStatus: seq % 6 === 0 ? '已出库' : '已入库',
      reviewHistory: [],
    })
  }
  return list
}

const exampleKeys=new Set(inspectionExampleSpecs.map(([name,version])=>versionKey({name,version})))
const submittedSources=new Map(inspections.rounds.filter(round=>!round.example&&round.dataSource).map(round=>[round.key,round.dataSource]))
const activeSources=new Map(inspections.rounds.filter(round=>!['已更新','已取消'].includes(round.status)&&round.dataSource).map(round=>[round.key,round.dataSource]))
export const softwareShelfRows = ref(generateSoftwareData().map((row,index)=>({
  ...row,dataSource:row.dataSource || activeSources.get(versionKey(row)) || submittedSources.get(versionKey(row)) || (exampleKeys.has(versionKey(row))?'软件看护治理':SOURCE_OPTIONS[index % SOURCE_OPTIONS.length]),
})))
// 当前生效结果由更新审批发布，同名同版本历史记录使用稳定标识关联。
watch(() => inspections.assets, assets => {
  for (const row of softwareShelfRows.value) {
    const asset = assets[versionKey(row)]
    if (!asset) continue
    const published = asset.published
    for (const field of ['vulnCount','license','codeSize','lang','developer']) {
      if (published[field] !== undefined) row[field] = published[field]
    }
    row.shelfStatus = asset.shelfStatus
    const latest = asset.releases[0]
    if (asset.revision > 0) {
      row.reviewOpinion = latest.opinion
      const originals = asset.releases.find(release => release.id === 'original')?.reviewHistory || []
      row.reviewHistory = [...originals, ...asset.releases.filter(release => release.roundId).reverse().map(release => ({
        action:'更新入库',opinion:release.opinion,operator:release.operator,timestamp:release.at,
      }))]
    }
  }
}, { deep:true, immediate:true })

