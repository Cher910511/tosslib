<template>
  <InspectionModal :open="open" :title="success?'操作成功':mode==='password'?'重置密码':user.email?'修改邮箱':'绑定邮箱'" width="560px" @close="close">
    <div v-if="success" class="security-result"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21"/><path d="m14 24 7 7 13-15"/></svg><h3>{{ mode==='password'?'密码重置成功':'邮箱更新成功' }}</h3><p>为保障账号安全，请重新登录。</p></div>
    <form v-else class="security-form" @submit.prevent="confirm">
      <p class="security-note">{{ mode==='password'?'验证当前绑定邮箱后设置新密码。':'验证当前密码和邮箱后修改，新邮箱完成验证后才会替换原邮箱。' }}</p>
      <template v-if="mode==='email'">
        <label>当前密码<input v-model="form.password" type="password" maxlength="32" autocomplete="current-password" placeholder="请输入当前登录密码"></label>
        <template v-if="user.email"><label>原邮箱<input :value="maskEmail(user.email)" readonly aria-label="原邮箱"></label><label>原邮箱验证码<div class="code-row"><input v-model.trim="form.oldCode" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="请输入原邮箱验证码"><button type="button" :disabled="oldWait>0||busy" @click="send('old')">{{ oldWait?oldWait+'秒后重发':'获取验证码' }}</button></div></label></template>
        <label>新邮箱<input v-model.trim="form.newEmail" type="email" autocomplete="email" maxlength="254" placeholder="请输入新邮箱"></label>
        <label>新邮箱验证码<div class="code-row"><input v-model.trim="form.newCode" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="请输入新邮箱验证码"><button type="button" :disabled="newWait>0||busy" @click="send('new')">{{ newWait?newWait+'秒后重发':'获取验证码' }}</button></div></label>
      </template>
      <template v-else>
        <label>当前绑定邮箱<input :value="maskEmail(user.email)" readonly aria-label="当前绑定邮箱"></label>
        <label>邮箱验证码<div class="code-row"><input v-model.trim="form.code" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="请输入邮箱验证码"><button type="button" :disabled="oldWait>0||busy||!user.email" @click="send('reset')">{{ oldWait?oldWait+'秒后重发':'获取验证码' }}</button></div></label>
        <label>新密码<input v-model="form.newPassword" type="password" maxlength="32" autocomplete="new-password" placeholder="请输入新密码"></label>
        <label>确认新密码<input v-model="form.confirmPassword" type="password" maxlength="32" autocomplete="new-password" placeholder="请再次确认新密码"></label>
        <p class="security-note">8–32位，大小写字母、数字、符号至少包含三类，不含空格。</p>
      </template>
      <p class="security-help">原邮箱无法使用或尚未绑定？请联系平台管理员核验身份。</p>
      <p v-if="error" class="security-error" role="alert">{{ error }}</p><p v-if="notice" class="security-notice" role="status">{{ notice }}</p>
      <button type="submit" hidden tabindex="-1">确认</button>
    </form>
    <template #footer><template v-if="success"><button class="inspection-button primary" @click="close">重新登录</button></template><template v-else><button class="inspection-button" :disabled="busy" @click="close">取消</button><button class="inspection-button primary" :disabled="busy || (mode==='password'&&!user.email)" @click="confirm">{{ busy?'正在验证…':mode==='password'?'重置密码':'确认修改' }}</button></template></template>
  </InspectionModal>
</template>
<script setup>
import {ref,reactive,computed,watch,onUnmounted} from 'vue'
import {useRouter} from 'vue-router'
import InspectionModal from './InspectionModal.vue'
import {maskEmail} from '../../data/securityPolicy.js'
import {validEmail,normalizeEmail,findAccount,sendDemoCode,verifyPassword,changeDemoEmail,resetProfilePassword} from '../../data/emailAuth.js'
const props=defineProps({open:Boolean,mode:{type:String,default:'password'},user:{type:Object,required:true}}),emit=defineEmits(['close','updated']),router=useRouter()
const form=reactive({password:'',oldCode:'',newEmail:'',newCode:'',code:'',newPassword:'',confirmPassword:''}),error=ref(''),notice=ref(''),success=ref(false),busy=ref(false),now=ref(Date.now()),untilOld=ref(0),untilNew=ref(0)
const oldWait=computed(()=>Math.max(0,Math.ceil((untilOld.value-now.value)/1000))),newWait=computed(()=>Math.max(0,Math.ceil((untilNew.value-now.value)/1000)))
const timer=setInterval(()=>now.value=Date.now(),500);onUnmounted(()=>clearInterval(timer))
function remaining(mail,purpose){try{const v=JSON.parse(sessionStorage.getItem('tosslib-demo-code:'+purpose+':'+normalizeEmail(mail))||'null');return v?v.sentAt+60000:0}catch{return 0}}
watch(()=>props.open,on=>{if(!on)return;Object.keys(form).forEach(k=>form[k]='');error.value='';notice.value='';success.value=false;untilOld.value=remaining(props.user.email,(props.mode==='password'?'profile-reset:':'email-old:')+props.user.id);untilNew.value=0;now.value=Date.now()})
watch(()=>form.newEmail,()=>{untilNew.value=remaining(form.newEmail,'email-new:'+props.user.id);now.value=Date.now()})
function send(kind){
 error.value='';notice.value=''
 try{
  if(props.mode==='email')verifyPassword(props.user.username,form.password)
  const mail=kind==='new'?normalizeEmail(form.newEmail):props.user.email
  if(!validEmail(mail))throw Error('请输入正确的邮箱地址')
  if(kind==='new'){if(mail===normalizeEmail(props.user.email))throw Error('新邮箱不能与原邮箱相同');const found=findAccount(mail);if(found&&found.id!==props.user.id)throw Error('该邮箱已被占用')}
  const purpose=(kind==='new'?'email-new:':kind==='old'?'email-old:':'profile-reset:')+props.user.id
  sendDemoCode(mail,purpose);if(kind==='new')untilNew.value=Date.now()+60000;else untilOld.value=Date.now()+60000;now.value=Date.now()
  notice.value='原型演示验证码：123456，5分钟有效，不发送真实邮件。'
 }catch(e){error.value=e.message}
}
function confirm(){
 if(busy.value)return;error.value='';notice.value='';busy.value=true
 try{
  if(props.mode==='email')changeDemoEmail(props.user.id,form)
  else{if(form.newPassword!==form.confirmPassword)throw Error('两次输入的密码不一致');resetProfilePassword(props.user.id,{code:form.code,password:form.newPassword})}
  success.value=true;Object.keys(form).forEach(k=>form[k]='');emit('updated')
 }catch(e){error.value=e.message}finally{busy.value=false}
}
function close(){if(busy.value)return;emit('close');if(success.value)router.push({name:'auth-login'})}
</script>
<style scoped>
.security-form{display:grid;gap:16px}.security-form label{display:grid;gap:8px;font-size:13px;color:#374151}.security-form input{box-sizing:border-box;width:100%;min-width:0;border:1px solid #d5dce8;border-radius:5px;height:38px;padding:0 12px;font:inherit;font-size:13px;color:#374151}.security-form input:focus{outline:1px solid #005bd4}.security-form input[readonly]{background:#f6f8fb;color:#8490a3}.code-row{display:flex;gap:12px}.code-row input{flex:1}.code-row button{flex-shrink:0;min-width:102px;border:1px solid #d5dce8;border-radius:5px;background:white;color:#005bd4;padding:0 10px;font:inherit;font-size:12px;cursor:pointer}.code-row button:disabled{color:#9ca3af;cursor:not-allowed}.security-note,.security-help{font-size:12px;line-height:1.7;color:#8490a3;margin:0}.security-help{color:#657287}.security-error{font-size:13px;color:#c7334b;margin:0}.security-notice{font-size:12px;line-height:1.7;color:#3c79aa;background:#eff7ff;padding:8px 10px;margin:0}.security-result{text-align:center;padding:18px 0}.security-result svg{width:50px;height:50px;stroke:#00a26c;fill:#effaf6;stroke-width:2;stroke-linejoin:round;stroke-linecap:round}.security-result h3{font-size:18px}.security-result p{font-size:13px;color:#8490a3}
</style>
