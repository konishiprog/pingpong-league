"use client";

import { useState, useTransition, type FormEvent } from "react";
import { addPlayer } from "@/app/actions";
import { TeamSelect, useTeamSelect } from "@/components/TeamSelect";
import { translate } from "@/lib/translate";

export function PlayerRegisterForm({
  projectId,
  teamNames,
}: {
  projectId: string;
  teamNames: string[];
}) {
  const team = useTeamSelect("");
  const [isNameStep, setIsNameStep] = useState(false);
  const [name, setName] = useState("");
  const [isSaving, startSaving] = useTransition();

  const register = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startSaving(async () => {
      await addPlayer(projectId, formData);
      team.selectTeam(team.teamName);
      setName("");
      setIsNameStep(false);
    });
  };

  return (
    <form onSubmit={register} className="register-form">
      <label>
        {translate("player-list.header.team")}
        <TeamSelect teamNames={teamNames} team={team} />
      </label>
      <input type="hidden" name="teamName" value={team.teamName} />
      {isNameStep ? (
        <>
          <label>
            {translate("player-list.header.name")}
            <input
              name="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoFocus
            />
          </label>
          <button type="submit" disabled={name.trim() === "" || !team.isValid || isSaving}>
            {translate("player-list.button.save")}
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={() => setIsNameStep(true)}
          disabled={!team.isValid}
        >
          {translate("player-list.button.next")}
        </button>
      )}
    </form>
  );
}
