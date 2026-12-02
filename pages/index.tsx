import type { NextPage } from 'next'
import Hero from '../components/home/Hero'
import Page from '../components/utility/Page'
import { routes, routesJA } from "@/data/global"
import { useRouter } from "next/router";
import { links } from "@/data/content/home";
import HomeSections from '@/components/home/HomeSections';
import { getSubstackPosts, Post } from '@/lib/substack';

const PageName = "Home";

// Who the site is about, for search engines (schema.org Person + WebSite).
const jsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": "https://umang.dev/#person",
    name: "Umang Chauhan",
    url: "https://umang.dev",
    image: "https://umang.dev/misc/og.png",
    jobTitle: "Product Manager",
    homeLocation: { "@type": "Place", name: "Tokyo, Japan" },
    email: `mailto:${links.email}`,
    sameAs: [
      links.youtube,
      links.instagram,
      links.linkedin,
      "https://twitter.com/thisumang",
      "https://github.com/umang350",
      links.substack,
    ],
  },
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": "https://umang.dev/#website",
    name: "UMANG.dev",
    url: "https://umang.dev",
    inLanguage: ["en", "ja"],
    publisher: { "@id": "https://umang.dev/#person" },
  },
];

const Home: NextPage<{ posts: Post[] }> = ({ posts }) => {
  const { locale } = useRouter();
  const desc = (locale === "ja" ? routesJA[0] : routes[0]).description;
  return (
    <>
    <Page currentPage={PageName} overlayNav jsonLd={jsonLd} meta={{ desc }}>
      <Hero />
      <HomeSections posts={posts} />
    </Page></>
  )
}

// Posts come from the Substack feed, refreshed at most hourly.
export const getStaticProps = async () => ({
  props: { posts: await getSubstackPosts() },
  revalidate: 3600,
})

export default Home
