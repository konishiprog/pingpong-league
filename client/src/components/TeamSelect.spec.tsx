import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TeamSelect, useTeamSelect } from "./TeamSelect";
import { translate } from "@/lib/translate";

function TeamSelectHarness({ initialTeamName = "" }: { initialTeamName?: string }) {
  const team = useTeamSelect(initialTeamName);
  return (
    <>
      <TeamSelect teamNames={["A高校", "B高校"]} team={team} />
      <output>{team.teamName}</output>
    </>
  );
}

function renderTeamSelect(initialTeamName?: string) {
  const view = render(<TeamSelectHarness initialTeamName={initialTeamName} />);
  return { ...view, dialog: view.container.querySelector("dialog")! };
}

describe("TeamSelect", () => {
  it("selects an existing team", async () => {
    renderTeamSelect();

    await userEvent.click(screen.getByRole("button", { name: "B高校" }));

    expect(screen.getByRole("status")).toHaveTextContent("B高校");
  });

  it("keeps a team that is not in the list as an option", () => {
    renderTeamSelect("C高校");

    expect(screen.getByRole("button", { name: "C高校" })).toBeInTheDocument();
  });

  it("opens the dialog to add a new team", async () => {
    const { dialog } = renderTeamSelect();

    await userEvent.click(screen.getByRole("button", { name: translate("player-list.team.new") }));

    expect(dialog).toHaveAttribute("open");
    expect(screen.getByRole("button", { name: translate("player-list.button.add"), hidden: true })).toBeDisabled();
  });

  it("adds the trimmed new team name with the add button", async () => {
    const { dialog } = renderTeamSelect();
    await userEvent.click(screen.getByRole("button", { name: translate("player-list.team.new") }));

    await userEvent.type(screen.getByPlaceholderText(translate("player-list.team.placeholder")), "  C高校  ");
    await userEvent.click(screen.getByRole("button", { name: translate("player-list.button.add"), hidden: true }));

    expect(screen.getByRole("status")).toHaveTextContent("C高校");
    expect(dialog).not.toHaveAttribute("open");
  });

  it("adds the new team name with the Enter key", async () => {
    renderTeamSelect();
    await userEvent.click(screen.getByRole("button", { name: translate("player-list.team.new") }));

    await userEvent.type(screen.getByPlaceholderText(translate("player-list.team.placeholder")), "C高校{Enter}");

    expect(screen.getByRole("status")).toHaveTextContent("C高校");
  });

  it("does not change the team when cancelled", async () => {
    const { dialog } = renderTeamSelect("A高校");
    await userEvent.click(screen.getByRole("button", { name: translate("player-list.team.new") }));

    await userEvent.type(screen.getByPlaceholderText(translate("player-list.team.placeholder")), "C高校");
    await userEvent.click(screen.getByRole("button", { name: translate("player-list.button.cancel"), hidden: true }));

    expect(screen.getByRole("status")).toHaveTextContent("A高校");
    expect(dialog).not.toHaveAttribute("open");
  });
});
