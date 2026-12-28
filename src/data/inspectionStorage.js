import { CFB } from 'xlsx'
import { gzipSync,gunzipSync } from 'fflate'

// 来源批量巡检包含大量历史快照，复用现有依赖压缩存储，兼容原 JSON 记录。
export function readInspectionState(text){
  if(!text)return null
  const record=JSON.parse(text)
  if(record.encoding==='gzip-v1'){
    const bytes=Uint8Array.from(atob(record.data),character=>character.charCodeAt(0))
    return JSON.parse(new TextDecoder().decode(gunzipSync(bytes)))
  }
  if(!['deflate-v1','deflate-v2'].includes(record.encoding))return record
  const bytes=Uint8Array.from(atob(record.data),character=>character.charCodeAt(0))
  bytes.l=0
  const decoded=JSON.parse(new TextDecoder().decode(CFB.utils._inflateRaw(bytes,record.size)))
  if(record.encoding==='deflate-v1')return decoded
  function restore(value){
    if(typeof value==='string'&&value.startsWith('\u0000'))return decoded.strings[Number(value.slice(1))]
    if(Array.isArray(value))return value.map(restore)
    if(value&&typeof value==='object')for(const key of Object.keys(value))value[key]=restore(value[key])
    return value
  }
  return restore(decoded.state)
}
export function writeInspectionState(state){
  const text=JSON.stringify(state)
  if(text.length<500000)return text
  const compressed=gzipSync(new TextEncoder().encode(text),{level:1})
  const chunks=[]
  for(let offset=0;offset<compressed.length;offset+=32768)chunks.push(String.fromCharCode(...compressed.subarray(offset,offset+32768)))
  return JSON.stringify({encoding:'gzip-v1',data:btoa(chunks.join(''))})
}
