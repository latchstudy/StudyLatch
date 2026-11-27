import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, MailCheck, ShieldCheck } from 'lucide-react';
import FormInput from '../../components/forms/FormInput';
import Button from '../../components/common/Button';
import FormSelect from '../../components/forms/FormSelect';
import { useAuth } from '../../hooks/useAuth';
import { SITE } from '../../siteConfig';
import type { User } from '../../types';
import { API_BASE_URL } from '../../siteConfig';

type SignupStep = 'details' | 'verify' | 'pending';

async function readApiResponse(response: Response) {
  const responseText = await response.text();
  if (!responseText.trim()) {
    if (response.status === 404) throw new Error('The signup API route was not found on this website. Connect this site to the Study Latch API and try again.');
    throw new Error(response.ok
      ? 'The server returned an empty response. Please try again.'
      : `The server could not complete signup (error ${response.status}). Please try again shortly.`);
  }
  try {
    return JSON.parse(responseText) as { error?: string; message?: string; user?: User; pending?: boolean };
  } catch {
    if (response.status === 404) throw new Error('The signup API route was not found on this website. Connect this site to the Study Latch API and try again.');
    throw new Error(response.status >= 500
      ? 'The signup service is temporarily unavailable. Please try again shortly.'
      : 'The signup service returned an unexpected response. Please refresh and try again.');
  }
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const pendingEmail = (location.state as { email?: string } | null)?.email ?? '';
  const { acceptUser } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState(pendingEmail);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [code, setCode] = useState('');
  const [role, setRole] = useState('student');
  const [step, setStep] = useState<SignupStep>(pendingEmail ? 'verify' : 'details');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);

  const passwordLongEnough = password.length >= 10;
  const passwordHasLetter = /[A-Za-z]/.test(password);
  const passwordHasNumber = /[0-9]/.test(password);

  async function requestCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(''); setMessage('');
    if (!passwordLongEnough || !passwordHasLetter || !passwordHasNumber) {
      setError('Choose a password with at least 10 characters, including a letter and a number.'); return;
    }
    if (password !== confirm) { setError('Those passwords do not match.'); return; }
    setBusy(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), password, role }),
      });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.error || 'Unable to send the verification code. Please try again.');
      setStep('verify'); setMessage(result.message || `Enter the 6-digit code sent to ${email.trim()}.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to send the verification code. Please try again.');
    } finally { setBusy(false); }
  }

  async function verifyEmail(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setBusy(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/verify-email`, {
        method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), code }),
      });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.error || 'Unable to verify this code.');
      if (result.pending) { setMessage(result.message || 'Your email is verified. An administrator must approve your professor account before you can sign in.'); setStep('pending'); return; }
      if (!result.user) throw new Error('The server could not finish creating your account. Please try again.');
      acceptUser(result.user);
      navigate(`/${result.user.role}/dashboard`, { replace: true });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to verify this code.');
    } finally { setBusy(false); }
  }

  async function resendCode() {
    setError(''); setMessage(''); setResending(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/resend-verification`, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.error || 'Unable to resend the verification code.');
      setMessage(result.message || `A new code was sent to ${email.trim()}.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to resend the verification code.');
    } finally { setResending(false); }
  }

  return (
    <main className="auth-screen auth-screen-register">
      <section className="auth-panel">
        <Link to="/" className="auth-mark" aria-label="Study Latch home">
          <img src="/logo.jpg" alt="" />
          <span>Study Latch</span>
        </Link>
        <p className="auth-affiliation">{SITE.institution} <span>·</span> {SITE.affiliation}</p>
        {step !== 'pending' && <div className="auth-steps" aria-label={`Step ${step === 'details' ? 1 : 2} of 2`}>
          <span className={step === 'details' ? 'active' : 'complete'}><b>{step === 'details' ? '1' : <Check size={14} />}</b>Your details</span>
          <i />
          <span className={step === 'verify' ? 'active' : ''}><b>2</b>Verify email</span>
        </div>}

        {step === 'details' && <>
          <span className="section-kicker">Your next chapter</span>
          <h1>Create your account.</h1>
          <p className="auth-intro">Add your details first. We’ll email you a code before creating your account.</p>
          {error && <div className="auth-error" role="alert">{error}</div>}
          <form onSubmit={requestCode} className="auth-form">
            <FormInput label="Full name" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" minLength={2} maxLength={100} required />
            <FormInput label="Email address" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" maxLength={254} required />
            <div className="auth-password">
              <FormInput label="Password" type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" minLength={10} maxLength={128} aria-describedby="password-guide" required />
              <button type="button" className="auth-password-toggle" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
            </div>
            <ul className="password-rules" id="password-guide" aria-label="Password requirements">
              <li className={passwordLongEnough ? 'met' : ''}><Check size={15} /> At least 10 characters</li>
              <li className={passwordHasLetter ? 'met' : ''}><Check size={15} /> Includes a letter</li>
              <li className={passwordHasNumber ? 'met' : ''}><Check size={15} /> Includes a number</li>
            </ul>
            <div className="auth-password">
              <FormInput label="Confirm password" type={showConfirm ? 'text' : 'password'} value={confirm} onChange={(event) => setConfirm(event.target.value)} autoComplete="new-password" minLength={10} maxLength={128} required />
              <button type="button" className="auth-password-toggle" onClick={() => setShowConfirm((visible) => !visible)} aria-label={showConfirm ? 'Hide confirmation password' : 'Show confirmation password'}>{showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}</button>
            </div>
            <FormSelect label="I am a" value={role} onChange={(event) => setRole(event.target.value)} options={[{ label: 'Student', value: 'student' }, { label: 'Professor (needs admin approval)', value: 'professor' }]} />
            <Button type="submit" variant="primary" size="lg" isLoading={busy} className="auth-submit"><span className="auth-button-content">Continue with email <ArrowRight size={18} /></span></Button>
          </form>
          <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
          <div className="auth-privacy"><ShieldCheck size={17} /> Your password is never stored in readable form.</div>
        </>}

        {step === 'verify' && <>
          <span className="auth-verify-icon"><MailCheck size={25} /></span>
          <span className="section-kicker">One quick check</span>
          <h1>Check your email.</h1>
          <p className="auth-intro">Enter the 6-digit code we sent to <strong>{email}</strong>. The code expires in 10 minutes.</p>
          {message && <div className="auth-success" role="status">{message}</div>}
          {error && <div className="auth-error" role="alert">{error}</div>}
          <form onSubmit={verifyEmail} className="auth-form">
            <FormInput label="Verification code" type="text" value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} placeholder="000000" className="auth-code-field" required />
            <Button type="submit" variant="primary" size="lg" isLoading={busy} disabled={code.length !== 6} className="auth-submit"><span className="auth-button-content">Verify and create account <ArrowRight size={18} /></span></Button>
          </form>
          <div className="auth-resend"><span>Didn’t get the email?</span><button type="button" onClick={resendCode} disabled={resending}>{resending ? 'Sending…' : 'Resend code'}</button></div>
          <button type="button" className="auth-back" onClick={() => { setError(''); setMessage(''); setStep('details'); }}><ArrowLeft size={15} /> Edit signup details</button>
        </>}

        {step === 'pending' && <>
          <span className="auth-verify-icon"><ShieldCheck size={25} /></span>
          <span className="section-kicker">Email verified</span>
          <h1>Thanks, {name.split(' ')[0]}.</h1>
          <p className="auth-intro">{message}</p>
          <div className="auth-success" role="status">Your email is confirmed. We’ll let you know when your professor account is approved.</div>
          <Link to="/login" className="auth-submit auth-submit-link">Return to sign in <ArrowRight size={18} /></Link>
        </>}
      </section>
      <aside className="auth-aside">
        <span className="section-kicker">A space of your own</span>
        <h2>Make every<br />week feel clearer.</h2>
        <p>Keep the important things close and spend more energy on what brought you here.</p>
        <div className="auth-aside-lines"><span>Courses and class details</span><span>Deadlines and exam dates</span><span>Notices from your college</span></div>
      </aside>
    </main>
  );
}
