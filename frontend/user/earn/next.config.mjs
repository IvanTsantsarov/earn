import fs from 'fs';
import path from 'path';
import ini from 'ini';

const configPath = path.resolve('../../../earn.conf');
const configContent = fs.readFileSync(configPath, 'utf-8');
const config = ini.parse(configContent);

const nextConfig = {
  reactStrictMode: false,
  env: {
    user_panel_url: config.Frontend.user_url,
    admin_panel_url: config.Frontend.admin_url,
    extern_url:config.Frontend.extern_url,
    stalled:config.Frontend.stalled,

    // Add other environment variables as needed
  },
  // other Next.js configurations
};

export default nextConfig;
