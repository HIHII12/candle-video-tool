import {Config} from '@remotion/cli/config';

Config.setVideoImageFormat('jpeg');
Config.setOverwriteOutput(true);
Config.setConcurrency(Math.max(1, require('node:os').cpus().length - 1));

// Use a Chrome/Chromium already on the machine when there is one; otherwise
// Remotion downloads its own headless shell on the first render.
{
  const {existsSync} = require('node:fs');
  const found = [
    process.env.REMOTION_BROWSER_EXECUTABLE,
    '/opt/pw-browsers/chromium_headless_shell-1194/chrome-linux/headless_shell',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
  ]
    .filter(Boolean)
    .find((p) => existsSync(p as string));
  if (found) Config.setBrowserExecutable(found as string);
}
