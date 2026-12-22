"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { Dropdown } from "@/components/Dropdown";
import { translate } from "@/lib/translate";

const NEW_TEAM = "__new__";

export function useTeamSelect(initialTeamName: string) {
  const [teamName, selectTeam] = useState(initialTeamName);
  return { teamName, selectTeam };
}

export function TeamSelect({
  teamNames,
  team,
}: {
  teamNames: string[];
  team: ReturnType<typeof useTeamSelect>;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [newTeamName, setNewTeamName] = useState("");
  const options =
    team.teamName && !teamNames.includes(team.teamName)
      ? [...teamNames, team.teamName]
      : teamNames;

  const changeTeam = (teamName: string) => {
    if (teamName === NEW_TEAM) {
      setNewTeamName("");
      dialogRef.current?.showModal();
      return;
    }
    team.selectTeam(teamName);
  };

  const addTeam = () => {
    if (newTeamName.trim() === "") return;
    team.selectTeam(newTeamName.trim());
    dialogRef.current?.close();
  };

  const addTeamOnEnter = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    addTeam();
  };

  return (
    <div className="team-select">
      <Dropdown
        options={[
          { value: "", label: translate("player-list.team.none") },
          ...options.map((teamName) => ({ value: teamName, label: teamName })),
          { value: NEW_TEAM, label: translate("player-list.team.new") },
        ]}
        value={team.teamName}
        onChange={changeTeam}
      />
      <dialog ref={dialogRef} className="dialog">
        <h3>{translate("player-list.team.new")}</h3>
        <input
          value={newTeamName}
          onChange={(event) => setNewTeamName(event.target.value)}
          onKeyDown={addTeamOnEnter}
          placeholder={translate("player-list.team.placeholder")}
          autoFocus
        />
        <div className="button-row">
          <button type="button" onClick={addTeam} disabled={newTeamName.trim() === ""}>
            {translate("player-list.button.add")}
          </button>
          <button type="button" onClick={() => dialogRef.current?.close()}>
            {translate("player-list.button.cancel")}
          </button>
        </div>
      </dialog>
    </div>
  );
}
