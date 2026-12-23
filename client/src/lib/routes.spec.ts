import { PROJECT_TAB, projectPath } from "./routes";

describe("routes", () => {
  it("returns the setting page by default", () => {
    expect(projectPath("project-1")).toBe("/projects/project-1");
  });

  it("returns the page of the tab", () => {
    expect(projectPath("project-1", PROJECT_TAB.schedule)).toBe("/projects/project-1/schedule");
  });
});
