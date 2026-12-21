/** @type {import('next').NextConfig} */
const vercelDomain = process.env.VERCEL_ENV === 'production'
  ? process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL
  : process.env.VERCEL_URL;
const inferredSiteUrl = vercelDomain
  ? `https://${vercelDomain}`
  : 'http://localhost:3000';
const isVercelPreview = process.env.VERCEL_ENV === 'preview';
const siteUrl = (
  isVercelPreview ? inferredSiteUrl : process.env.KINDE_SITE_URL ?? inferredSiteUrl
).replace(/\/+$/, '');

const nextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: '4mb',
    },
  },
  env: {
    KINDE_SITE_URL: siteUrl,
    KINDE_POST_LOGOUT_REDIRECT_URL: isVercelPreview
      ? siteUrl
      : process.env.KINDE_POST_LOGOUT_REDIRECT_URL ?? siteUrl,
    KINDE_POST_LOGIN_REDIRECT_URL: isVercelPreview
      ? `${siteUrl}/dashboard`
      : process.env.KINDE_POST_LOGIN_REDIRECT_URL ?? `${siteUrl}/dashboard`,
  }
};

export default nextConfig;
