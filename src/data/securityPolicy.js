// 原型交互策略；不是生产认证服务，也不构成等保测评结论。
export const SECURITY_POLICY={codeLifetimeMs:5*60000,resendMs:60000,codeAttempts:5,dailyCodeLimit:10,passwordMin:8,passwordMax:32,loginAttempts:5,lockMs:15*60000}
export const maskEmail=value=>{const [name,host]=String(value||'').split('@');return host?name.slice(0,1)+'***@'+host:'未绑定邮箱'}
export const maskPhone=value=>{const v=String(value||'');return /^\d{11}$/.test(v)?v.slice(0,3)+'****'+v.slice(-4):v||'未填写'}
export function securityAudit(action,success,userId='',email=''){
 let list=[];try{list=JSON.parse(sessionStorage.getItem('tosslib-security-demo-events')||'[]')}catch{}
 list.push({at:new Date().toISOString(),action,success,userId,email:email?maskEmail(email):''})
 sessionStorage.setItem('tosslib-security-demo-events',JSON.stringify(list.slice(-200)))
}
export function assertLoginNotLocked(identity){
 const key='tosslib-demo-failures:'+String(identity).trim().toLowerCase();let state
 try{state=JSON.parse(sessionStorage.getItem(key)||'null')}catch{}
 if(state?.until>Date.now())throw Error('连续验证失败，账号暂时锁定，请15分钟后重试')
 return {key,state:state?.until&&state.until<=Date.now()?null:state}
}
export function loginFailure(identity){const {key,state}=assertLoginNotLocked(identity);const count=(state?.count||0)+1;sessionStorage.setItem(key,JSON.stringify({count,until:count>=SECURITY_POLICY.loginAttempts?Date.now()+SECURITY_POLICY.lockMs:0}));securityAudit('登录验证',false,'',identity.includes('@')?identity:'')}
export function clearLoginFailures(identity){sessionStorage.removeItem(assertLoginNotLocked(identity).key)}
