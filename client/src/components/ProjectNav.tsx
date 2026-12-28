import Link from "next/link";
import { PrintDialog } from "@/components/PrintDialog";
import { HOME_PATH, PROJECT_TAB, projectPath, type ProjectTab } from "@/lib/routes";
import { translate, type TranslationKey } from "@/lib/translate";

const tabs: { tab: ProjectTab; label: TranslationKey }[] = [
  { tab: PROJECT_TAB.setting, label: "project-nav.tab.setting" },
  { tab: PROJECT_TAB.schedule, label: "project-nav.tab.schedule" },
  { tab: PROJECT_TAB.standings, label: "project-nav.tab.standings" },
  { tab: PROJECT_TAB.league, label: "project-nav.tab.league" },
];

export function ProjectNav({ projectId, name, current }: { projectId: string; name: string; current: ProjectTab }) {
  return (
    <header className="project-header">
      <Link href={HOME_PATH} className="back">{translate("project-nav.back")}</Link>
      <div className="project-title">
        <h1>{name}</h1>
        {current !== PROJECT_TAB.setting && <PrintDialog projectId={projectId} />}
      </div>
      <nav className="tabs">
        {tabs.map(({ tab, label }) => (
          <Link key={tab} href={projectPath(projectId, tab)} className={current === tab ? "tab active" : "tab"}>
            {translate(label)}
          </Link>
        ))}
      </nav>
    </header>
  );
}

export function ErrorMessage({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="error">{message}</p>;
}
