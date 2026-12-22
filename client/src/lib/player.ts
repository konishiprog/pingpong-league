import { translate } from "./translate";
import type { Player, Team } from "./types";

const withTeam = (name: string, team?: Team | null) =>
  team ? translate("schedule.player.with-team", { name, teamName: team.name }) : name;

export const playerLabel = (player: Player) =>
  player.partnerName
    ? [withTeam(player.name, player.team), withTeam(player.partnerName, player.partnerTeam)].join(
        translate("schedule.player.pair-separator"),
      )
    : withTeam(player.name, player.team);
