import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, BookOpenCheck } from 'lucide-react';
import FormInput from '../../components/forms/FormInput';
import Button from '../../components/common/Button';

export default function ResetPasswordPage() {
  const [params]=useSearchParams();const navigate=useNavigate();const token=params.get('token')||'';
  const [password,setPassword]=useState('');const [confirm,setConfirm]=useState('');const [error,setError]=useState('');const [busy,setBusy]=useState(false);
  async function submit(event:React.FormEvent<HTMLFormElement>){event.preventDefault();setError('');if(password!==confirm){setError('Those passwords do not match.');return;}setBusy(true);try{const response=await fetch('/api/auth/reset-password',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({token,password})});const result=await response.json();if(!response.ok)throw new Error(result.error||'Unable to reset your password.');navigate('/login',{replace:true});}catch(reason){setError(reason instanceof Error?reason.message:'Unable to reset your password.');}finally{setBusy(false);}}
  return <main className="auth-screen"><section className="auth-panel"><div className="auth-mark"><BookOpenCheck/><span>Study Latch</span></div><span className="section-kicker">Account security</span><h1>Choose a new password.</h1><p className="auth-intro">The link is valid for 30 minutes. Choose a password you have not used here before.</p>{error&&<div className="auth-error" role="alert">{error}</div>}<form className="auth-form" onSubmit={submit}><FormInput label="New password" type="password" value={password} onChange={e=>setPassword(e.target.value)} autoComplete="new-password" minLength={10} required/><FormInput label="Confirm new password" type="password" value={confirm} onChange={e=>setConfirm(e.target.value)} autoComplete="new-password" minLength={10} required/><p className="password-note">Use at least 10 characters, including a letter and a number.</p><Button type="submit" variant="primary" size="lg" isLoading={busy} disabled={!token} className="auth-submit">Update password <ArrowRight size={18}/></Button></form>{!token&&<p className="auth-error">This reset link is missing its secure token. Request another link below.</p>}<p className="auth-switch"><Link to="/forgot-password">Request a new reset link</Link></p></section><aside className="auth-aside"><span className="section-kicker">Private by design</span><h2>Your account<br/>stays yours.</h2><p>Reset links expire quickly, and signing in on other devices is ended after your password changes.</p></aside></main>;
}


