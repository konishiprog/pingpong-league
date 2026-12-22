"use client";

import { useRef, useState } from "react";
import { DropdownMenu, useDropdownMenu } from "@/components/Dropdown";
import {
  getRecentProjectIds,
  RECENT_PROJECT_COUNT,
} from "@/lib/recentProjects";
import { translate } from "@/lib/translate";
import type { Project } from "@/lib/types";

function ProjectCheckbox({
  project,
  checked,
  onToggle,
}: {
  project: Project;
  checked: boolean;
  onToggle: (projectId: string) => void;
}) {
  return (
    <label>
      <input
        type="checkbox"
        checked={checked}
        onChange={() => onToggle(project.id)}
      />
      {project.name}
    </label>
  );
}

export function ProjectSelect({
  label,
  name,
  projects,
}: {
  label: string;
  name: string;
  projects: Project[];
}) {
  const { menuRef, closeMenu } = useDropdownMenu();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [recentIds] = useState(getRecentProjectIds);

  const sortedProjects = [
    ...recentIds.flatMap((id) => projects.filter((project) => project.id === id)),
    ...projects.filter((project) => !recentIds.includes(project.id)),
  ];
  const candidates = sortedProjects.slice(0, RECENT_PROJECT_COUNT);
  const others = sortedProjects.slice(RECENT_PROJECT_COUNT);
  const options = [
    ...candidates,
    ...others.filter((project) => selectedIds.includes(project.id)),
  ];
  const selectedNames = projects
    .filter((project) => selectedIds.includes(project.id))
    .map((project) => project.name);

  const toggleProject = (projectId: string) =>
    setSelectedIds((ids) =>
      ids.includes(projectId)
        ? ids.filter((id) => id !== projectId)
        : [...ids, projectId],
    );

  const openOthers = () => {
    closeMenu();
    dialogRef.current?.showModal();
  };

  return (
    <div className="field">
      {label}
      <DropdownMenu
        menuRef={menuRef}
        label={
          selectedNames.length > 0
            ? selectedNames.join(translate("player-list.project.separator"))
            : translate("player-list.project.none")
        }
      >
          {options.map((project) => (
            <ProjectCheckbox
              key={project.id}
              project={project}
              checked={selectedIds.includes(project.id)}
              onToggle={toggleProject}
            />
          ))}
          {others.length > 0 && (
            <button type="button" className="small" onClick={openOthers}>
              {translate("player-list.project.other")}
            </button>
          )}
      </DropdownMenu>
      {selectedIds.map((projectId) => (
        <input key={projectId} type="hidden" name={name} value={projectId} />
      ))}
      <dialog ref={dialogRef} className="dialog">
        <h3>{translate("player-list.project.other")}</h3>
        <div className="dialog-list">
          {others.map((project) => (
            <ProjectCheckbox
              key={project.id}
              project={project}
              checked={selectedIds.includes(project.id)}
              onToggle={toggleProject}
            />
          ))}
        </div>
        <div className="button-row">
          <button type="button" onClick={() => dialogRef.current?.close()}>
            {translate("player-list.button.close")}
          </button>
        </div>
      </dialog>
    </div>
  );
}
