import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Transpile MUI + JSONForms packages for App Router compatibility
  transpilePackages: ["@mui/material", "@mui/system", "@mui/icons-material"],
};

export default nextConfig;
