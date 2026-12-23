"use client";

import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { addPlayer, findDuplicatedProjectNames } from "@/app/actions";
import { ProjectSelect } from "@/components/ProjectSelect";
import { TeamSelect, useTeamSelect } from "@/components/TeamSelect";
import { saveRecentProjectIds } from "@/lib/recentProjects";
import { translate } from "@/lib/translate";
import type { Project } from "@/lib/types";

function MemberFields({
  teamNames,
  otherProjects,
  team,
  name,
  setName,
  inputNames,
  isNameStep,
  autoFocus,
  children,
}: {
  teamNames: string[];
  otherProjects: Project[];
  team: ReturnType<typeof useTeamSelect>;
  name: string;
  setName: (name: string) => void;
  inputNames: { team: string; name: string; projectIds: string };
  isNameStep: boolean;
  autoFocus?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="register-row">
      <div className="field">
        {translate("player-list.header.team")}
        <TeamSelect teamNames={teamNames} team={team} />
      </div>
      <input type="hidden" name={inputNames.team} value={team.teamName} />
      {isNameStep && (
        <>
          <label>
            {translate("player-list.header.name")}
            <input
              name={inputNames.name}
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoFocus={autoFocus}
            />
          </label>
          {otherProjects.length > 0 && (
            <ProjectSelect
              label={translate("player-list.project.label")}
              name={inputNames.projectIds}
              projects={otherProjects}
            />
          )}
        </>
      )}
      {children}
    </div>
  );
}

export function PlayerRegisterForm({
  projectId,
  teamNames,
  otherProjects,
  isDouble,
}: {
  projectId: string;
  teamNames: string[];
  otherProjects: Project[];
  isDouble: boolean;
}) {
  const team = useTeamSelect("");
  const partnerTeam = useTeamSelect("");
  const [isNameStep, setIsNameStep] = useState(false);
  const [name, setName] = useState("");
  const [partnerName, setPartnerName] = useState("");
  const names = [name, partnerName].map((value) => value.trim()).filter(Boolean);
  const canSave = name.trim() !== "" && (!isDouble || partnerName.trim() !== "");
  const [isSaving, startSaving] = useTransition();

  function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startSaving(async () => {
      const duplicatedProjectNames = await findDuplicatedProjectNames(projectId, formData);
      if (
        duplicatedProjectNames.length > 0 &&
        !window.confirm(
          translate("player-list.name.confirm-duplicated", {
            name: names.join(translate("player-list.project.separator")),
            projectNames: duplicatedProjectNames.join(translate("player-list.project.separator")),
          }),
        )
      ) {
        return;
      }
      await addPlayer(projectId, formData);
      saveRecentProjectIds(
        [...formData.getAll("projectIds"), ...formData.getAll("partnerProjectIds")].map(String),
      );
      setName("");
      setPartnerName("");
      setIsNameStep(false);
    });
  }

  function goNameStep() {
    partnerTeam.selectTeam(team.teamName);
    setIsNameStep(true);
  }

  const actionButton = isNameStep ? (
    <button type="submit" disabled={!canSave || isSaving}>
      {translate("player-list.button.save")}
    </button>
  ) : (
    <button type="button" onClick={goNameStep}>
      {translate("player-list.button.next")}
    </button>
  );

  return (
    <form onSubmit={register} className="register-form">
      <MemberFields
        teamNames={teamNames}
        otherProjects={otherProjects}
        team={team}
        name={name}
        setName={setName}
        inputNames={{ team: "teamName", name: "name", projectIds: "projectIds" }}
        isNameStep={isNameStep}
        autoFocus
      >
        {(!isDouble || !isNameStep) && actionButton}
      </MemberFields>
      {isDouble && isNameStep && (
        <MemberFields
          teamNames={teamNames}
          otherProjects={otherProjects}
          team={partnerTeam}
          name={partnerName}
          setName={setPartnerName}
          inputNames={{
            team: "partnerTeamName",
            name: "partnerName",
            projectIds: "partnerProjectIds",
          }}
          isNameStep={isNameStep}
        >
          {actionButton}
        </MemberFields>
      )}
    </form>
  );
}
