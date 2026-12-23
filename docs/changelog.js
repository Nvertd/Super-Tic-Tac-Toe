// What players would notice, newest first, one short line each in every language. Small
// changes share a line, and fixes nobody would miss are left out. build is the one a change
// came with. Write 'new' for a new entry: `npm run stamp` fills in the build.
export const CHANGES = [
  {
    date: '2026-12-23',
    items: [
      { build: '761b632', en: 'A tiny game to play in the home page icon', 'zh-Hant': '首頁圖示變成可以玩的小遊戲' },
      { build: '6b60bef', en: 'Debug mode, with a separate log for each game', 'zh-Hant': '除錯模式，每一局分開記錄' },
      { build: 'a663b14', en: 'Traditional Chinese', 'zh-Hant': '支援繁體中文' },
      { build: 'dfef465', en: 'Full screen button, and a hidden address bar on iPhones', 'zh-Hant': '全螢幕按鈕，iPhone 上會隱藏網址列' },
    ],
  },
  {
    date: '2026-12-22',
    items: [
      { build: '94724c8', en: 'Hidden bot personalities and advanced bot settings', 'zh-Hant': '電腦有隱藏個性，還能進階調整' },
      { build: '32a549d', en: 'Bots with five levels', 'zh-Hant': '五種強度的電腦' },
      { build: 'e425720', en: 'Random names with a re-roll button', 'zh-Hant': '隨機名字，可以重新抽' },
      { build: '7ab1843', en: 'Dropped players can return to their seat', 'zh-Hant': '斷線的玩家可以回到座位' },
      { build: '31741d1', en: 'Choose who goes first', 'zh-Hant': '選擇誰先下' },
      { build: '69382f6', en: 'Super Tic Tac Toe goes live', 'zh-Hant': 'Super Tic Tac Toe 上線' },
    ],
  },
];
