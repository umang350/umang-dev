import { useRouter } from "next/router";
import LegalPage, { A, H2, P, UL } from "@/components/legal/LegalPage";
import { links } from "@/data/content/home";

const Contact = () => {
  const { locale } = useRouter();
  const ja = locale === "ja";

  const channels = (
    <UL>
      <li>{ja ? "メール" : "Email"}: <A href={`mailto:${links.email}`}>{links.email}</A></li>
      <li>{ja ? "通話の予約" : "Book a call"}: <A href={links.calendly}>Calendly</A></li>
      <li>LinkedIn: <A href={links.linkedin}>linkedin.com/in/thisumang</A></li>
      <li>Instagram: <A href={links.instagram}>@thisumang</A></li>
      <li>YouTube: <A href={links.youtube}>@GetSaged</A></li>
    </UL>
  );

  if (ja) {
    return (
      <LegalPage
        currentPage="お問い合わせ"
        title="お問い合わせ"
        desc="ウマング・チャウハンへの連絡方法。お仕事、コラボレーション、登壇のご依頼はメールで。通話の予約も可能です。"
      >
        <P>お仕事、コラボレーション、登壇、メディア掲載のご依頼は、メールでご連絡ください。通常、数日以内に返信します。</P>
        {channels}
        <H2>セキュリティ上の問題</H2>
        <P>
          本サイトや Anaplan Toolkit の脆弱性を見つけた場合は、上記のメールアドレスまでお知らせください
          （<A href="/.well-known/security.txt">security.txt</A>）。
        </P>
      </LegalPage>
    );
  }

  return (
    <LegalPage
      currentPage="Contact"
      title="Contact"
      desc="How to reach Umang Chauhan: email for work, collaborations and speaking, plus booking a call."
    >
      <P>
        For work, collaborations, speaking or press, email is best. I usually reply within a few days.
      </P>
      {channels}
      <H2>Security issues</H2>
      <P>
        Found a vulnerability on this site or in Anaplan Toolkit? Please email the address above
        (see <A href="/.well-known/security.txt">security.txt</A>).
      </P>
    </LegalPage>
  );
};

export default Contact;
