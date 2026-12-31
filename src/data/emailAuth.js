// 仅用于交互原型，不连接真实认证或邮件服务。
import {ref} from 'vue'
import { getAllAccounts, isAccountDisabled } from './accountData.js'
import { USERS } from './orgData.js'
import { getRegisteredUsers } from './inviteData.js'
import { getMembershipDetails } from './orgMembershipData.js'
import { getMemberRolesOf } from './permissionData.js'
import { SECURITY_POLICY,securityAudit,assertLoginNotLocked,loginFailure,clearLoginFailures } from './securityPolicy.js'
const KEY='tosslib-email-auth-demo'
const read=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch{return {}}}
const profileRevision=ref(0)
const write=data=>{localStorage.setItem(KEY,JSON.stringify(data));profileRevision.value++}
export const normalizeEmail=v=>String(v||'').trim().toLowerCase()
export const validEmail=v=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)&&v.length<=254
export const validPassword=v=>v.length>=SECURITY_POLICY.passwordMin&&v.length<=SECURITY_POLICY.passwordMax&&!/\s/.test(v)&&[/[a-z]/,/[A-Z]/,/\d/,/[^a-zA-Z0-9]/].filter(re=>re.test(v)).length>=3
export function accounts(){
 void profileRevision.value
 const saved=read();const users=[...getAllAccounts(),...(saved.users||[])]
 return [...new Map(users.map(u=>[u.id,{...u,...saved.profiles?.[u.id],email:saved.profiles?.[u.id]?.email||u.email||(u.id==='user-super-1'?'admin@code.org':'')}])).values()]
}
export const findAccount=value=>accounts().find(u=>[u.username,u.email].some(v=>v&&v.toLowerCase()===String(value).trim().toLowerCase()))
export function sendDemoCode(email,purpose){
 email=normalizeEmail(email);if(!validEmail(email))throw Error('请输入正确的邮箱地址')
 const key='tosslib-demo-code:'+purpose+':'+email;const prior=JSON.parse(sessionStorage.getItem(key)||'null');const now=Date.now()
 if(prior&&now-prior.sentAt<SECURITY_POLICY.resendMs)throw Error('验证码发送频繁，请稍后重试')
 const dailyKey='tosslib-code-daily:'+new Date().toISOString().slice(0,10)+':'+email;const count=Number(sessionStorage.getItem(dailyKey)||0)
 if(count>=SECURITY_POLICY.dailyCodeLimit)throw Error('今日验证码请求已达上限，请明日再试')
 sessionStorage.setItem(dailyKey,String(count+1))
 sessionStorage.setItem(key,JSON.stringify({sentAt:now,expiresAt:now+SECURITY_POLICY.codeLifetimeMs,attempts:0}));securityAudit('请求邮箱验证码',true,'',email);return '123456'
}
export function checkDemoCode(email,purpose,code,consume=false){
 const key='tosslib-demo-code:'+purpose+':'+normalizeEmail(email);let record
 try{record=JSON.parse(sessionStorage.getItem(key)||'null')}catch{}
 if(!record||record.expiresAt<Date.now())throw Error('验证码未发送或已过期，请重新获取')
 if(record.attempts>=SECURITY_POLICY.codeAttempts)throw Error('验证码输入错误次数过多，请重新获取')
 if(code!=='123456'){securityAudit('邮箱验证码验证',false,'',email);record.attempts++;sessionStorage.setItem(key,JSON.stringify(record));throw Error('验证码错误，请重新输入')}
 if(consume)sessionStorage.removeItem(key)
}
export function loginAllowed(user){
 if(isAccountDisabled(user.id)||user.disabled||user.status==='disabled'||user.status==='禁用')throw Error('账号已被禁用，请联系平台管理员')
 const hasOrg=getMembershipDetails(user.id).length>0
 if(!hasOrg&&!getMemberRolesOf(user.id).length&&!user.platformRoles?.length&&user.role!=='superadmin')throw Error('账号暂无可用身份，请通过组织邀请链接加入组织')
}
export function verifyPassword(value,password){
 const user=findAccount(value)
 const identity=user?.id || String(value)
 assertLoginNotLocked(identity)
 if(!user||password!==(user.password||'Demo@123456')){loginFailure(identity);throw Error('账号或密码错误')}
 return user
}
export function registerDemo(profile){
 if(findAccount(profile.username))throw Error('该用户名已被占用')
 if(findAccount(profile.email))throw Error('该邮箱已绑定其他账号')
 const state=read();const user={...profile,id:'user-email-'+Date.now(),name:profile.username,role:'member',platformRoles:[],emailVerified:true,orgIds:[],status:'pending'}
 state.users||=[];state.users.push(user);write(state);return user
}
export function resetDemoPassword(email,password){
 const user=findAccount(email);if(!user)throw Error('该邮箱尚未绑定账号，请联系管理员补充邮箱')
 const state=read();state.profiles||={};state.profiles[user.id]={...state.profiles[user.id],password};write(state)
 sessionStorage.removeItem('tosslib-auth-user')
 securityAudit('重置密码',true,user.id,email)
}
export function enterDemo(user){
 if(user.status==='pending')throw Error('账号尚未审核通过，请等待管理员审核')
 loginAllowed(user)
 if(!USERS.some(u=>u.id===user.id))USERS.push(user)
 clearLoginFailures(user.id)
 const state=read();state.profiles||={};state.profiles[user.id]={...state.profiles[user.id],emailVerified:true};write(state)
 sessionStorage.setItem('tosslib-auth-user',user.id)
 securityAudit('登录',true,user.id,user.email)
}

export function pendingRegistration(value){
 try{const data=JSON.parse(localStorage.getItem('tosslib_registration_requests')||'{}');return (Array.isArray(data)?data:data.list||[]).some(r=>r.status==='pending'&&[r.username,r.email].some(v=>v&&v.toLowerCase()===String(value).trim().toLowerCase()))}catch{return false}
}

export function saveDemoProfile(userId,values){
 const state=read();state.profiles||={};const safe={};
 for(const key of ['name','phone','avatar'])if(values[key]!==undefined)safe[key]=values[key]
 state.profiles[userId]={...state.profiles[userId],...safe};write(state)
}
export function changeDemoEmail(userId,{password,oldCode,newEmail,newCode}){
 const user=accounts().find(u=>u.id===userId)
 if(!user)throw Error('账号不存在')
 verifyPassword(user.username,password)
 const email=normalizeEmail(newEmail)
 if(!validEmail(email))throw Error('请输入正确的新邮箱')
 if(email===normalizeEmail(user.email))throw Error('新邮箱不能与原邮箱相同')
 if(accounts().some(u=>u.id!==userId&&normalizeEmail(u.email)===email)||pendingRegistration(email))throw Error('该邮箱已被占用')
 if(user.email)checkDemoCode(user.email,'email-old:'+userId,oldCode)
 checkDemoCode(email,'email-new:'+userId,newCode)
 const state=read();state.profiles||={};state.profiles[userId]={...state.profiles[userId],email,emailVerified:true,changedAt:new Date().toISOString()};write(state)
 if(user.email)checkDemoCode(user.email,'email-old:'+userId,oldCode,true)
 checkDemoCode(email,'email-new:'+userId,newCode,true)
 sessionStorage.removeItem('tosslib-auth-user')
 securityAudit('变更绑定邮箱',true,userId,email)
}
export function resetProfilePassword(userId,{code,password}){
 const user=accounts().find(u=>u.id===userId)
 if(!user?.email)throw Error('请先验证绑定邮箱；无法绑定时请联系管理员核验身份')
 if(!validPassword(password))throw Error('密码需8–32位，大小写字母、数字、符号至少包含三类，且不能包含空格')
 if(password===(user.password||'Demo@123456'))throw Error('新密码不能与当前密码相同')
 checkDemoCode(user.email,'profile-reset:'+userId,code)
 resetDemoPassword(user.email,password)
 checkDemoCode(user.email,'profile-reset:'+userId,code,true)
}
