// All text lives here, in every language. Each one has the same keys.
export const STRINGS = {
  en: {
    title: 'Super Tic Tac Toe', tagline: 'Nine small boards. One big win.', madeBy: 'made by {maker} with {claude}',
    allGames: 'All games', toLight: 'Switch to light mode', toDark: 'Switch to dark mode', language: 'Language',
    yourName: 'Your name', namePlaceholder: 'Name', nameRule: 'English letters and numbers, up to {n}', randomName: 'Random name', changePicture: 'Change picture', removePicture: 'Remove picture',
    createRoom: 'Create a room', roomCode: 'Room code', join: 'Join', joinRoom: 'Join room {code}', backTo: 'Back to room {code}',
    debug: 'Debug mode', debugWhat: 'What debug mode does', debugOn: 'Debug', getLog: 'Debug log',
    debugInfo: 'Records moves, connections, errors and each player\u2019s browser, without names. Nothing is sent until the host saves the log to GitHub, where it is public.', logIntro: 'Pick the logs you need. They will be public once saved.',
    logSave: 'Save to GitHub', logDownload: 'Download', logUpload: 'Open GitHub upload', logLong: 'This log is too long to hand over directly. Download it, then drop the file on the GitHub upload page.', logAll: 'All', logLatest: 'Latest: {name}',
    fullScreen: 'Full screen', leaveFull: 'Exit full screen',
    swipeUp: 'Swipe up', swipeWhy: 'Hides the address bar',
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
  },
  'zh-Hant': {
    title: 'Super Tic Tac Toe', tagline: '九個小棋盤，一場大勝利。', madeBy: '由 {maker} 與 {claude} 共同製作',
    allGames: '所有遊戲', toLight: '切換為淺色模式', toDark: '切換為深色模式', language: '語言',
    yourName: '你的名字', namePlaceholder: '名字', nameRule: '只能用英文字母和數字，最多 {n} 個字', randomName: '隨機名字', changePicture: '更換頭像', removePicture: '移除頭像',
    createRoom: '建立房間', roomCode: '房間代碼', join: '加入', joinRoom: '加入房間 {code}', backTo: '回到房間 {code}',
    debug: '除錯模式', debugWhat: '除錯模式的用途', debugOn: '除錯中', getLog: '除錯紀錄',
    debugInfo: '記錄每一步、連線、錯誤和每位玩家的瀏覽器資訊，不含名字。在房主把紀錄存到 GitHub 之前，不會送出任何內容；存上去之後任何人都看得到。', logIntro: '選擇需要的紀錄。儲存後會公開。',
    logSave: '存到 GitHub', logDownload: '下載', logUpload: '開啟 GitHub 上傳頁', logLong: '這份紀錄太長，無法直接帶過去。請先下載，再把檔案拖到 GitHub 上傳頁。', logAll: '全選', logLatest: '最新：{name}',
    fullScreen: '全螢幕', leaveFull: '離開全螢幕',
    swipeUp: '向上滑', swipeWhy: '隱藏網址列',
    changeLog: '更新紀錄', howTo: '玩法說明', rulesShort: '規則', settings: '設定', save: '儲存', cancel: '取消', close: '關閉', profile: '個人資料', editProfile: '編輯個人資料',
    copyLink: '複製邀請連結', clickCopy: '點一下複製連結', copyCode: '複製房間代碼', codeCopied: '已複製房間代碼', copied: '已複製連結', qrLabel: '房間 {code} 的邀請連結 QR 碼',
    goesFirst: '誰先下', random: '隨機', host: '房主', offline: '離線', openSeat: '空位', removePlayer: '移除 {name}',
    start: '開始遊戲', needPlayers: '邀請朋友或加入電腦，就能開始。', addBot: '加入電腦', bot: '電腦', botLevel: '電腦強度', custom: '自訂', advanced: '進階',
    sight: '往後看幾步', most: '最多', miss: '漏看連線', tunnel: '忘記會把你送到哪個棋盤', slack: '選了較差的一步', winMiss: '錯過致勝的一步', personality: '隱藏個性的強度', waitHost: '等待 {name} 開始遊戲。',
    yourTurn: '輪到你了', turnOf: '輪到 {name}', inFrame: '下在黃框內的棋盤', anywhere: '可下在任何開放的棋盤',
    theyFrame: '下在框起來的棋盤', theyAnywhere: '可下在任何開放的棋盤',
    square: '第 {b} 個棋盤，第 {c} 格', board: '第 {b} 個棋盤', wonBy: '{a} 獲勝', drawn: '平手',
    youWin: '你贏了', wins: '{name} 獲勝', draw: '平手', drawWhy: '沒有人連成三個棋盤。',
    again: '再玩一局', backToRoom: '回到房間', seeBoard: '查看棋盤', result: '結果', waitAgain: '等待房主再開一局。',
    waitRejoin: '等待 {name} 重新加入', waitTitle: '等待玩家回來', waitText: '對方回來後會自動繼續。回到房間會結束這一局。',
    endGame: '結束遊戲', endSure: '要結束這一局嗎？', endText: '你們會一起回到房間，這一局無法復原。', keepPlaying: '繼續玩',
    notice_ended: '{name} 結束了遊戲', notice_back: '{name} 回到了房間',
    leave: '離開', stay: '留下', leaveSure: '要離開房間嗎？', leaveText: '10 分鐘內可以從首頁回來。', leaveLast: '房間裡沒有其他人了，之後要輸入房間代碼才能回來。',
    connecting: '正在連線到房間…', reconnecting: '連線中斷，正在重新連線…', stepServer: '連上遊戲伺服器', stepJoin: '加入房間',
    attempt: '第 {n} 次嘗試', slow: '連線時間比平常久。', whyServer: '瀏覽器連不上遊戲伺服器。請檢查網路，或換個網路試試。', whyRoom: '伺服器有回應，但房間沒有。請重新整理頁面。',
    details: '連線細節', connInfo: '連線資訊', connIntro: '這是瀏覽器連線時看到的狀況。如果有人卡住，請把這份和對方的報告一起送出。',
    copyReport: '複製報告', sendReport: '送到 GitHub', reportCopied: '已複製報告', reportNote: '不包含名字或網路位址。送出需要 GitHub 帳號，而且報告會公開。',
    err_missing: '找不到這個代碼的房間，請向房主確認。', err_playing: '這個房間正在遊戲中。請房主先回到房間，你再加入。', err_full: '這個房間已經有 2 位玩家。',
    err_removed: '房主把你移出了房間。', err_bad: '無法加入，請重新整理再試一次。', err_picture: '無法讀取這個圖片檔，請改用 JPG 或 PNG。', err_code: '房間代碼是 5 個英文字母或數字。',
    rules: [
      ['目標', '在大棋盤上，把三個贏得的小棋盤連成一線。'],
      ['小棋盤', '在小棋盤裡連成三格，就贏得那個棋盤。'],
      ['下在哪裡', '你下的格子決定對手下一步的棋盤。你下在右上角的格子，對手就要下在右上角的棋盤。'],
      ['自由選擇', '如果被送到已經分出勝負或下滿的棋盤，就可以下在任何開放的棋盤。'],
      ['平手', '下滿卻沒人贏的棋盤不算任何人的。如果所有棋盤都結束，還是沒有人連成三個，這一局就是平手。'],
    ],
  },
};

export const LANGUAGES = { en: 'English', 'zh-Hant': '繁體中文' };
const KEY = 'super-ttt:lang';
// Which of our languages suits a browser language such as zh-TW.
export const matchLanguage = tag => (/^zh\b/i.test(tag) ? 'zh-Hant' : /^en\b/i.test(tag) ? 'en' : null);
let current = 'en';
export const language = () => current;
export function setLanguage(tag, keep = true) {
  if (!STRINGS[tag]) return;
  current = tag;
  if (globalThis.document) document.documentElement.lang = tag;
  if (keep) try { localStorage.setItem(KEY, tag); } catch { /* only for this visit, then */ }
}
let saved;
try { saved = globalThis.localStorage?.getItem(KEY); } catch { /* storage is off */ }
// The player's own choice first, then the device's languages in order.
setLanguage(STRINGS[saved] ? saved : (globalThis.navigator?.languages ?? []).map(matchLanguage).find(Boolean) ?? 'en', false);

export const t = (key, vars = {}) => {
  const s = STRINGS[current][key] ?? STRINGS.en[key] ?? key;
  return typeof s === 'string' ? s.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m) : s;
};
