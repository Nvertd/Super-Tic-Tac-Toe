// All text lives here. Other languages come once the design has settled.
const STRINGS = {
  title: 'Super Tic Tac Toe', tagline: 'Nine small boards. One big win.', madeBy: 'made by {maker} with {claude}',
  allGames: 'All games', toLight: 'Switch to light mode', toDark: 'Switch to dark mode',
  yourName: 'Your name', namePlaceholder: 'Name', nameRule: 'English letters and numbers, up to {n}', randomName: 'Random name', changePicture: 'Change picture', removePicture: 'Remove picture',
  createRoom: 'Create a room', roomCode: 'Room code', join: 'Join', joinRoom: 'Join room {code}', backTo: 'Back to room {code}',
  fullScreen: 'Full screen', leaveFull: 'Exit full screen',
  homeScreenSteps: ["Tap your browser's Share button. It may be inside the menu.", 'Pick "Add to Home Screen".', 'Open the game from your Home Screen.'],
  homeScreenRoom: "Do this between games. The Home Screen version doesn't keep your name or seat.",
  changeLog: 'Change log', howTo: 'How to play', rulesShort: 'Rules', settings: 'Settings', save: 'Save', cancel: 'Cancel', close: 'Close', profile: 'Your profile', editProfile: 'Edit your profile',
  copyLink: 'Copy invite link', clickCopy: 'Click to copy link', copyCode: 'Copy room code', codeCopied: 'Room code copied', copied: 'Link copied', qrLabel: 'QR code that opens the invite link for room {code}',
  goesFirst: 'Who goes first', random: 'Random', host: 'Host', offline: 'Offline', openSeat: 'Open seat', removePlayer: 'Remove {name}',
  start: 'Start game', needPlayers: 'Invite a friend or add a bot to start.', addBot: 'Add bot', bot: 'Bot', botLevel: 'Bot level', custom: 'Custom', advanced: 'Advanced',
  sight: 'Moves it looks ahead', most: 'Max', miss: 'Overlooks lines', tunnel: 'Forgets where its move sends you', slack: 'Settles for a weaker move', winMiss: 'Misses a winning move', personality: 'Strength of its hidden personality', waitHost: 'Waiting for {name} to start the game.',
  yourTurn: 'Your turn', turnOf: '{name} is playing', inFrame: 'Play in the yellow board', anywhere: 'Play in any open board',
  theyFrame: 'in the outlined board', theyAnywhere: 'in any open board',
  square: 'Board {b}, square {c}', board: 'Board {b}', wonBy: 'won by {a}', drawn: 'drawn',
  youWin: 'You win', wins: '{name} wins', draw: 'It\u2019s a draw', drawWhy: 'No one has three boards in a row.',
  again: 'Play again', backToRoom: 'Back to room', seeBoard: 'See the board', result: 'Result', waitAgain: 'Waiting for the host to start again.',
  waitRejoin: 'Waiting for {name} to rejoin', waitTitle: 'Waiting for a player to rejoin', waitText: 'The game resumes when they\u2019re back. Going back to the room ends it.',
  endGame: 'End game', endSure: 'End this game?', endText: 'You both go back to the room, and this game is lost.', keepPlaying: 'Keep playing',
  notice_ended: '{name} ended the game', notice_back: '{name} went back to the room',
  leave: 'Leave', stay: 'Stay', leaveSure: 'Leave this room?', leaveText: 'You can come back from the home page for 10 minutes.', leaveLast: 'Nobody else is here, so you will need the room code to come back.',
  connecting: 'Connecting to the room\u2026', reconnecting: 'Connection lost. Reconnecting\u2026', stepServer: 'Reach the game server', stepJoin: 'Join the room',
  attempt: 'Attempt {n}', slow: 'This is taking longer than usual.', whyServer: 'Your browser can\u2019t reach the game server. Check your connection, or try another network.', whyRoom: 'The server answered, but the room didn\u2019t. Try reloading the page.',
  details: 'Connection details', connInfo: 'Connection info', connIntro: 'What this browser saw while connecting. If someone is stuck, send this and their report.',
  copyReport: 'Copy report', sendReport: 'Send to GitHub', reportCopied: 'Report copied', reportNote: 'No names or network addresses are included. Sending needs a GitHub account, and the report will be public.',
  err_missing: 'There is no open room with that code. Check it with your host.', err_playing: 'That room is in the middle of a game. Ask the host to return to the room, then join.', err_full: 'That room already has 2 players.',
  err_removed: 'The host removed you from the room.', err_bad: 'Could not join. Reload and try again.', err_picture: 'That file could not be read as a picture. Try a JPG or PNG.', err_code: 'Room codes have 5 letters or numbers.',
  rules: [
    ['Goal', 'Win three small boards in a row on the big board.'],
    ['Small boards', 'Get three in a row inside a small board to win it.'],
    ['Where to play', 'The square you pick decides your opponent\u2019s next board. Play a top right square, and they must play in the top right board.'],
    ['Free choice', 'Sent to a board that is already won or full? Play in any open board.'],
    ['Draws', 'A full board with no winner counts for no one. If no boards are left and no one has three in a row, the game is a draw.'],
  ],
};
export const t = (key, vars = {}) => {
  const s = STRINGS[key] ?? key;
  return typeof s === 'string' ? s.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m) : s;
};
