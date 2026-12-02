import Footer from "../global/Footer";
import Head from "next/head";
import MobileNavbar from "../global/MobileNavbar";
import Navbar from "../global/Navbar";
import React from "react";
import Script from "next/script";
import { useRouter } from "next/router";

function Page({ currentPage, meta: { title, desc }, overlayNav = false, noindex = false, jsonLd, children }: PageProps) {
  const pageTitle = `${currentPage === "Home"
    ? "Umang Chauhan - Products, Strategy, Creator."
    : `${currentPage} - UMANG.dev`
    }`;
  // Self-referencing canonical per language, and hreflang pairs pointing at
  // this page's own counterparts (not the home page).
  const { locale, asPath } = useRouter();
  const path = asPath.split(/[?#]/)[0].replace(/\/$/, "");
  const enUrl = `https://umang.dev${path}`;
  const jaUrl = `https://umang.dev/ja${path}`;
  const pageUrl = locale === "ja" ? jaUrl : enUrl;
  const ogImage = "https://umang.dev/misc/og.png";
  return (
    <div
      className="w-full m-auto flex flex-col items-center justify-center min-h-screen opening-box-animate-paddin text-white overflow-hidden md:overflow-visible"
      style={{ maxWidth: "1200px" }}
    >
      <Head>
        <title>{pageTitle}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />

        <link
          rel="apple-touch-icon"
          sizes="180x180"
          href="/favicon/apple-touch-icon.png"
        />
        <link
          rel="icon"
          type="image/png"
          sizes="32x32"
          href="/favicon/favicon-32x32.png"
        />
        <link
          rel="icon"
          type="image/png"
          sizes="16x16"
          href="/favicon/favicon-16x16.png"
        />
        <link rel="manifest" href="/favicon/site.webmanifest" />

        <link rel="mask-icon" href="/favicon/safari-pinned-tab.svg" color="#5bbad5" />
        <link rel="shortcut icon" href="/favicon/favicon.ico" />
        <meta name="msapplication-TileColor" content="#da532c" />
        <meta name="msapplication-config" content="/favicon/browserconfig.xml" />
        <meta name="theme-color" content="#ffffff" />

        {noindex ? (
          <meta name="robots" content="noindex, follow" />
        ) : (
          <>
            <link rel="canonical" href={pageUrl} />
            <link rel="alternate" href={enUrl} hrefLang="x-default" />
            <link rel="alternate" href={enUrl} hrefLang="en" />
            <link rel="alternate" href={jaUrl} hrefLang="ja" />
          </>
        )}


        <meta name="title" content={pageTitle} />
        <meta name="description" content={desc} />

        <meta name="author" content="Umang Chauhan" />

        <meta property="og:site_name" content="UMANG.dev" />
        <meta property="og:locale" content={locale === "ja" ? "ja_JP" : "en_US"} />
        <meta property="og:locale:alternate" content={locale === "ja" ? "en_US" : "ja_JP"} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={pageUrl} />
        <meta property="og:title" content={pageTitle} />
        <meta property="og:description" content={desc} />
        <meta property="og:image" content={ogImage} />
        <meta property="og:image:alt" content="Umang Chauhan - Products, Strategy, Creator." />

        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:site" content="@thisumang" />
        <meta name="twitter:creator" content="@thisumang" />
        <meta name="twitter:title" content={pageTitle} />
        <meta name="twitter:description" content={desc} />
        <meta name="twitter:image" content={ogImage} />

        {jsonLd?.map((d, i) => (
          <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(d) }} />
        ))}
      </Head>
      <Script
        strategy="afterInteractive"
        src={`https://www.googletagmanager.com/gtag/js?id=${process.env.NEXT_PUBLIC_GOOGLE_ANALYTICS}`}
      />
      <Script
        id="gtag-base"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','GTM-KG4HCXQ');`,
        }}
      ></Script>
      <Script
        id="gtag-init"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${process.env.NEXT_PUBLIC_GOOGLE_ANALYTICS}', {
              page_path: window.location.pathname,
            });
          `,
        }}
      />
      <noscript>
        <iframe
          src={`https://www.googletagmanager.com/ns.html?id=GTM-KG4HCXQ`}
          height="0"
          width="0"
          style={{ display: 'none', visibility: 'hidden' }}
        />
      </noscript>

      <main className="relative p-5 w-full flex-1 text-center">
        {/* overlayNav: the nav floats over a full-bleed hero instead of sitting above it */}
        {overlayNav ? (
          <div className="absolute left-1/2 top-0 z-50 hidden w-screen -translate-x-1/2 sm:block">
            <div className="mx-auto max-w-[1600px] px-5 pt-5 lg:px-8">
              <Navbar currentPage={currentPage} overlay />
            </div>
          </div>
        ) : (
          <div className="hidden sm:block z-50 sticky">
            <Navbar currentPage={currentPage} />
          </div>
        )}
        <div className={overlayNav ? "absolute inset-x-0 top-0 z-50 block sm:hidden" : "-m-5 block sm:hidden z-50 sticky"}>
          <MobileNavbar overlay={overlayNav} />
        </div>
        {children}
      </main>
      <Footer />
    </div>
  );
}

export default Page;

type PageProps = {
  currentPage: string;
  overlayNav?: boolean;
  noindex?: boolean;
  // Structured data blocks, each rendered as its own application/ld+json script.
  jsonLd?: Record<string, unknown>[];
  meta: {
    title?: string;
    desc: string;
  };
  children?: JSX.Element | JSX.Element[];
};
