import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The name box used to live at /profile; old links still work.
  async redirects() {
    return [{ source: "/profile", destination: "/about", permanent: true }];
  },
};

export default nextConfig;
