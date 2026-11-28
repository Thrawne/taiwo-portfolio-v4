/** @type {import('next').NextConfig} */
export default {
  reactStrictMode: true,
  // Lets a production build run alongside `npm run dev` without sharing .next.
  distDir: process.env.NEXT_DIST_DIR || ".next",
};
