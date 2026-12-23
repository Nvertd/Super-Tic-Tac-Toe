// The page lives on GitHub Pages and talks to the Cloudflare Worker below.
// Anywhere else (npm run dev, or the Worker's own address) the page and the
// game server share one address.
export const WORKER_URL = location.hostname.endsWith('github.io') ? 'https://super-tic-tac-toe.nvertd.workers.dev' : '';

// The page that lists all the games. The house on the home page opens it.
export const GAMES_URL = 'https://nvertd.github.io/Nvertd-Games/';

// Where debug logs are saved, in REPORT_REPO. The host confirms each save on GitHub, signed
// in as someone who can write there. A separate branch, so saving never redeploys the site.
export const LOG_BRANCH = 'debug-logs';

// Where connection reports are sent. The player confirms each one on GitHub.
export const REPORT_REPO = 'Nvertd/Super-Tic-Tac-Toe';
