import runtime from './server-runtime.cjs';
import { pathToFileURL } from 'node:url';
import { execFile } from 'node:child_process';
export const { createServer, CSP, listenWithFallback } = runtime;
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const requested = Number(process.env.PORT || 4184);
  // If the port is busy, the next free port (up to +9) is used automatically.
  // Note: browser storage is per port, so a saved project or remembered key on 4184 is not visible on 4185.
  listenWithFallback(createServer(), requested, {
    onListening(port) {
      const url = `http://127.0.0.1:${port}/`;
      if (port !== requested) console.log(`Port ${requested} was busy, using ${port} instead.`);
      console.log(`Edu EPUB Creator: ${url}`);
      if (process.platform === 'win32' && process.argv.includes('--open')) execFile('rundll32.exe', ['url.dll,FileProtocolHandler', url], { windowsHide: true }, () => {});
    }
  });
}
