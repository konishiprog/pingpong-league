"use client";

import { useState } from "react";
import { deletePlayer, updatePlayer } from "@/app/actions";
import { TeamSelect, useTeamSelect } from "@/components/TeamSelect";
import { translate } from "@/lib/translate";
import type { Player } from "@/lib/types";

export function PlayerRow({
  projectId,
  player,
  teamNames,
}: {
  projectId: string;
  player: Player;
  teamNames: string[];
}) {
  const savedTeamName = player.team?.name ?? "";
  const team = useTeamSelect(savedTeamName);
  const [name, setName] = useState(player.name);

  const formId = `player-${player.id}`;
  const canSave =
    name.trim() !== "" &&
    team.isValid &&
    (name.trim() !== player.name || team.teamName !== savedTeamName);

  return (
    <tr>
      <td>
        <span className="code">{player.sortOrder + 1}</span>
      </td>
      <td className="left">
        <TeamSelect teamNames={teamNames} team={team} />
        <input
          type="hidden"
          name="teamName"
          value={team.teamName}
          form={formId}
        />
      </td>
      <td>
        <input
          name="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          form={formId}
        />
      </td>
      <td>
        <form
          id={formId}
          action={updatePlayer.bind(null, projectId, player.id)}
          className="button-row compact"
        >
          <button type="submit" className="small" disabled={!canSave}>
            {translate("player-list.button.save")}
          </button>
          <button
            type="submit"
            formAction={deletePlayer.bind(null, projectId, player.id)}
            className="danger small"
          >
            {translate("player-list.button.delete")}
          </button>
        </form>
      </td>
    </tr>
  );
}
