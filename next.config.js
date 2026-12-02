// Sources the pages load from: GTM/GA scripts, Google Fonts, YouTube embeds,
// and remote images (Substack, Unsplash, YouTube thumbnails, jsDelivr icons).
// 'unsafe-inline' is needed for the inline GTM bootstrap and next/script blocks.
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://*.googletagmanager.com https://www.google-analytics.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com",
  "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com https://www.googletagmanager.com",
  "media-src 'self' https:",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join('; ')

const securityHeaders = [
  { key: 'Content-Security-Policy', value: contentSecurityPolicy },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()' },
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  // Don't advertise the framework in an X-Powered-By header.
  poweredByHeader: false,
  images: {
    domains: ['cdn.jsdelivr.net', 'i.ytimg.com']
  },
  i18n: {
    // The locales you want to support in your app
    locales: ["en", "ja"],
    // The default locale you want to be used when visiting a non-locale prefixed path e.g. `/hello`
    defaultLocale: "en",
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
    ]
  },
  async redirects() {
    return [
      // www.umang.dev should end on the same address as umang.dev.
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.umang.dev' }],
        destination: 'https://umang.dev/:path*',
        permanent: true,
      },
      // The Videos page is gone; the YouTube carousel on the homepage replaces it.
      {
        source: '/videos',
        destination: '/',
        permanent: true,
      },
      // Old/guessed URL that Google still requests; send it to the homepage.
      {
        source: '/index',
        destination: '/',
        permanent: true,
      },
      // Duplicate of the homepage; keep it out of the index.
      {
        source: '/beta',
        destination: '/',
        permanent: true,
      },
      // The Anaplan Toolkit store listings link to the old privacy policy URL.
      {
        source: '/privacy/anaplan-toolkit',
        destination: '/anaplan/toolkit/privacy',
        permanent: true,
      },
    ]
  },
}

module.exports = nextConfig
