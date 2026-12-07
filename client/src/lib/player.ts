import { translate } from "./translate";
import type { Player } from "./types";

export const playerLabel = (player: Player) =>
  player.team
    ? translate("schedule.player.with-team", { name: player.name, teamName: player.team.name })
    : player.name;
