import { useRouter } from "next/router";
import LegalPage, { A, H2, P, UL } from "@/components/legal/LegalPage";
import { links } from "@/data/content/home";

const Terms = () => {
  const { locale } = useRouter();
  const ja = locale === "ja";

  if (ja) {
    return (
      <LegalPage
        currentPage="利用規約"
        title="利用規約"
        desc="umang.dev とそのコンテンツの利用条件。"
        updated="最終更新日：2026年12月2日"
      >
        <P>
          umang.dev（以下「本サイト」）をご利用いただくことで、以下の条件に同意したものとみなします。
          内容に相違がある場合は<A href="/terms">英語版</A>が優先されます。
        </P>
        <H2>コンテンツ</H2>
        <P>
          本サイトの文章、画像、動画、デザインの著作権はウマング・チャウハンに帰属します。出典を明記してリンクする形での短い引用は歓迎しますが、
          それ以外の転載や再配布には事前の許可が必要です。
        </P>
        <H2>情報の正確性</H2>
        <P>
          記事やガイドは個人の経験と意見に基づくもので、専門的な助言ではありません。内容は予告なく変更されることがあり、
          その利用によって生じた損害について責任を負いません。
        </P>
        <H2>外部リンク</H2>
        <P>外部サイトへのリンクは便宜のためのものであり、その内容について責任を負いません。</P>
        <H2>Anaplan Toolkit</H2>
        <P>
          Anaplan Toolkit は独立したツールであり、Anaplan, Inc. との提携、同社による承認や後援を受けたものではありません。
        </P>
        <H2>お問い合わせ</H2>
        <P>
          ご質問は <A href={`mailto:${links.email}`}>{links.email}</A> までお送りください。
        </P>
      </LegalPage>
    );
  }

  return (
    <LegalPage
      currentPage="Terms"
      title="Terms of Use"
      desc="The terms for using umang.dev and its content."
      updated="Last updated: December 2, 2026"
    >
      <P>By using umang.dev (&quot;the site&quot;) you agree to these terms.</P>
      <H2>Content</H2>
      <P>
        The writing, images, video and design on the site belong to Umang Chauhan unless stated otherwise. Short
        quotes with a credit and a link back are welcome. Anything beyond that, such as republishing whole pieces,
        needs permission first.
      </P>
      <H2>No professional advice</H2>
      <UL>
        <li>Posts, videos and guides share personal experience and opinion. They are not professional, legal or financial advice.</li>
        <li>Content can change or be removed at any time, and is provided as is, without warranties.</li>
        <li>I am not liable for any loss that comes from relying on it.</li>
      </UL>
      <H2>Links to other sites</H2>
      <P>Links to other websites are there for convenience; I am not responsible for what those sites contain.</P>
      <H2>Anaplan Toolkit</H2>
      <P>
        Anaplan Toolkit is an independent tool and is not affiliated with, endorsed by, or sponsored by Anaplan, Inc.
        Its privacy policy is at <A href="/anaplan/toolkit/privacy">umang.dev/anaplan/toolkit/privacy</A>.
      </P>
      <H2>Questions</H2>
      <P>
        Email <A href={`mailto:${links.email}`}>{links.email}</A>.
      </P>
    </LegalPage>
  );
};

export default Terms;
