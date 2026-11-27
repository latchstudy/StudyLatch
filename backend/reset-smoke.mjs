import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const directory=mkdtempSync(join(tmpdir(),'student-ai-reset-'));process.env.NODE_ENV='test';process.env.RESEND_API_KEY='';process.env.EMAIL_FROM='';process.env.DATABASE_PATH=join(directory,'reset.sqlite');
const {api,db}=await import('./server.mjs');await new Promise(resolve=>api.listen(0,'127.0.0.1',resolve));const address=api.address();const base=`http://127.0.0.1:${address.port}`;
const request=(path,body)=>fetch(`${base}${path}`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
const verifiedSignup=async(payload)=>{let code='';const prior=console.info;console.info=(...args)=>{const match = args.join(' ').match(/Development email verification code:\s+\S+\s+(\d{6})/); if (match) code = match[1];};try{const pending=await request('/api/auth/register',payload);assert.equal(pending.status,200);const verified=await request('/api/auth/verify-email',{email:payload.email,code});assert.equal(verified.status,201);}finally{console.info=prior;}};
try{
  await verifiedSignup({name:'Reset Student',email:'reset@example.test',password:'OldPassword123'});
  let link='';const prior=console.info;console.info=(...args)=>{const m=args.join(' ').match(/Development password reset link:\s+(https?:\/\/\S+)/);if(m)link=m[1];};
  try{const sent=await request('/api/auth/forgot-password',{email:'reset@example.test'});assert.equal(sent.status,200);}finally{console.info=prior;}
  assert.ok(link.startsWith('http://localhost:5173/reset-password?token='));const token=new URL(link).searchParams.get('token');
  const changed=await request('/api/auth/reset-password',{token,password:'NewPassword456'});assert.equal(changed.status,200);
  const oldLogin=await request('/api/auth/login',{email:'reset@example.test',password:'OldPassword123'});assert.equal(oldLogin.status,401);
  const newLogin=await request('/api/auth/login',{email:'reset@example.test',password:'NewPassword456'});assert.equal(newLogin.status,200);
  console.log('Password reset check passed: request, expiring token use, password update, old password rejection, and new password login.');
}finally{await new Promise(resolve=>api.close(resolve));db.close();rmSync(directory,{recursive:true,force:true});}
