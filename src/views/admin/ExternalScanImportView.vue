<template>
  <main class="gov-page">
    <div class="gov-content-hd"><div class="gov-content-info"><h2 class="gov-content-title">外部扫描结果上传</h2></div></div>
    <section class="gov-card upload-card">
      <div class="upload-heading"><h3>上传扫描结果</h3><div class="template-links"><a v-for="t in types" :key="t" class="gov-link" :href="templateUrl(t)" download>下载{{ t }}模板</a></div></div>
      <form v-if="!uploadedFile" class="upload-form" @submit.prevent="submit">
        <fieldset :disabled="busy"><legend>文件类型</legend><div class="choices"><label v-for="t in types" :key="t" :class="{selected:type===t}"><input type="radio" v-model="type" :value="t" @change="reset">{{ t }}</label></div></fieldset>
        <div class="file-field"><span class="field-label">上传文件<span class="required">*</span></span>
          <button type="button" class="drop" :disabled="busy" @click="picker.click()" @dragover.prevent @drop.prevent="choose($event.dataTransfer.files)">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6"/></svg>
            <strong>{{ file?.name || '点击选择文件或拖拽到此处' }}</strong>
            <span>{{ file ? size(file.size)+' · 点击重新选择' : '支持 .xlsx、.xls、.csv，不限制单个文件大小' }}</span>
          </button>
          <input ref="picker" hidden type="file" accept=".xlsx,.xls,.csv" :disabled="busy" @change="choose($event.target.files);$event.target.value=''">
          <p v-if="problem || checking || rows" class="validation" :class="{error:problem}" aria-live="polite">{{ problem || (checking?'正在校验文件…':'校验通过，共 '+rows+' 条数据') }}</p>
        </div>
        <div v-if="file && rows && !checking && !problem" class="uploaded-file" role="status">
          <svg class="uploaded-file-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h9l5 5v13H5zM14 3v5h5M8 13h8M8 17h5" /></svg>
          <div class="uploaded-file-info"><strong>{{ file.name }}</strong><span>{{ type }} · {{ size(file.size) }} · {{ rows }} 条数据</span></div>
          <button type="button" class="file-remove" :disabled="busy" @click="reset">删除</button>
        </div>
        <label class="remark-field"><span class="field-label">上传备注<span class="required">*</span></span><textarea v-model="remark" :disabled="busy" rows="4" maxlength="300" required placeholder="请填写本次更新范围及上传说明"></textarea><small>{{ remark.length }} / 300</small></label>
        <div class="upload-footer"><button type="button" class="gov-btn" :disabled="busy" @click="clearForm">重置</button><button type="submit" class="gov-btn gov-btn--primary" :disabled="!rows || checking || busy || !remark.trim()">{{ busy?'上传中…':'确认上传' }}</button></div>
      </form>
      <div v-else class="upload-result" role="status">
        <svg class="result-icon" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21"/><path d="m14 24 7 7 13-15"/></svg>
        <h3>您已上传成功</h3>
        <p>{{ uploadedFile.name }}</p>
        <p class="result-meta">{{ uploadedFile.type }} · {{ size(uploadedFile.size) }} · {{ uploadedFile.rows }} 条数据</p>
        <button type="button" class="gov-btn gov-btn--primary" @click="uploadAgain">再次上传</button>
      </div>
    </section>
  </main>
</template>
<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { USERS } from '../../data/orgData.js'
import { externalUploadResults } from '../../data/externalUploadState.js'
const route=useRoute(),base=import.meta.env.BASE_URL
const types=['软件','组件']
const templateUrl=t=>base+'templates/'+t+'导入模板-示例.xlsx'
const size=n=>n<1048576?Math.ceil(n/1024)+' KB':(n/1048576).toFixed(2)+' MB'
const picker=ref(),type=ref('软件'),file=ref(null),rows=ref(0),problem=ref(''),checking=ref(false),busy=ref(false),remark=ref(''),message=ref(''),uploadedFile=ref(null)
const uploadCacheKey=computed(()=>'tosslib-last-external-upload:'+(USERS.find(u=>u.id===route.query.user)||USERS[0]).id)
watch(uploadCacheKey,key=>{
  uploadedFile.value=externalUploadResults.get(key) || null
  if(types.includes(uploadedFile.value?.type))type.value=uploadedFile.value.type
},{immediate:true})
let selection=0
function reset(){selection++;file.value=null;rows.value=0;problem.value='';checking.value=false;message.value=''}
function clearForm(){reset();remark.value=''}
function uploadAgain(){externalUploadResults.delete(uploadCacheKey.value);uploadedFile.value=null;clearForm()}
async function choose(list) {
  if (busy.value || !list.length) return
  reset()
  const token=selection
  const f=list[0]
  if (list.length>1) return problem.value='请一次选择一个文件'
  file.value=f
  if (!/\.(xlsx?|csv)$/i.test(f.name)) return problem.value='请选择 .xlsx、.xls 或 .csv 文件'
  checking.value=true
  try {
    const [xlsx,buffer]=await Promise.all([import('xlsx'),f.arrayBuffer()])
    if (selection!==token) return
    const software=type.value==='软件'
    const workbook=xlsx.read(buffer)
    const sheet=workbook.Sheets[/\.csv$/i.test(f.name)?workbook.SheetNames[0]:software?'软件详情汇总':'组件导入模板']
    const headers=software?['软件名称','软件版本','托管地址','主许可证','依赖清单','历史漏洞信息','恶意代码']
      :['组件名称','组件版本','编程语言','包管理平台','主许可证','依赖清单','漏洞信息']
    const [head=[],...data]=sheet?xlsx.utils.sheet_to_json(sheet,{header:1,blankrows:false}):[]
    if (!headers.every(h=>head.some(v=>String(v).trim()===h))) {
      problem.value='工作表或表头与'+type.value+'模板不符，请核对文件类型。'
      return
    }
    rows.value=data.filter(row=>row.some(v=>String(v??'').trim())).length
    if (!rows.value) problem.value='请填写扫描结果后再上传'
  } catch {
    if (selection===token) problem.value='无法读取文件，请检查 Excel 是否损坏或加密。'
  } finally {
    if (selection===token) checking.value=false
  }
}

async function submit(){
  if(!rows.value || checking.value || busy.value || !remark.value.trim())return
  busy.value=true;problem.value='';message.value=''
  try{
    const author=(USERS.find(u=>u.id===route.query.user)||USERS[0]).name
    const params=new URLSearchParams({name:file.value.name,type:type.value,rows:rows.value,author})
    const res=await fetch(base+'api/scan-files?'+params,{method:'POST',body:file.value,headers:{'X-Scan-Files':'1','X-Scan-Remark':encodeURIComponent(remark.value.trim())}})
    if(!res.headers.get('content-type')?.includes('application/json'))throw new Error('上传服务不可用，请联系平台管理员。')
    const record=await res.json()
    if(!res.ok)throw new Error(record.error || '上传失败，请重试。')
    uploadedFile.value={name:file.value.name,type:type.value,size:file.value.size,rows:rows.value,...record}
    externalUploadResults.set(uploadCacheKey.value,uploadedFile.value)
    clearForm()
    message.value='已成功上传「'+record.name+'」。'
  }catch(e){problem.value=e.message}
  finally{busy.value=false}
}
</script>
<style scoped src="../../styles/governance.css"></style>
<style scoped>
.gov-content-desc{margin:6px 0 0;line-height:1.7}
.upload-card{padding:24px;min-width:0;box-sizing:border-box}
.upload-heading{display:flex;justify-content:space-between;align-items:center;gap:16px;padding-bottom:20px;border-bottom:1px solid #e8edf3}
.upload-heading h3{margin:0;font-size:14px;font-weight:600;color:#374151}
.template-links{display:flex;gap:20px;flex-wrap:wrap;font-size:13px}
.upload-form{width:100%;min-width:0;box-sizing:border-box;padding-top:24px}
fieldset{border:0;padding:0;margin:0 0 24px;min-width:0}
legend,.field-label{font-size:13px;color:#374151;margin-bottom:10px;display:block}
.choices{display:flex;gap:12px}.choices label{display:flex;align-items:center;gap:8px;border:1px solid #d8dfeb;border-radius:6px;padding:10px 28px;font-size:13px;cursor:pointer}
.choices .selected{color:#075bd8;border-color:#075bd8;background:#f4f8ff}input{accent-color:#075bd8}
.required{color:#ef4444;margin-left:4px}.file-field{margin-bottom:24px}
.drop{display:flex;width:100%;min-height:170px;padding:24px;box-sizing:border-box;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:#f8fbff;border:1px dashed #abc4e6;border-radius:8px;cursor:pointer;font:inherit}
.drop:hover{border-color:#075bd8}.drop:disabled{opacity:.6;cursor:not-allowed}.drop svg{width:30px;height:30px;fill:none;stroke:#075bd8;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.drop strong{font-size:14px;font-weight:500;color:#075bd8;max-width:100%;overflow-wrap:anywhere}.drop span{font-size:12px;color:#7b8494}
.validation,.success{font-size:13px;line-height:1.7;color:#087a60;margin:10px 0 0}.error{color:#cc3244}
.remark-field{display:block}.remark-field textarea{width:100%;box-sizing:border-box;border:1px solid #d8dfeb;border-radius:6px;padding:10px 12px;font:inherit;font-size:13px;line-height:1.7;resize:vertical;color:#374151}.remark-field textarea:focus{outline:1px solid #075bd8}.remark-field small{display:block;text-align:right;color:#9ca3af;font-size:12px;margin-top:6px}
.upload-footer{display:flex;justify-content:flex-end;gap:12px;border-top:1px solid #e8edf3;padding-top:20px;margin-top:24px}
.uploaded-file{display:flex;align-items:center;gap:12px;padding:14px 16px;border:1px solid #dce5ef;border-radius:8px;background:#fafcfe;margin:0 0 24px;min-width:0}
.uploaded-file svg{fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;flex-shrink:0}
.uploaded-file-icon{width:28px;height:28px;color:#075bd8}
.uploaded-file-info{display:grid;gap:5px;flex:1;min-width:0}.uploaded-file-info strong{font-size:13px;font-weight:500;color:#374151;overflow-wrap:anywhere}.uploaded-file-info span{font-size:12px;color:#7b8494}
.file-remove{border:0;background:transparent;color:#075bd8;font:inherit;font-size:13px;padding:4px 0 4px 12px;cursor:pointer;flex-shrink:0}.file-remove:hover{text-decoration:underline}.file-remove:disabled{opacity:.5;cursor:not-allowed}
.uploaded-file-status{display:flex;align-items:center;gap:5px;flex-shrink:0;font-size:12px;color:#087a60}.uploaded-file-status svg{width:16px;height:16px}
.upload-result{min-height:360px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;padding:40px 16px}
.result-icon{width:60px;height:60px;fill:#edf8f3;stroke:#079466;stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}.upload-result h3{font-size:20px;color:#374151;margin:4px 0}.upload-result p{margin:0;font-size:14px;color:#64748b;overflow-wrap:anywhere;max-width:100%}.upload-result .result-meta{font-size:13px;color:#9ca3af}.upload-result button{margin-top:10px}
@media(max-width:620px){.uploaded-file{flex-wrap:wrap}.upload-card{padding:16px}.upload-heading{align-items:flex-start;flex-direction:column}.drop{padding:18px}.template-links{gap:16px}}
</style>
