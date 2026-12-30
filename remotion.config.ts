import {Config} from '@remotion/cli/config';
import {existsSync} from 'node:fs';

// Software WebGL works on headless machines without a GPU.
Config.setChromiumOpenGlRenderer('swangle');
const browser = process.env.CHROME_BIN || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
if (browser) Config.setBrowserExecutable(browser);
Config.setOverwriteOutput(true);
