import Head from "next/head";
import type { GetServerSideProps } from "next";
import Login from "../components/dash/Login";
import DashApp from "../components/dash/DashApp";
import type { DashData } from "../lib/dash/types";

// Private planner. Not linked from anywhere, noindex, disallowed in
// robots.txt and left out of the sitemap. The password check runs on the
// server before anything personal is sent: a signed-out visitor gets only
// the login form, and the seed data is never in the public JS bundle.

type Props = { authed: boolean; error?: boolean; seed?: DashData };

export const getServerSideProps: GetServerSideProps<Props> = async ({ req, res, query, locale, defaultLocale }) => {
  // Server-only imports: kept out of the browser bundle.
  const { isAuthed, setPrivateHeaders } = await import("../lib/dash/auth");
  setPrivateHeaders(res);
  // One URL only: /ja/dash goes to /dash.
  if (locale && locale !== defaultLocale) {
    return { redirect: { destination: "/dash", permanent: false } };
  }
  if (!isAuthed(req)) {
    return { props: { authed: false, error: query.e === "1" } };
  }
  const { seedData } = await import("../lib/dash/seed");
  return { props: { authed: true, seed: seedData() } };
};

export default function Dash(props: Props) {
  return (
    <>
      <Head>
        <title>{props.authed ? "Today" : "Private"}</title>
        <meta name="robots" content="noindex, nofollow, noarchive" />
        <meta name="referrer" content="no-referrer" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content={props.authed ? "#000000" : "#1450f0"} />
        <link rel="preload" href="/fonts/anton-400-latin.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/fonts/be-vietnam-pro-400-latin.woff2" as="font" type="font/woff2" crossOrigin="" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
      </Head>
      {props.authed ? <DashApp seed={props.seed} /> : <Login error={props.error} />}
    </>
  );
}
