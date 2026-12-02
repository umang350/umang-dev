import React from "react";
import Page from "@/components/utility/Page";

// Shared layout for the plain text pages (privacy, terms, contact): the site's
// dark panel with readable prose inside.

export const H2 = ({ children }: { children: React.ReactNode }) => (
  <h2 className="mt-10 text-xl font-semibold tracking-tight text-white">{children}</h2>
);

export const P = ({ children }: { children: React.ReactNode }) => (
  <p className="mt-4 leading-relaxed text-white/80">{children}</p>
);

export const UL = ({ children }: { children: React.ReactNode }) => (
  <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed text-white/80">{children}</ul>
);

export const A = ({ href, children }: { href: string; children: React.ReactNode }) => {
  const external = /^https?:/.test(href);
  return (
    <a
      href={href}
      className="text-white underline underline-offset-2 hover:text-white/70"
      {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
    >
      {children}
    </a>
  );
};

type LegalPageProps = {
  currentPage: string;
  title: string;
  desc: string;
  updated?: string;
  children: React.ReactNode;
};

const LegalPage = ({ currentPage, title, desc, updated, children }: LegalPageProps) => (
  <Page currentPage={currentPage} meta={{ desc }}>
    <article className="mx-auto mt-10 mb-16 w-full max-w-3xl rounded-[28px] bg-[#141414] p-8 text-left text-white ring-1 ring-white/5 sm:p-12">
      <h1 className="font-display text-[clamp(40px,6vw,64px)] uppercase leading-[0.95]">{title}</h1>
      {updated && <p className="mt-4 text-sm text-white/50">{updated}</p>}
      {children}
    </article>
  </Page>
);

export default LegalPage;
