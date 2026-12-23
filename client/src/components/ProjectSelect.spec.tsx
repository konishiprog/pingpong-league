import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ProjectSelect } from "./ProjectSelect";
import { saveRecentProjectIds } from "@/lib/recentProjects";
import { translate } from "@/lib/translate";
import type { Project } from "@/lib/types";

function createProjects(count: number): Project[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `project-${index + 1}`,
    name: `大会${index + 1}`,
    createdAt: "2026-12-01T00:00:00.000Z",
    setting: null,
  }));
}

function renderProjectSelect(projects: Project[]) {
  return render(<ProjectSelect label="別のプロジェクトにも登録" name="projectIds" projects={projects} />);
}

function selectedIds(container: HTMLElement) {
  return [...container.querySelectorAll<HTMLInputElement>('input[name="projectIds"]')].map((input) => input.value);
}

describe("ProjectSelect", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("shows nothing selected at first", () => {
    const { container } = renderProjectSelect(createProjects(2));

    expect(container.querySelector("summary")).toHaveTextContent(translate("player-list.project.none"));
    expect(selectedIds(container)).toEqual([]);
  });

  it("shows recently used projects first in the menu", () => {
    saveRecentProjectIds(["project-5"]);
    renderProjectSelect(createProjects(5));

    expect(screen.getAllByRole("checkbox").map((checkbox) => checkbox.parentElement?.textContent)).toEqual([
      "大会5",
      "大会1",
      "大会2",
    ]);
  });

  it("selects projects and shows their names", async () => {
    const { container } = renderProjectSelect(createProjects(3));

    await userEvent.click(screen.getByRole("checkbox", { name: "大会1" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "大会3" }));

    expect(container.querySelector("summary")).toHaveTextContent(
      ["大会1", "大会3"].join(translate("player-list.project.separator")),
    );
    expect(selectedIds(container)).toEqual(["project-1", "project-3"]);
  });

  it("unselects a project", async () => {
    const { container } = renderProjectSelect(createProjects(2));

    await userEvent.click(screen.getByRole("checkbox", { name: "大会1" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "大会1" }));

    expect(selectedIds(container)).toEqual([]);
  });

  it("hides the other projects button when all fit in the menu", () => {
    renderProjectSelect(createProjects(3));

    expect(screen.queryByRole("button", { name: translate("player-list.project.other") })).not.toBeInTheDocument();
  });

  it("selects a project from the other projects dialog", async () => {
    const { container } = renderProjectSelect(createProjects(5));

    await userEvent.click(screen.getByRole("button", { name: translate("player-list.project.other") }));
    expect(container.querySelector("dialog")).toHaveAttribute("open");
    await userEvent.click(screen.getByRole("checkbox", { name: "大会5", hidden: true }));
    await userEvent.click(screen.getByRole("button", { name: translate("player-list.button.close"), hidden: true }));

    expect(selectedIds(container)).toEqual(["project-5"]);
    expect(container.querySelector("dialog")).not.toHaveAttribute("open");
    expect(container.querySelector(".dropdown-menu")).toHaveTextContent("大会5");
  });
});
