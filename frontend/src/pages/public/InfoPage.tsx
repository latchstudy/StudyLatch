import { Link } from 'react-router-dom';
import Seo, { breadcrumb } from '../../components/Seo';

type Props = { kicker: string; title: string; intro: string; description: string; path: string; jsonLd?: object[]; children: React.ReactNode };

export default function InfoPage({ kicker, title, intro, description, path, jsonLd = [], children }: Props) {
  return (
    <>
      <Seo title={title} description={description} path={path} jsonLd={[breadcrumb([['Home', '/'], [title, path]]), ...jsonLd]} />
      <section className="ps-pagehero">
        <div className="ps-wrap">
          <nav className="ps-crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span>/</span><span>{title}</span></nav>
          <span className="ps-kicker">{kicker}</span>
          <h1>{title}</h1>
          <p>{intro}</p>
        </div>
      </section>
      <article className="ps-wrap ps-prose">{children}</article>
    </>
  );
}