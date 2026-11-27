export const tone = (i: number) => `cs-t${i % 4}`;
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
export function CBanner({ title, text, kicker = 'Courses' }: { title: string; text: string; kicker?: string }) {
  return <section className={`cs-banner bn-${slug(kicker)}`}><div><span>{kicker}</span><h1>{title}</h1><p>{text}</p></div></section>;
}