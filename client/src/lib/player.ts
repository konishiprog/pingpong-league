import { translate } from "./translate";
import type { Player, Team } from "./types";

function withTeam(name: string, team?: Team | null) {
  return team ? translate("schedule.player.with-team", { name, teamName: team.name }) : name;
}

export function playerLabels(player: Player) {
  return player.partnerName
    ? [withTeam(player.name, player.team), withTeam(player.partnerName, player.partnerTeam)]
    : [withTeam(player.name, player.team)];
}

export function playerLabel(player: Player) {
  return playerLabels(player).join(translate("schedule.player.pair-separator"));
}
