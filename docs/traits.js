// What makes a bot strong or weak. The 5 levels are presets of these.
//   sight        how many moves it looks ahead; the top notch is as far as time allows
//   miss         chance of not noticing a line someone can finish (diagonals more often)
//   tunnel       chance of a turn spent looking only at the small board in front of it,
//                forgetting where the move sends the other player
//   slack        how much worse a move may be and still seem just as good
//   winMiss      chance of missing a move that wins the whole game
//   personality  how strongly its hidden personality bends its judgment
// All but sight are percentages.
export const SIGHT_MAX = 7;
export const TRAITS = { sight: [1, SIGHT_MAX], miss: [0, 100], tunnel: [0, 100], slack: [0, 100], winMiss: [0, 100], personality: [0, 100] };
const preset = (...values) => Object.fromEntries(Object.keys(TRAITS).map((k, i) => [k, values[i]]));
export const LEVELS = {
  1: preset(1, 55, 45, 60, 10, 100),
  2: preset(2, 35, 20, 35, 0, 80),
  3: preset(3, 18, 8, 18, 0, 60),
  4: preset(5, 6, 2, 6, 0, 35),
  5: preset(SIGHT_MAX, 0, 0, 0, 0, 0),
};

// The level these traits belong to, or 0 when they are custom.
export const levelOf = traits => Number(Object.keys(LEVELS).find(n => Object.keys(TRAITS).every(k => LEVELS[n][k] === traits[k])) ?? 0);

// Anything odd becomes the middle level's value.
export const cleanTraits = traits => Object.fromEntries(Object.entries(TRAITS).map(([k, [min, max]]) => {
  const v = traits?.[k];
  return [k, Number.isInteger(v) && v >= min && v <= max ? v : LEVELS[3][k]];
}));
