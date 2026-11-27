import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { ArrowRight, Menu, X } from 'lucide-react';
import '../public-site.css';
import { SITE } from '../siteConfig';

const nav: [string, string][] = [['Features', '/#features'], ['How it works', '/#how-it-works'], ['About', '/about'], ['FAQ', '/faq'], ['Contact', '/contact']];

export default function PublicLayout() {
  const [open, setOpen] = useState(false);
  const { pathname, hash } = useLocation();

  useEffect(() => {
    setOpen(false);
    if (hash) setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }), 60);
    else window.scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <div className="ps">
      <header className="ps-header">
        <div className="ps-wrap ps-header-row">
          <Link to="/" className="ps-logo"><img src="/logo.jpg" alt="" className="ps-logo-img" />{SITE.name}</Link>
          <nav className="ps-nav">{nav.map(([l, to]) => <Link key={l} to={to}>{l}</Link>)}</nav>
          <div className="ps-header-actions">
            <Link to="/login" className="ps-link-login">Login</Link>
            <Link to="/register" className="ps-btn ps-btn-primary ps-btn-sm">Get started <ArrowRight size={16} /></Link>
            <button className="ps-burger" onClick={() => setOpen(!open)} aria-label="Menu">{open ? <X size={22} /> : <Menu size={22} />}</button>
          </div>
        </div>
        {open && <div className="ps-mobile">{nav.map(([l, to]) => <Link key={l} to={to}>{l}</Link>)}<Link to="/login">Login</Link></div>}
      </header>
      <main className="ps-main"><Outlet /></main>
      <footer className="ps-footer">
        <div className="ps-wrap ps-footer-grid">
          <div>
            <Link to="/" className="ps-logo ps-logo-light"><img src="/logo.jpg" alt="" className="ps-logo-img" />{SITE.name}</Link>
            <p>{SITE.institution} · Affiliated with {SITE.affiliation}<br />{SITE.address}</p>
          </div>
          <div><h4>Product</h4><Link to="/#features">Features</Link><Link to="/#how-it-works">How it works</Link><Link to="/faq">FAQ</Link></div>
          <div><h4>Company</h4><Link to="/about">About</Link><Link to="/contact">Contact</Link></div>
          <div><h4>Legal</h4><Link to="/privacy">Privacy Policy</Link><Link to="/terms">Terms and Conditions</Link></div>
          <div><h4>Account</h4><Link to="/login">Login</Link><Link to="/register">Register</Link><Link to="/forgot-password">Forgot password</Link></div>
        </div>
        <div className="ps-wrap ps-footer-bottom"><span>&copy; {new Date().getFullYear()} {SITE.creators.join(' and ')}. All rights reserved.</span><span><Link to="/privacy">Privacy</Link> - <Link to="/terms">Terms</Link></span></div>
      </footer>
    </div>
  );
}
