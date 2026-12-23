import { translate } from "./translate";

describe("translate", () => {
  it("returns the Japanese text", () => {
    expect(translate("player-list.button.save")).toBe("保存");
  });

  it("fills the parameters", () => {
    expect(translate("schedule.player.with-team", { name: "山田", teamName: "A高校" })).toBe("山田(A高校)");
  });
});
