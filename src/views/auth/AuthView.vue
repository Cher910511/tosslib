<template>
  <main class="auth-page" :class="{'invitation-page':isOrganizationInvite}">
    <div class="auth-background" :style="{backgroundImage:`url(${base}auth/login-background.png)`}" aria-hidden="true"></div>
    <div class="auth-column">
      <img class="auth-brand" :src="base+'auth/platform-logo.png'" alt="可信开源代码库，让代码更安全">
      <section class="auth-card" :aria-label="heading">
        <template v-if="done">
          <div class="result"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21"/><path d="m14 24 7 7 13-15"/></svg><h1>{{ done.title }}</h1><p>{{ done.text }}</p><button class="primary" @click="go('login')">返回登录</button></div>
        </template>
        <template v-else>
          <div class="form-heading"><h1 v-if="mode!=='login'||isOrganizationInvite">{{ heading }}</h1><div v-else class="tabs"><button :class="{active:loginType==='password'}" @click="switchLogin('password')">密码登录</button><button :class="{active:loginType==='email'}" @click="switchLogin('email')">邮箱登录</button></div><div v-if="mode==='register'" class="heading-login"><span>已有账号？</span><button class="link" @click="go('login')">{{ token?'加入组织':'点击登录' }}</button></div><div v-else-if="mode==='login'&&isOrganizationInvite" class="heading-login"><span>还没有账号？</span><button class="link" @click="go('register')">注册新账号</button></div><button v-else-if="mode==='reset'" class="link" @click="go('login')">返回登录</button></div>
          <div v-if="token&&!inviteCheck.ok" class="error" role="alert">{{ inviteCheck.reason }}，请联系组织管理员获取新链接。</div>
          <form v-else @submit.prevent="submit" novalidate>
            <div v-if="mode==='login'&&isOrganizationInvite" class="tabs invite-login-tabs"><button type="button" :class="{active:loginType==='password'}" @click="switchLogin('password')">密码登录</button><button type="button" :class="{active:loginType==='email'}" @click="switchLogin('email')">邮箱登录</button></div>
            <label v-if="mode==='register'||(mode==='login'&&loginType==='password')" class="field"><span>{{ mode==='register'?'用户名':'账号' }}</span><div class="input-shell"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3"/><path d="M5 21v-3a7 7 0 0 1 14 0v3"/></svg><input v-model.trim="form.username" :placeholder="mode==='register'?'请输入用户名（2–32个字符）':'请输入用户名或邮箱'" autocomplete="username" :maxlength="mode==='register'?32:254"></div></label>
            <label v-if="mode==='register' && isOrganizationInvite" class="field"><span>真实姓名 <small>（选填）</small></span><div class="input-shell"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3"/><path d="M5 21v-3a7 7 0 0 1 14 0v3"/></svg><input v-model.trim="form.realName" placeholder="请输入真实姓名（选填）" maxlength="30" autocomplete="name"></div><small>学生用户请填写真实姓名，方便老师审核。</small></label>
            <label v-if="mode!=='login'||loginType==='email'" class="field"><span>邮箱</span><div class="input-shell"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/></svg><input v-model.trim="form.email" type="email" placeholder="请输入邮箱地址（必填）" maxlength="254" autocomplete="email"></div></label>
            <label v-if="mode==='login'&&loginType==='password'" class="field"><span>{{ mode==='reset'?'新密码':'密码' }}</span><div class="input-shell"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg><input v-model="form.password" :type="showPassword?'text':'password'" :placeholder="mode==='login'?'请输入密码':'8–32位，大小写字母、数字、符号至少三类'" :autocomplete="mode==='login'?'current-password':'new-password'" maxlength="32"><button type="button" class="eye" :aria-label="showPassword?'隐藏密码':'显示密码'" @click="showPassword=!showPassword"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path v-if="!showPassword" d="m3 3 18 18"/></svg></button></div></label>
            <label v-if="mode!=='login'||loginType==='email'" class="field"><span>邮箱验证码<span v-if="mode==='login' && loginType==='password' && loginMail">（{{ maskEmail(loginMail) }}）</span></span><div class="input-shell"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 8 4v5c0 5-8 9-8 9s-8-4-8-9V7z"/><path d="m8 12 3 3 5-6"/></svg><input v-model.trim="form.code" placeholder="请输入6位验证码" maxlength="6" inputmode="numeric" autocomplete="one-time-code"><button class="send-code" type="button" :disabled="cooldown>0||busy" @click="sendCode">{{ cooldown>0?cooldown+'秒后重发':'获取验证码' }}</button></div></label>
            <label v-if="mode!=='login'" class="field"><span>{{ mode==='reset'?'新密码':'密码' }}</span><div class="input-shell"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg><input v-model="form.password" :type="showPassword?'text':'password'" :placeholder="mode==='login'?'请输入密码':'8–32位，大小写字母、数字、符号至少三类'" :autocomplete="mode==='login'?'current-password':'new-password'" maxlength="32"><button type="button" class="eye" :aria-label="showPassword?'隐藏密码':'显示密码'" @click="showPassword=!showPassword"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path v-if="!showPassword" d="m3 3 18 18"/></svg></button></div></label>
            <label v-if="mode!=='login'" class="field"><span>确认密码</span><div class="input-shell"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg><input v-model="form.confirmPassword" :type="showPassword?'text':'password'" placeholder="请再次输入密码" maxlength="32" autocomplete="new-password"></div></label>

            <p v-if="error" class="error" role="alert">{{ error }}</p><p v-if="notice" class="notice" role="status">{{ notice }}</p>
            <button type="submit" class="primary" :disabled="busy">{{ busy?'正在提交…':mode==='register'?'立即注册':mode==='reset'?'重置密码':token?'登录并加入组织':'登录' }}</button>
            <div class="form-links" v-if="mode==='login'"><button type="button" class="link" @click="go('reset')">忘记密码？</button><button v-if="!isOrganizationInvite" type="button" class="link" @click="go('register')">注册新账号</button></div>
          </form>
          <details class="demo"><summary>原型演示说明</summary><p>不发送真实邮件。获取验证码后使用123456，有效期5分钟。演示账号：admin，密码：Demo@123456，邮箱：admin@code.org。</p></details>
        </template>
      </section>
    </div>
    <footer>京ICP备05046678号-75 | 京公网安备11010802046617号</footer>
  </main>
</template>
<script setup>
import {ref,reactive,computed,watch,onUnmounted} from 'vue'
import {useRoute,useRouter} from 'vue-router'
import {maskEmail} from '../../data/securityPolicy.js'
import { USERS } from '../../data/orgData.js'
import {validateInvite,submitInviteRegistration,joinExistingViaInvite} from '../../data/inviteData.js'
import {normalizeEmail,validEmail,validPassword,findAccount,sendDemoCode,checkDemoCode,verifyPassword,registerDemo,resetDemoPassword,enterDemo,pendingRegistration} from '../../data/emailAuth.js'
const props=defineProps({organizationInvite:Boolean})
const base=import.meta.env.BASE_URL,route=useRoute(),router=useRouter()
const mode=computed(()=>route.name==='auth-register'||(route.name==='invite-register'&&route.query.mode!=='login')?'register':route.name==='auth-reset'?'reset':'login')
const token=computed(()=>String(route.params.token||route.query.invite||''))
const isOrganizationInvite=computed(()=>props.organizationInvite||!!token.value)
const inviteCheck=computed(()=>token.value?validateInvite(token.value):{ok:true})
const loginType=ref('password'),showPassword=ref(false),busy=ref(false),error=ref(''),notice=ref(''),done=ref(null),now=ref(Date.now()),sentUntil=ref(0)
const cooldown=computed(()=>Math.max(0,Math.ceil((sentUntil.value-now.value)/1000)))
const timer=setInterval(()=>now.value=Date.now(),500);onUnmounted(()=>clearInterval(timer))
const form=reactive({username:'',email:'',code:'',password:'',confirmPassword:'',realName:''})
const loginMail=computed(()=>loginType.value==='email'?normalizeEmail(form.email):findAccount(form.username)?.email || '')
const heading=computed(()=>mode.value==='register'?'注册账号':mode.value==='reset'?'找回密码':isOrganizationInvite.value?'加入组织':'登录')
const purpose=computed(()=>mode.value==='register'?'register':mode.value==='reset'?'reset':'login')
watch(()=>route.fullPath,()=>{Object.keys(form).forEach(k=>form[k]='');error.value='';notice.value='';done.value=null;showPassword.value=false})
watch([purpose,()=>normalizeEmail(form.email)],()=>{
 try{const code=JSON.parse(sessionStorage.getItem('tosslib-demo-code:'+purpose.value+':'+normalizeEmail(form.email))||'null');sentUntil.value=code?code.sentAt+60000:0}catch{sentUntil.value=0}
 now.value=Date.now()
})
function go(value){if(value==='register'&&token.value){router.push({name:'invite-register',params:{token:token.value}});return}const query=token.value?{invite:token.value}:{};router.push({name:value==='register'?'auth-register':value==='reset'?'auth-reset':'auth-login',query})}
function switchLogin(value){loginType.value=value;error.value='';notice.value='';form.code=''}
function sendCode(){try{error.value='';const email=mode.value==='login'?loginMail.value:normalizeEmail(form.email);if(mode.value==='login'&&!validEmail(email))throw Error('请输入正确的邮箱地址');if(mode.value==='register'&&findAccount(email))throw Error('该邮箱已绑定账号，请直接登录');sendDemoCode(email,purpose.value);sentUntil.value=Date.now()+60000;now.value=Date.now();notice.value='原型演示：验证码为123456，5分钟内有效，不发送真实邮件。'}catch(e){error.value=e.message}}
async function submit(){
 error.value='';notice.value='';busy.value=true
 try{
  const email=normalizeEmail(form.email)
  if(token.value&&!inviteCheck.value.ok)throw Error(inviteCheck.value.reason)
  if(mode.value==='login'){
   let user
   const identity=loginType.value==='password'?form.username:email
   if(pendingRegistration(identity))throw Error('注册申请待组织管理员审核，审核通过后方可登录')
   if(loginType.value==='password'){if(!form.username||!form.password)throw Error('请输入账号和密码');user=verifyPassword(form.username,form.password)}
   else{if(!validEmail(email))throw Error('请输入正确的邮箱地址');checkDemoCode(email,'login',form.code);user=findAccount(email);if(!user)throw Error('邮箱或验证码错误，请重新输入')}
   if(user.disabled||['disabled','禁用'].includes(user.status))throw Error('账号已被禁用，请联系平台管理员')
   if(token.value&&!USERS.some(u=>u.id===user.id))USERS.push(user)
   if(token.value){const joined=joinExistingViaInvite(token.value,user.id);if(!joined.ok)throw Error(joined.reason)}
   enterDemo(user)
   if(loginType.value==='email')checkDemoCode(user.email,'login',form.code,true)
   await router.push({path:'/software/workbench',query:{user:user.id}});return
  }
  if(!validEmail(email))throw Error('请输入正确的邮箱地址')
  if(!validPassword(form.password))throw Error('密码需为8–32位，大小写字母、数字、符号至少三类')
  if(form.password!==form.confirmPassword)throw Error('两次输入的密码不一致')
  checkDemoCode(email,purpose.value,form.code)
  if(mode.value==='reset'){const account=findAccount(email);if(account&&form.password===account.password)throw Error('新密码不能与当前密码相同');resetDemoPassword(email,form.password);checkDemoCode(email,'reset',form.code,true);done.value={title:'密码重置成功',text:'请使用新密码重新登录，账号原有权限和审核状态保持不变。'};return}
  if(!/^[a-zA-Z0-9_\-]{2,32}$/.test(form.username))throw Error('用户名需为2–32位字母、数字、下划线或短横线')
  if(findAccount(form.username)||findAccount(email))throw Error('用户名或邮箱已被占用，请直接登录')
  if(token.value){const res=submitInviteRegistration(token.value,{...form,email,emailVerified:true});if(!res.ok)throw Error(res.reason)}
  else registerDemo({username:form.username,password:form.password,email})
  checkDemoCode(email,'register',form.code,true)
  done.value={title:token.value?'注册申请已提交':'注册成功，等待审核',text:token.value?'已注册成功，等待组织管理员审核后方可登录！':'邮箱验证已完成，账号仍需管理员分配身份并审核后方可登录。'}
 }catch(e){error.value=e.message}finally{busy.value=false}
}
</script>
<style scoped>
.auth-page{position:relative;isolation:isolate;min-height:100vh;box-sizing:border-box;display:flex;align-items:center;justify-content:flex-end;padding:64px max(7vw,32px) 72px;font-family:system-ui,-apple-system,'PingFang SC','Microsoft YaHei',sans-serif;color:#303845}
.auth-background{position:fixed;inset:0;z-index:-1;pointer-events:none;background-color:#edf7ff;background-position:left center;background-size:cover;background-repeat:no-repeat}
.auth-column{flex-shrink:0;width:474px;max-width:100%;margin-right:7vw}.auth-brand{display:block;width:100%;height:auto;object-fit:contain;margin:0 0 52px}.auth-card{box-sizing:border-box;background:#fff;border:1px solid #dceafa;border-radius:12px;padding:30px 32px;box-shadow:0 6px 24px #1747850a}
.form-heading{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:26px}.heading-login{display:flex;align-items:center;gap:4px;font-size:12px;color:#8a919d;white-space:nowrap}.heading-login .link{font-size:12px}
.form-heading h1{font-size:17px;margin:0;font-weight:600}.tabs{display:flex;gap:25px}.tabs button{border:0;background:none;color:#8a919d;padding:0 0 8px;font:inherit;font-size:14px;cursor:pointer;border-bottom:2px solid transparent}.tabs button.active{border-color:#005bd4;color:#005bd4;font-weight:600}
.field{display:block;margin-bottom:16px}.field>span{display:block;font-size:12px;color:#606b7a;margin-bottom:7px}.field small{font-size:12px;color:#98a3b4;line-height:1.6}.input-shell{display:flex;align-items:center;border:1px solid #d5dce8;border-radius:4px;height:40px;overflow:hidden;background:white;gap:0}.input-shell:focus-within{border-color:#005bd4;box-shadow:0 0 0 2px #005bd40c}.input-shell>svg{width:15px;height:15px;margin:0 11px;color:#a4adbb;flex:none}.input-shell svg{stroke:currentColor;fill:none;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}.input-shell input{font:inherit;font-size:13px;border:0;outline:0;min-width:0;flex:1;height:100%;background:transparent;color:#303845;padding:0 8px 0 0;box-sizing:border-box}.input-shell input::placeholder{color:#a1aabb}.eye{background:none;border:0;cursor:pointer;padding:10px;color:#a4adbb;display:flex}.eye svg{width:16px;height:16px}.send-code{font:inherit;font-size:12px;color:#005bd4;background:none;border:0;border-left:1px solid #e5e9f0;padding:0 12px;white-space:nowrap;cursor:pointer}.send-code:disabled{color:#a4adbb;cursor:not-allowed}
.primary{background:#005bd4;color:white;border:0;border-radius:4px;min-height:44px;width:100%;font:inherit;font-size:14px;letter-spacing:2px;cursor:pointer;margin-top:7px}.primary:hover{background:#004cba}.primary:disabled{opacity:.55;cursor:wait}.link{color:#005bd4;border:0;background:none;cursor:pointer;font:inherit;font-size:13px;padding:0}.form-links{display:flex;justify-content:space-between;align-items:center;margin:16px 0 0;font-size:12px;color:#8a919d;gap:8px}.error{color:#cf334c;font-size:12px;line-height:1.6;background:#fff3f4;padding:8px 10px;border-radius:4px;margin:12px 0}.notice{color:#3976aa;background:#edf6ff;font-size:12px;line-height:1.6;padding:8px 10px}.login-security-note{font-size:12px;color:#8490a3;line-height:1.6;margin:0 0 16px}
.invite-note{font-size:12px;line-height:1.8;color:#63758c;background:#f3f7fc;padding:10px 12px;margin:0 0 18px}.demo{margin-top:20px;font-size:11px;color:#99a5b5}.demo summary{cursor:pointer}.demo p{line-height:1.7;margin-bottom:0}
.result{text-align:center;padding:22px 0}.result>svg{width:52px;height:52px;stroke:#00a26c;fill:#edf9f3;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.result h1{font-size:19px;margin:18px 0 10px}.result p{font-size:13px;line-height:1.8;color:#8490a3}.result button{margin-top:18px}
footer{position:absolute;bottom:18px;right:max(7vw,32px);width:474px;margin-right:7vw;text-align:center;font-size:11px;color:#9aaac0}
button:focus-visible{outline:2px solid #005bd4;outline-offset:3px}
@media(max-width:1000px){.auth-page{padding-right:5vw}.auth-column{margin-right:0;width:430px}footer{right:5vw;margin-right:0;width:430px}}
@media(max-width:640px){.auth-background{background-position:28% center}.auth-page{padding:35px 20px 65px;justify-content:center}.auth-column{width:100%}.auth-brand{max-width:360px;margin:0 auto 30px}.auth-card{padding:25px 22px}footer{position:static;width:auto;margin:18px 20px 0}.auth-page{flex-direction:column}footer{position:absolute;bottom:12px;right:0;left:0;font-size:10px}.tabs{gap:18px}}

/* 邀请页沿用设计稿：蓝色标题、行内提示及右上角切换入口。 */
.auth-page.invitation-page{height:100%;min-height:0;overflow-y:auto;flex-direction:column;align-items:flex-end;justify-content:flex-start}
.invitation-page .auth-column{width:474px;margin-top:auto;margin-bottom:auto}
.invitation-page footer{position:static;flex:none;margin-top:30px}
.invitation-page .form-heading{align-items:baseline;margin-bottom:28px}
.invitation-page .form-heading h1{position:relative;color:#005bd4;font-size:18px;padding-bottom:10px;white-space:nowrap}
.invitation-page .form-heading h1:after{content:'';position:absolute;bottom:0;left:0;right:0;height:3px;background:#005bd4;border-radius:2px}
.invitation-page .field>span{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.invitation-page .field{margin-bottom:20px}
.invitation-page .input-shell{height:44px}
.invitation-page .field>small{display:block;margin-top:6px}
.invitation-page .invite-note{background:transparent;padding:0;margin-bottom:20px;color:#8a919d}
.invitation-page .primary{margin-top:8px;min-height:48px;font-size:16px;letter-spacing:0}
.invite-login-tabs{margin-bottom:24px}
@media(max-width:1000px){.invitation-page .auth-column{width:430px}}
@media(max-width:640px){.invitation-page .auth-column{width:100%}.invitation-page .form-heading{gap:8px}.invitation-page .heading-login,.invitation-page .heading-login .link{font-size:11px}}
</style>
