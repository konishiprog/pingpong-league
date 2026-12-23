import { getRecentProjectIds, saveRecentProjectIds } from "./recentProjects";

describe("recentProjects", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("returns an empty list when nothing is saved", () => {
    expect(getRecentProjectIds()).toEqual([]);
  });

  it("puts the newest ids first without duplicates", () => {
    saveRecentProjectIds(["project-1", "project-2"]);
    saveRecentProjectIds(["project-2", "project-3"]);

    expect(getRecentProjectIds()).toEqual(["project-2", "project-3", "project-1"]);
  });

  it("keeps the saved ids when nothing is selected", () => {
    saveRecentProjectIds(["project-1"]);
    saveRecentProjectIds([]);

    expect(getRecentProjectIds()).toEqual(["project-1"]);
  });

  it("returns an empty list when the saved value is broken", () => {
    localStorage.setItem("recentProjectIds", "broken");

    expect(getRecentProjectIds()).toEqual([]);
  });
});
