import Document, { Html, Head, Main, NextScript } from "next/document";

class MyDocument extends Document {
  render() {
    // The private /dash page makes no third-party requests, so it skips the
    // Google Fonts stylesheet (it uses system fonts).
    const isDash = this.props.__NEXT_DATA__.page === "/dash";
    return (
      <Html>
        <Head>
          <link rel="manifest" href="/manifest.json" />
          <link rel="apple-touch-icon" href="/icon.png"></link>
          {!isDash && <meta name="theme-color" content="#fff" />}
          {/* Display faces for the homepage name and headings (Latin and Japanese) */}
          {!isDash && (
            <>
              <link rel="preconnect" href="https://fonts.googleapis.com" />
              <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
              <link href="https://fonts.googleapis.com/css2?family=Anton&family=Dela+Gothic+One&display=swap" rel="stylesheet" />
            </>
          )}
        </Head>
        <body>
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}

export default MyDocument;
