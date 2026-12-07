import Link from "next/link";
import { request } from "@/lib/api";
import { projectPath } from "@/lib/routes";
import { translate } from "@/lib/translate";
import type { ProjectSummary } from "@/lib/types";
import { createProject, deleteProject, renameProject } from "./actions";
import { ErrorMessage } from "@/components/ProjectNav";

export const dynamic = "force-dynamic";

const escapeRegExp = (value: string) =>
  value.replace(/[\\^$.*+?()[\]{}|/]/g, "\\$&");

const notDuplicatedPattern = (names: string[]) =>
  names.length > 0
    ? `(?!\\s*(?:${names.map(escapeRegExp).join("|")})\\s*$).*`
    : undefined;

function ProjectNameForm({
  action,
  projectNames,
  defaultName,
  buttonLabel,
  className,
  buttonClassName,
}: {
  action: (formData: FormData) => Promise<void>;
  projectNames: string[];
  defaultName?: string;
  buttonLabel: string;
  className: string;
  buttonClassName?: string;
}) {
  return (
    <div className="name-form">
      <form action={action} className={className}>
        <input
          name="name"
          defaultValue={defaultName}
          placeholder={translate("project-list.name.placeholder")}
          pattern={notDuplicatedPattern(
            projectNames.filter((name) => name !== defaultName),
          )}
          title={translate("project-list.name.duplicated")}
          required
        />
        <button type="submit" className={buttonClassName}>
          {buttonLabel}
        </button>
      </form>
      <p className="field-error">{translate("project-list.name.duplicated")}</p>
    </div>
  );
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const projects = await request<ProjectSummary[]>("/api/projects");
  const projectNames = projects.map((project) => project.name);

  return (
    <main className="container">
      <h1>{translate("app.title")}</h1>
      <ErrorMessage message={error} />

      <ProjectNameForm
        action={createProject}
        projectNames={projectNames}
        buttonLabel={translate("project-list.button.create")}
        className="inline-form"
      />

      <ul className="project-list">
        {projects.map((project) => (
          <li key={project.id}>
            <Link href={projectPath(project.id)}>
              <strong>{project.name}</strong>
              <span className="muted">
                {project.setting
                  ? translate("project-list.setting.summary", {
                      tableCount: project.setting.tableCount,
                      playerCount: project.playerCount,
                    })
                  : translate("project-list.setting.unset")}
                {project.setting?.scheduledAt
                  ? translate("project-list.setting.scheduled")
                  : ""}
              </span>
            </Link>
            <div className="project-actions">
              <details className="rename">
                <summary className="small">
                  {translate("project-list.button.rename")}
                </summary>
                <ProjectNameForm
                  action={renameProject.bind(null, project.id)}
                  projectNames={projectNames}
                  defaultName={project.name}
                  buttonLabel={translate("project-list.button.save")}
                  className="rename-form"
                  buttonClassName="small"
                />
              </details>
              <form action={deleteProject.bind(null, project.id)}>
                <button type="submit" className="danger small">
                  {translate("project-list.button.delete")}
                </button>
              </form>
            </div>
          </li>
        ))}
        {projects.length === 0 && (
          <li className="muted">{translate("project-list.empty")}</li>
        )}
      </ul>
    </main>
  );
}
