import type { ReactNode } from 'react';
import { ArrowLeft, ArrowUpRight, FileText, LockKeyhole, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import Logo from '@/components/ui/Logo';

export interface LegalSection {
  id: string;
  title: string;
  content: ReactNode;
}

interface LegalPageLayoutProps {
  kind: 'terms' | 'privacy';
  title: string;
  description: string;
  highlights: { title: string; description: string }[];
  sections: LegalSection[];
}

const documents = [
  { kind: 'terms', title: 'Terms of Service', icon: FileText },
  { kind: 'privacy', title: 'Privacy Policy', icon: LockKeyhole },
] as const;
const focusClass = 'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-light';

export default function LegalPageLayout({ kind, title, description, highlights, sections }: LegalPageLayoutProps) {
  return (
    <div id="legal-top" className="min-h-screen bg-page text-text">
      <a href="#legal-content" className={`sr-only z-50 rounded-lg bg-primary px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4 ${focusClass}`}>
        Skip to document
      </a>
      <header className="border-b border-border bg-topbar">
        <div className="mx-auto flex min-h-20 max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8 lg:px-10">
          <Link to="/" aria-label="DefendSOC home" className={`rounded-sm ${focusClass}`}>
            <Logo className="px-0! [&>img]:size-8 [&>span]:inline [&>span]:text-xl" />
          </Link>
          <Link to="/" className={`inline-flex items-center gap-2 rounded-sm text-sm font-medium text-text-muted transition-colors hover:text-text ${focusClass}`}>
            <ArrowLeft size={16} aria-hidden="true" /> Back to home
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 pb-10 pt-10 sm:px-8 sm:pt-14 lg:px-10">
        <header className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-card via-card to-primary/10 p-6 sm:p-9 lg:p-10">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary-text">
            <ShieldCheck size={15} aria-hidden="true" /> DefendSOC · Legal & privacy
          </div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">{title}</h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-text-muted sm:text-lg">{description}</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-text-muted">
            <span>Last updated <time dateTime="2026-12-11" className="font-medium text-text-secondary">11 December 2026</time></span>
            <span>DefendSOC project team</span>
          </div>
          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {highlights.map((highlight) => (
              <div key={highlight.title} className="rounded-xl border border-border bg-page/40 p-4">
                <h2 className="text-sm font-semibold text-text">{highlight.title}</h2>
                <p className="mt-2 text-sm leading-6 text-text-muted">{highlight.description}</p>
              </div>
            ))}
          </div>
        </header>

        <nav aria-label="Legal documents" className="my-7 flex flex-wrap gap-2 border-b border-border pb-5">
          {documents.map(({ kind: documentKind, title: documentTitle, icon: Icon }) => (
            <Link
              key={documentKind}
              to={`/${documentKind}`}
              aria-current={kind === documentKind ? 'page' : undefined}
              className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors ${focusClass} ${kind === documentKind
                ? 'border-primary/30 bg-primary/10 text-primary-pale'
                : 'border-transparent text-text-muted hover:bg-card hover:text-text'}`}
            >
              <Icon size={16} aria-hidden="true" />{documentTitle}
            </Link>
          ))}
        </nav>

        <div className="grid items-start gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-8">
          <aside className="rounded-2xl border border-border bg-card p-5 lg:sticky lg:top-6">
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-widest text-text-muted">On this page</h2>
            <nav aria-label={`${title} sections`}>
              <ol className="grid gap-1 sm:grid-cols-2 lg:grid-cols-1">
                {sections.map((section, index) => (
                  <li key={section.id}>
                    <a href={`#${section.id}`} className={`flex items-baseline gap-3 rounded-lg px-2 py-2 text-sm text-text-muted transition-colors hover:bg-primary/10 hover:text-text ${focusClass}`}>
                      <span aria-hidden="true" className="text-xs tabular-nums text-primary-text">{String(index + 1).padStart(2, '0')}</span>
                      {section.title}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </aside>

          <article id="legal-content" tabIndex={-1} aria-label={title} className="min-w-0 scroll-mt-6 rounded-2xl border border-border bg-card px-5 outline-none sm:px-8 lg:px-10">
            {sections.map((section, index) => (
              <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`} className="scroll-mt-6 border-b border-border py-7 last:border-0 sm:py-8">
                <div className="mb-4 flex items-baseline gap-3">
                  <span aria-hidden="true" className="text-xs font-medium tabular-nums text-primary-text">{String(index + 1).padStart(2, '0')}</span>
                  <h2 id={`${section.id}-title`} className="text-lg font-semibold tracking-tight text-text sm:text-xl">{section.title}</h2>
                </div>
                <div className="space-y-4 text-sm leading-7 text-text-muted [overflow-wrap:anywhere] sm:text-[15px] [&_a]:rounded-sm [&_a]:text-primary-text [&_a]:underline [&_a]:underline-offset-4 [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-primary-light [&_a:hover]:text-primary-pale [&_li]:pl-1 [&_strong]:font-medium [&_strong]:text-text-secondary [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5 [&_ul]:marker:text-primary-text">
                  {section.content}
                </div>
              </section>
            ))}
          </article>
        </div>

        <footer className="mt-8 flex flex-col gap-5 rounded-2xl border border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-2xl">
            <h2 className="text-sm font-semibold">Questions about your account or data?</h2>
            <p className="mt-2 text-sm leading-6 text-text-muted">Contact the administrator who provided access to your DefendSOC deployment. Share the request details, never your password, verification codes, or workspace token.</p>
          </div>
          <Link to="/account" className={`inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-lg border border-primary/25 bg-primary/10 px-4 py-2.5 text-sm font-semibold text-primary-pale transition-colors hover:bg-primary/20 ${focusClass}`}>
            Account settings <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </footer>
        <div className="mt-7 flex flex-wrap justify-between gap-3 text-xs text-text-muted">
          <span>© 2026 DefendSOC project team</span>
          <a href="#legal-top" className={`rounded-sm hover:text-text ${focusClass}`}>Back to top ↑</a>
        </div>
      </div>
    </div>
  );
}
