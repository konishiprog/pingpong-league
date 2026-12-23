"use client";

import { useState } from "react";
import { deletePlayer, updatePlayer, updateWithdrawn } from "@/app/actions";
import { TeamSelect, useTeamSelect } from "@/components/TeamSelect";
import { translate } from "@/lib/translate";
import type { Player } from "@/lib/types";

function useMember(savedName: string, savedTeamName: string) {
  const team = useTeamSelect(savedTeamName);
  const [name, setName] = useState(savedName);
  return {
    team,
    name,
    setName,
    isFilled: name.trim() !== "",
    isChanged: name.trim() !== savedName || team.teamName !== savedTeamName,
  };
}

function MemberCells({
  formId,
  teamNames,
  member,
  teamInputName,
  nameInputName,
}: {
  formId: string;
  teamNames: string[];
  member: ReturnType<typeof useMember>;
  teamInputName: string;
  nameInputName: string;
}) {
  return (
    <>
      <td className="left">
        <TeamSelect teamNames={teamNames} team={member.team} />
        <input
          type="hidden"
          name={teamInputName}
          value={member.team.teamName}
          form={formId}
        />
      </td>
      <td>
        <input
          name={nameInputName}
          value={member.name}
          onChange={(event) => member.setName(event.target.value)}
          form={formId}
        />
      </td>
    </>
  );
}

export function PlayerRow({
  projectId,
  player,
  teamNames,
  isDouble,
}: {
  projectId: string;
  player: Player;
  teamNames: string[];
  isDouble: boolean;
}) {
  const member = useMember(player.name, player.team?.name ?? "");
  const partner = useMember(player.partnerName ?? "", player.partnerTeam?.name ?? "");

  const formId = `player-${player.id}`;
  const canSave =
    member.isFilled &&
    (!isDouble || partner.isFilled) &&
    (member.isChanged || (isDouble && partner.isChanged));

  return (
    <tr>
      <td>
        <span className="code">{player.sortOrder + 1}</span>
      </td>
      <MemberCells
        formId={formId}
        teamNames={teamNames}
        member={member}
        teamInputName="teamName"
        nameInputName="name"
      />
      {isDouble && (
        <MemberCells
          formId={formId}
          teamNames={teamNames}
          member={partner}
          teamInputName="partnerTeamName"
          nameInputName="partnerName"
        />
      )}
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
            formAction={updateWithdrawn.bind(null, projectId, player.id, !player.withdrawn)}
            className={player.withdrawn ? "danger small active" : "danger small"}
          >
            {translate(player.withdrawn ? "player-list.button.withdrawn" : "player-list.button.withdraw")}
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
