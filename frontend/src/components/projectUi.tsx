import { useState } from 'react';
import { Copy, Check } from 'lucide-react';

export const fmtDate = (v: string) => new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(v));

export function daysLeft(v: string) {
  const d = Math.ceil((new Date(v).getTime() - Date.now()) / 86400000);
  if (d < 0) return 'Deadline passed';
  if (d === 0) return 'Due today';
  return d === 1 ? '1 day left' : `${d} days left`;
}

export function CopyCode({ code }: { code: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button type="button" className="pj-copy" onClick={() => { navigator.clipboard?.writeText(code); setOk(true); setTimeout(() => setOk(false), 1500); }}>
      <code>{code}</code>{ok ? <Check size={14} /> : <Copy size={14} />}{ok ? 'Copied' : 'Copy'}
    </button>
  );
}

export function Banner({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <section className="pj-banner"><div><span>Academic projects</span><h1>{title}</h1><p>{text}</p></div>{children}</section>
  );
}