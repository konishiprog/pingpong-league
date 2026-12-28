import { PROJECT_TAB, printPath, projectPath } from "./routes";

describe("routes", () => {
  it("returns the setting page by default", () => {
    expect(projectPath("project-1")).toBe("/projects/project-1");
  });

  it("returns the page of the tab", () => {
    expect(projectPath("project-1", PROJECT_TAB.schedule)).toBe("/projects/project-1/schedule");
  });

  it("returns the print page of the selected sections", () => {
    expect(printPath("project-1", ["standings", "league"])).toBe(
      "/projects/project-1/print?section=standings&section=league",
    );
  });
});
