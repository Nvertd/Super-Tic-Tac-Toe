# Super Tic Tac Toe

*Made by Nvertd with Claude*

Online Super Tic Tac Toe for two friends: nine small boards inside one big board.
Play at https://nvertd.github.io/Super-Tic-Tac-Toe/

- Win three small boards in a row to win the game.
- The square you pick decides which small board your opponent plays in next.
- Sent to a board that is already won or full? Play in any open board.
- If no boards are left and nobody has three in a row, it is a draw.

## Hosting

The page in `docs/` is served by GitHub Pages (`main`, `/docs`). A Cloudflare Worker with
one Durable Object per room checks every move. Its address is in `docs/config.js`.

## Try it on your computer

    npm install
    npm run dev      # needs Node 22+

Open the address it prints in two tabs. Each tab is a separate player.

## Debug mode

Turn on **Debug mode** when creating a room to record what happens in it. The host can
then open **Debug log**, in the room, at the table or on the end screen. The log is split
into entries, named by the time they began. A new one begins after a game ends or a player
leaves the room. The host picks one or more and downloads them, or saves them as a file in
`logs/` on the `debug-logs` branch. GitHub asks the host to confirm the save, so no access
key is kept in the page. Saved logs are public. They list players as p1 and p2, never by name.

## Where things are

| File | What it does |
|---|---|
| `docs/game.js` | Rules only |
| `docs/room.js` | The referee: players and turns |
| `docs/bot.js` | The bot, run in the host's browser |
| `docs/traits.js` | The bot's traits, and the 5 levels as presets of them |
| `docs/addressbar.js` | Keeps the address bar shrunk on iPhones, shared with the other games |
| `docs/debuglog.js` | Debug mode's log entries and the files made from them, shared with the other games |
| `docs/tips.js` | Quick labels for icons under the mouse |
| `docs/changelog.js` | The change log, opened from the icon beside the build number |
| `docs/net.js` | Connection to the game server |
| `docs/app.js`, `docs/style.css` | Interface |
| `docs/strings.js` | All text |
| `docs/names.js` | Random player names |
| `worker/index.js` | Cloudflare wrapper around `room.js` |

After changing anything in `docs/`, run `npm run stamp` so browsers load the new files
straight away. Tests: `npm test`.

qrcode-generator (MIT, Kazuhiko Arase) and the Red Hat Display font are in `docs/vendor`.
