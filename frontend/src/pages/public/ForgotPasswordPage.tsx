import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpenCheck, ShieldCheck } from 'lucide-react';
import FormInput from '../../components/forms/FormInput';
import Button from '../../components/common/Button';

export default function ForgotPasswordPage(){
  const[email,setEmail]=useState('');const[submitted,setSubmitted]=useState(false);const[busy,setBusy]=useState(false);const[error,setError]=useState('');
  async function submit(event:React.FormEvent<HTMLFormElement>){event.preventDefault();setBusy(true);setError('');try{const response=await fetch('/api/auth/forgot-password',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email})});const result=await response.json();if(!response.ok)throw new Error(result.error||'Unable to send reset instructions.');setSubmitted(true);}catch(reason){setError(reason instanceof Error?reason.message:'Unable to send reset instructions.');}finally{setBusy(false);}}
  return <main className="auth-screen"><section className="auth-panel"><div className="auth-mark"><BookOpenCheck/><span>Study Latch</span></div><span className="section-kicker">Account recovery</span><h1>{submitted?'Check your inbox.':'Forgot your password?'}</h1><p className="auth-intro">{submitted?'If an account exists for that email, reset instructions are on the way.':'Enter the email address for your account and we will send a secure reset link.'}</p>{error&&<div className="auth-error" role="alert">{error}</div>}{!submitted&&<form onSubmit={submit} className="auth-form"><FormInput label="Email address" type="email" value={email} onChange={event=>setEmail(event.target.value)} autoComplete="email" required/><Button type="submit" variant="primary" size="lg" isLoading={busy} className="auth-submit">Send reset link <ArrowRight size={18}/></Button></form>}<p className="auth-switch"><Link to="/login">Return to sign in</Link></p><div className="auth-privacy"><ShieldCheck size={17}/> Reset links expire after 30 minutes.</div></section><aside className="auth-aside"><span className="section-kicker">Secure account recovery</span><h2>A fresh start,<br/>when you need one.</h2><p>Reset links are private, time limited, and stop working after your password is changed.</p></aside></main>;
}


