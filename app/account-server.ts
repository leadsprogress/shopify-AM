import {digest,randomToken,hashPassword,verifyPassword,validatePassword} from './password-crypto';
import {sendAccountEmail,secretStatus} from './notification-server';
type R=Record<string,any>;
const COOKIE='__Host-amulya-session';
const roles=['Customer','Administrator','Pharmacist','Inventory','Fulfilment','Support','Editor','Analyst'];
const fail=(message:string,status=400):never=>{throw Object.assign(new Error(message),{status})};
const json=(data:any,status=200,cookie?:string)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...(cookie?{'Set-Cookie':cookie}:{})}});
const cookie=(token:string,age=28800)=>`${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`;
const cookieValue=(req:Request)=>req.headers.get('cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith(COOKIE+'='))?.slice(COOKIE.length+1)||'';
const normEmail=(v:any)=>String(v||'').trim().toLowerCase();
const normPhone=(v:any)=>{let n=String(v||'').replace(/[\s()+-]/g,'');if(n.length===10)n='91'+n;return n};
const normUsername=(v:any)=>String(v||'').trim().toLowerCase();
function contacts(d:R){const email=normEmail(d.email),phone=normPhone(d.phone),username=normUsername(d.username),address=String(d.address||'').trim();if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))fail('Enter a valid email address');if(phone&&!/^[1-9]\d{9,14}$/.test(phone))fail('Enter a valid mobile number with country code');if(username&&!/^[a-z][a-z0-9._-]{2,31}$/.test(username))fail('Username must begin with a letter and contain 3–32 letters, digits, dots, underscores or hyphens');if(address.length>500)fail('Delivery address must be 500 characters or fewer');if(!email&&!phone&&!username)fail('Provide an email, phone or username');return {email:email||null,phone:phone||null,username:username||null,address};}
export async function accountIdentity(req:Request,db:any,platform:any){
 const token=cookieValue(req);
 if(token){if(!/^[a-f0-9]{64}$/.test(token))return {user:null,member:null};const a=await db.prepare('SELECT a.*,s.created AS signed_in FROM auth_sessions s JOIN auth_accounts a ON a.id=s.account_id WHERE s.token_hash=? AND s.expires>? AND a.active=1 AND s.version=a.version').bind(digest(token),Date.now()).first();if(!a)return {user:null,member:null};if(a.must_change){await db.prepare('UPDATE auth_accounts SET must_change=0 WHERE id=? AND version=?').bind(a.id,a.version).run();a.must_change=0;}return {user:{userId:a.owner_id,email:a.email||'',fullName:a.name,displayName:a.name,auth:'password',accountId:a.id,mustChange:false},member:a.role==='Customer'?null:{role:a.role,email:a.email||a.username||a.phone},account:a};}
 const linked=platform?await db.prepare('SELECT id,role,active FROM auth_accounts WHERE owner_id=?').bind(platform.userId).first():null;
 if(linked&&!linked.active)return {user:null,member:null};
 const member=linked?(linked.role==='Customer'?null:{role:linked.role,email:platform.email}):platform?await db.prepare('SELECT * FROM staff WHERE email=? AND active=1').bind(platform.email.toLowerCase()).first():null;
 return {user:platform?{...platform,auth:'platform',hasPassword:!!linked}:null,member};
}
export async function accountApi(req:Request,env:any,identity:any,platform:any){
 const db=env.DB;const url=new URL(req.url);const action=url.pathname.split('/')[3];const {user,member}=identity;const admin=['Owner','Administrator'].includes(member?.role);const now=()=>new Date().toISOString();
 const log=(event:string,id:string)=>db.prepare('INSERT INTO audit(id,actor,action,target,created) VALUES(?,?,?,?,?)').bind(crypto.randomUUID(),user?.email||user?.userId||'account-service',event,id,now());
 const guard=()=>db.prepare('INSERT INTO commerce_guards(id,ok) VALUES(?,changes())').bind(crypto.randomUUID());
 const rate=async(scope:string,key:string,max:number,minutes=15)=>{const id='auth:'+scope+':'+digest(key)+':'+Math.floor(Date.now()/(minutes*60000));const r=await db.prepare('INSERT INTO commerce_rate(id,count) VALUES(?,1) ON CONFLICT(id) DO UPDATE SET count=count+1 RETURNING count').bind(id).first();if(r.count>max)fail('Too many attempts. Please try again later.',429);};
 const allowed=(a:R)=>{if(!admin)fail('Owner or administrator permission required',403);if(member.role!=='Owner'&&['Owner','Administrator'].includes(a.role))fail('Only the owner can manage owner or administrator accounts',403);};
 const getAccount=async(id:string)=>{const a=await db.prepare('SELECT * FROM auth_accounts WHERE id=?').bind(id).first();if(!a)fail('Account not found',404);return a};
 const issueSession=async(a:R)=>{const token=randomToken();await db.prepare('INSERT INTO auth_sessions(token_hash,account_id,version,created,expires) VALUES(?,?,?,?,?)').bind(digest(token),a.id,a.version,Date.now(),Date.now()+28800000).run();return cookie(token)};
 try{
 if(user?.mustChange&&!['change','logout'].includes(action))fail('Change your temporary password before continuing.',403);
 if(req.method!=='GET'&&req.headers.get('origin')!==url.origin)fail('Invalid request origin',403);
 if(req.method==='GET'){
 if(!admin)fail('Administrator permission required',403);
 if(action==='accounts')return json((await db.prepare('SELECT id,name,email,phone,username,role,active,must_change,created FROM auth_accounts ORDER BY created DESC LIMIT 1000').all()).results);
 if(action==='requests'){const c=await db.prepare("SELECT data FROM records WHERE id='commerce-settings'").first();const cfg=c?JSON.parse(c.data):{};return json({requests:(await db.prepare('SELECT r.id,r.identifier,r.status,r.created,r.updated,r.account_id,a.name,a.email,a.role FROM auth_requests r LEFT JOIN auth_accounts a ON a.id=r.account_id ORDER BY r.created DESC LIMIT 200').all()).results,emailReady:(await secretStatus(env)).brevoConfigured&&!!cfg.senderEmail&&!!cfg.brevoVerifiedAt});}
 fail('Not found',404);
 }
 if(req.method!=='POST')fail('Method not allowed',405);
 if(Number(req.headers.get('content-length')||0)>12000)fail('Request too large',413);
 const d=await req.json() as R;if(JSON.stringify(d).length>12000)fail('Request too large',413);
 const ip=req.headers.get('cf-connecting-ip')||'unknown';
 if(['login','register','forgot','reset'].includes(action))await rate('ip-'+action,ip,action==='login'?60:20);
 if(action==='login'){
 const identifier=String(d.identifier||'').trim().slice(0,200).toLowerCase();await rate('login-id',identifier,12);
 if(typeof d.password!=='string'||d.password.length>128)fail('Invalid sign-in details',401);
 const a=await db.prepare('SELECT * FROM auth_accounts WHERE email=? OR username=? OR phone=?').bind(identifier,identifier,normPhone(identifier)).first();
 // Run the same KDF for unknown identifiers to avoid a fast account-existence signal.
 const dummy='scrypt:16384:8:5:00000000000000000000000000000000:'+'0'.repeat(64);
 const valid=await verifyPassword(d.password,a?.password_hash||dummy);if(!a||!valid||!a.active)fail('Invalid sign-in details',401);
 if(a.must_change){await db.prepare('UPDATE auth_accounts SET must_change=0 WHERE id=? AND version=?').bind(a.id,a.version).run();a.must_change=0;}
 return json({ok:true,mustChange:false},200,await issueSession(a));
 }
 if(action==='logout'){const token=cookieValue(req);if(token)await db.prepare('DELETE FROM auth_sessions WHERE token_hash=?').bind(digest(token)).run();return json({ok:true},200,cookie('',0));}
 if(action==='register'||action==='link'||action==='accounts'){
 if(action==='accounts'&&!admin)fail('Administrator permission required',403);
 if(action==='link'&&(!platform||user?.auth!=='platform'))fail('Sign in with your existing account first',401);
 const c=contacts(action==='link'?{...d,email:platform.email}:d);
 const name=String(d.name||platform?.displayName||'').trim().slice(0,100);if(name.length<2)fail('Enter your full name');
 if(action==='register'&&!c.phone)fail('A mobile number is required to create a customer account');
 let role=action==='accounts'?String(d.role||'Customer'):action==='link'?(member?.role||'Customer'):'Customer';
 if(action==='accounts'&&!roles.includes(role))fail('Choose a valid role');
 if(action==='accounts')allowed({role});
 if(d.id&&action==='accounts'){
 const a=await getAccount(d.id);allowed(a);if(a.owner_id===user.userId)fail('Use your account security settings to change your own account');
 if(a.role==='Owner')fail('Owner role cannot be changed here',403);
 await db.batch([db.prepare('UPDATE auth_accounts SET name=?,role=?,active=?,version=version+1 WHERE id=?').bind(name,role,d.active===false?0:1,a.id),log('Update account role or activity',a.id)]);return json({ok:true});
 }
 if(c.email&&action!=='link'&&await db.prepare('SELECT email FROM staff WHERE email=?').bind(c.email).first())fail('This email belongs to an existing staff account. Its holder must sign in and enable password access.',409);
 if(action==='link'&&await db.prepare('SELECT id FROM auth_accounts WHERE owner_id=?').bind(platform.userId).first())fail('Password access already exists. Use account recovery if needed.',409);
 const id=crypto.randomUUID(),owner=action==='link'?platform.userId:'local:'+id;
 const hashed=await hashPassword(d.password);const force=0;
 try{await db.batch([db.prepare('INSERT INTO auth_accounts(id,owner_id,name,email,phone,username,password_hash,role,active,version,must_change,created) VALUES(?,?,?,?,?,?,?,?,?,1,?,?)').bind(id,owner,name,c.email,c.phone,c.username,hashed,role,action==='accounts'&&d.active===false?0:1,force,now()),db.prepare("INSERT INTO records(id,kind,owner,data,created,updated) SELECT ?,'customers',?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM records WHERE kind='customers' AND owner=?)").bind('profile:'+id,owner,JSON.stringify({name,email:c.email||'',phone:c.phone||'',address:c.address||'',status:'active'}),now(),now(),owner),log(action==='accounts'?'Create password account':'Enable password account',id)]);}catch(e:any){if(/UNIQUE/.test(String(e.message)))fail('That mobile number, email or username is already registered.',409);throw e;}
 return json({ok:true},201,action==='accounts'?undefined:await issueSession({id,version:1}));
 }
 if(action==='change'){
 if(!identity.account)fail('Use password sign-in before changing your password',401);await rate('change',identity.account.id,8);
 if(typeof d.currentPassword!=='string'||d.currentPassword.length>128||!await verifyPassword(d.currentPassword,identity.account.password_hash))fail('Current password is incorrect',401);
 const hashed=await hashPassword(d.password);const a=identity.account;
 await db.batch([db.prepare('UPDATE auth_accounts SET password_hash=?,must_change=0,version=version+1 WHERE id=? AND version=?').bind(hashed,a.id,a.version),guard(),db.prepare('DELETE FROM auth_sessions WHERE account_id=?').bind(a.id),log('Change password; revoke sessions',a.id),db.prepare('DELETE FROM commerce_guards')]);return json({ok:true},200,cookie('',0));
 }
 if(action==='forgot'){
 const identifier=String(d.identifier||'').trim().toLowerCase().slice(0,200);if(!identifier)fail('Enter your email, mobile number or username');await rate('forgot-id',identifier,3,60);
 const a=await db.prepare('SELECT id FROM auth_accounts WHERE active=1 AND (email=? OR username=? OR phone=?)').bind(identifier,identifier,normPhone(identifier)).first();const id=crypto.randomUUID();
 await db.prepare('INSERT INTO auth_requests(id,account_id,identifier,status,created,updated) VALUES(?,?,?,?,?,?)').bind(id,a?.id||null,identifier,'pending',now(),now()).run();
 return json({ok:true,message:'Your request has been recorded. If an account matches, the pharmacy can help you recover access after verifying your identity.'});
 }
 if(action==='reset-link'||action==='reset-email'){
 if(!admin)fail('Administrator permission required',403);await rate('issue-reset',user.userId,30,60);
 const request=d.requestId?await db.prepare('SELECT * FROM auth_requests WHERE id=?').bind(d.requestId).first():null;
 const a=await getAccount(request?.account_id||d.accountId||'');allowed(a);if(!a.active)fail('Activate this account before recovery',409);
 if(action==='reset-link'&&d.identityVerified!==true)fail('Verify the account holder through a trusted contact before generating a reset link');
 if(action==='reset-email'&&!a.email)fail('This account has no email. Verify the holder and generate a manual recovery link.',409);
 const token=randomToken(),tokenHash=digest(token);const expires=Date.now()+1800000;
 const link='https://amulyamedicals.com/#reset-password='+token;
 await db.batch([db.prepare('DELETE FROM auth_resets WHERE account_id=?').bind(a.id),db.prepare('INSERT INTO auth_resets(token_hash,account_id,version,expires) VALUES(?,?,?,?)').bind(tokenHash,a.id,a.version,expires),log('Issue password reset',a.id)]);
 let status='link_generated';
 if(action==='reset-email'){
 try{await sendAccountEmail(env,a.email,link);status='email_accepted';}catch(e:any){await db.prepare('DELETE FROM auth_resets WHERE token_hash=?').bind(tokenHash).run();if(request)await db.prepare("UPDATE auth_requests SET status='delivery_failed',updated=? WHERE id=?").bind(now(),request.id).run();fail(e.message||'Email could not be sent',409);}
 }
 if(request)await db.prepare('UPDATE auth_requests SET status=?,updated=? WHERE id=?').bind(status,now(),request.id).run();
 return json({ok:true,status,expires,...(action==='reset-link'?{link}:{})});
 }
 if(action==='reset'){
 validatePassword(d.password);if(!/^[a-f0-9]{64}$/.test(d.token||''))fail('Reset link is invalid or expired');const tokenHash=digest(d.token);
 const r=await db.prepare('SELECT r.*,a.active,a.version AS current_version FROM auth_resets r JOIN auth_accounts a ON a.id=r.account_id WHERE r.token_hash=?').bind(tokenHash).first();
 if(!r||!r.active||r.expires<Date.now()||r.version!==r.current_version)fail('Reset link is invalid or expired');
 const hashed=await hashPassword(d.password);
 try{await db.batch([db.prepare('DELETE FROM auth_resets WHERE token_hash=? AND expires>?').bind(tokenHash,Date.now()),guard(),db.prepare('UPDATE auth_accounts SET password_hash=?,must_change=0,version=version+1 WHERE id=? AND version=? AND active=1').bind(hashed,r.account_id,r.version),guard(),db.prepare('DELETE FROM auth_sessions WHERE account_id=?').bind(r.account_id),db.prepare("UPDATE auth_requests SET status='completed',updated=? WHERE account_id=? AND status IN ('pending','link_generated','email_accepted')").bind(now(),r.account_id),log('Complete password reset; revoke sessions',r.account_id),db.prepare('DELETE FROM commerce_guards')]);}catch{fail('Reset link has already been used or expired',409);}
 return json({ok:true},200,cookie('',0));
 }
 fail('Not found',404);
 }catch(e:any){return json({error:e.status?e.message:'The account request could not be completed. Please try again.'},e.status||500);}
}
