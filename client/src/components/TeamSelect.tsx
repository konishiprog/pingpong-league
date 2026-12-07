"use client";

import { useState } from "react";
import { translate } from "@/lib/translate";

const NEW_TEAM = "__new__";

export function useTeamSelect(initialTeamName: string) {
  const [selectedTeam, setSelectedTeam] = useState(initialTeamName);
  const [newTeamName, setNewTeamName] = useState("");
  const isNewTeam = selectedTeam === NEW_TEAM;
  const teamName = isNewTeam ? newTeamName.trim() : selectedTeam;

  const selectTeam = (name: string) => {
    setSelectedTeam(name);
    setNewTeamName("");
  };

  return {
    selectedTeam,
    setSelectedTeam,
    newTeamName,
    setNewTeamName,
    isNewTeam,
    teamName,
    isValid: !isNewTeam || teamName !== "",
    selectTeam,
  };
}

export function TeamSelect({
  teamNames,
  team,
}: {
  teamNames: string[];
  team: ReturnType<typeof useTeamSelect>;
}) {
  const options =
    team.selectedTeam && !team.isNewTeam && !teamNames.includes(team.selectedTeam)
      ? [...teamNames, team.selectedTeam]
      : teamNames;

  return (
    <div className="team-select">
      <select
        value={team.selectedTeam}
        onChange={(event) => team.setSelectedTeam(event.target.value)}
      >
        <option value="">{translate("player-list.team.none")}</option>
        {options.map((teamName) => (
          <option key={teamName} value={teamName}>
            {teamName}
          </option>
        ))}
        <option value={NEW_TEAM}>{translate("player-list.team.new")}</option>
      </select>
      {team.isNewTeam && (
        <input
          value={team.newTeamName}
          onChange={(event) => team.setNewTeamName(event.target.value)}
          placeholder={translate("player-list.team.placeholder")}
          autoFocus
        />
      )}
    </div>
  );
}
