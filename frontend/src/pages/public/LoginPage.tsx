import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import FormInput from '../../components/forms/FormInput';
import Button from '../../components/common/Button';
import { useAuth } from '../../hooks/useAuth';
import { SITE } from '../../siteConfig';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = await login(email.trim(), password);
      navigate(`/${user.role}/dashboard`, { replace: true });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to sign in. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-screen">
      <section className="auth-panel">
        <Link to="/" className="auth-mark" aria-label="Study Latch home">
          <img src="/logo.jpg" alt="" />
          <span>Study Latch</span>
        </Link>
        <p className="auth-affiliation">{SITE.institution} <span>·</span> {SITE.affiliation}</p>
        <span className="section-kicker">Welcome back</span>
        <h1>Good to see you.</h1>
        <p className="auth-intro">Sign in to pick up where you left off.</p>

        {error && <div className="auth-error" role="alert">{error}</div>}
        {error.toLowerCase().includes('verify your email') && <p className="auth-switch auth-verify-hint">Your signup is waiting for email confirmation. <Link to="/register" state={{ email }}>Continue verification</Link></p>}

        <form onSubmit={submit} className="auth-form">
          <FormInput
            label="Email address"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            maxLength={254}
            required
          />
          <div className="auth-password">
            <FormInput
              label="Password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              className="auth-password-toggle"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          <div className="auth-meta auth-meta-end">
            <Link to="/forgot-password">Forgot password?</Link>
          </div>
          <Button type="submit" variant="primary" size="lg" isLoading={busy} className="auth-submit">
            Sign in <ArrowRight size={18} />
          </Button>
        </form>

        <p className="auth-switch">New to Study Latch? <Link to="/register">Create an account</Link></p>
        <div className="auth-privacy"><ShieldCheck size={17} /> Your account is protected with secure sign in.</div>
      </section>
      <aside className="auth-aside">
        <span className="section-kicker">A little more clarity</span>
        <h2>Your academic life,<br />in good order.</h2>
        <p>Courses, important dates, and campus updates in one thoughtful space.</p>
        <div className="auth-aside-lines">
          <span>Plan your week</span>
          <span>Stay on top of deadlines</span>
          <span>Keep moving forward</span>
        </div>
      </aside>
    </main>
  );
}


