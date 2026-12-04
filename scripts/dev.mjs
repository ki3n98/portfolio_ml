// Prints the site + mockup URLs once the dev server is listening (the port
// may not be 8000 if it's taken, so it is read from the server, not assumed).
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const LiveServer = require('live-server');

const argPort = Number(process.env.PORT);
LiveServer.start({
  port: Number.isInteger(argPort) && argPort > 0 ? argPort : 8000,
  watch: ['index.html', 'src', 'assets'],
  ignore: ['assets/resume'],
});

const timer = setInterval(() => {
  const server = LiveServer.server;
  const addr = server && server.address();
  if (!addr) return;
  clearInterval(timer);
  const base = `http://127.0.0.1:${addr.port}`;
  console.log(`\n  Site:    ${base}/`);
  console.log(`  Mockups: ${base}/mockups/\n`);
}, 100);
