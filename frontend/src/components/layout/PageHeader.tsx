import { ChevronRight, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

interface Breadcrumb { label: string; path?: string }
interface PageHeaderProps { title: string; subtitle?: string; breadcrumbs?: Breadcrumb[]; actions?: React.ReactNode }

export default function PageHeader({ title, subtitle, breadcrumbs, actions }: PageHeaderProps) {
  return (
    <header className="page-heading">
      {breadcrumbs?.length ? <nav className="page-breadcrumbs" aria-label="Breadcrumb">{breadcrumbs.map((crumb,index)=><span key={`${crumb.label}-${index}`}>{index>0&&<ChevronRight size={13}/ >}{crumb.path?<Link to={crumb.path}>{crumb.label}</Link>:<strong>{crumb.label}</strong>}</span>)}</nav>:<p className="page-heading-kicker"><Sparkles size={14}/> Study Latch workspace</p>}
      <div className="page-heading-row"><div><h1>{title}</h1>{subtitle&&<p>{subtitle}</p>}</div>{actions&&<div className="page-heading-actions">{actions}</div>}</div>
    </header>
  );
}

