import { useRouter } from "next/router";
import LegalPage, { A, H2, P, UL } from "@/components/legal/LegalPage";
import { links } from "@/data/content/home";

// Privacy policy for umang.dev itself. The Anaplan Toolkit extension has its own
// policy at /anaplan/toolkit/privacy. Keep this in step with what Page.tsx loads
// (Google Tag Manager / Google Analytics) if the analytics setup changes.

const Privacy = () => {
  const { locale } = useRouter();
  const ja = locale === "ja";

  if (ja) {
    return (
      <LegalPage
        currentPage="プライバシー"
        title="プライバシーポリシー"
        desc="umang.dev が訪問時に収集する情報（アクセス解析のみ）、その利用方法、削除の依頼方法について。"
        updated="最終更新日：2026年12月2日"
      >
        <P>
          このポリシーは umang.dev（以下「本サイト」）に適用されます。Anaplan Toolkit 拡張機能については
          <A href="/ja/anaplan/toolkit/privacy">専用のプライバシーポリシー</A>をご覧ください。
          内容に相違がある場合は<A href="/privacy">英語版</A>が優先されます。
        </P>
        <H2>収集する情報</H2>
        <UL>
          <li>Google アナリティクス（Google タグ マネージャー経由）による、閲覧ページ、参照元、おおよその地域、端末やブラウザーの種類などのアクセス情報。Cookie を使用します。</li>
          <li>ホスティング事業者 Vercel が記録するサーバーログ（IP アドレス、リクエスト日時など）。</li>
          <li>メールでご連絡いただいた場合の、お名前、メールアドレス、メッセージの内容。</li>
        </UL>
        <P>本サイトにはアカウント登録、フォーム、広告はなく、個人情報を販売することはありません。</P>
        <H2>利用目的</H2>
        <P>サイトの改善、どのコンテンツが読まれているかの把握、お問い合わせへの返信のためにのみ使用します。</P>
        <H2>外部サービス</H2>
        <P>
          YouTube、Substack、Instagram などへのリンクや埋め込みは、それぞれのサービスのプライバシーポリシーに従います。
          ブラウザーの設定で Cookie をブロックするか、
          <A href="https://tools.google.com/dlpage/gaoptout">Google アナリティクス オプトアウト アドオン</A>
          を使うと、アクセス解析を無効にできます。
        </P>
        <H2>お問い合わせ・削除の依頼</H2>
        <P>
          ご自身の情報の確認や削除をご希望の場合は <A href={`mailto:${links.email}`}>{links.email}</A> までご連絡ください。
        </P>
      </LegalPage>
    );
  }

  return (
    <LegalPage
      currentPage="Privacy"
      title="Privacy Policy"
      desc="What umang.dev collects when you visit (analytics only), how it is used, and how to ask for it to be deleted."
      updated="Last updated: December 2, 2026"
    >
      <P>
        This policy covers umang.dev (&quot;the site&quot;), run by Umang Chauhan. The Anaplan Toolkit browser
        extension has <A href="/anaplan/toolkit/privacy">its own privacy policy</A>.
      </P>
      <H2>What the site collects</H2>
      <UL>
        <li>
          Usage data through Google Analytics, loaded by Google Tag Manager: pages viewed, where you came from,
          approximate location, and device and browser type. Google Analytics sets cookies to do this.
        </li>
        <li>Server logs kept by the host, Vercel, such as IP address and request time.</li>
        <li>If you email me: your name, email address and whatever you write.</li>
      </UL>
      <P>There are no accounts, forms or ads on the site, and I never sell personal data.</P>
      <H2>How it is used</H2>
      <P>Only to understand which content people read, to keep the site working, and to reply to you.</P>
      <H2>Other services</H2>
      <P>
        Links and embeds from YouTube, Substack, Instagram and others follow those services&apos; own privacy
        policies. You can turn analytics off by blocking cookies in your browser or with the{" "}
        <A href="https://tools.google.com/dlpage/gaoptout">Google Analytics opt-out add-on</A>.
      </P>
      <H2>Your data</H2>
      <P>
        To ask what I hold about you or to have it deleted, email <A href={`mailto:${links.email}`}>{links.email}</A>.
      </P>
      <H2>Changes</H2>
      <P>If this policy changes, the date at the top changes with it.</P>
    </LegalPage>
  );
};

export default Privacy;
