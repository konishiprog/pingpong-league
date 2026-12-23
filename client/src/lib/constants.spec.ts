import { setsToWin } from "./constants";

describe("constants", () => {
  it.each([
    [3, 2],
    [5, 3],
  ])("needs to win more than half of %i sets", (setCount, winningSets) => {
    expect(setsToWin(setCount)).toBe(winningSets);
  });
});
