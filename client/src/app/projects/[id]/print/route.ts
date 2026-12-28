import type { NextRequest } from "next/server";
import { getProject, getSchedule, getStandings } from "@/lib/api";
import { createPdf } from "@/lib/createPdf";
import { createResultsPdf, PRINT_SECTIONS, printFileName } from "@/lib/printResults";
import { translate } from "@/lib/translate";

const HTTP_BAD_REQUEST = 400;

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: projectId } = await params;
  const requestedSections = request.nextUrl.searchParams.getAll("section");
  const sections = PRINT_SECTIONS.filter((section) => requestedSections.includes(section));
  if (sections.length === 0) {
    return new Response(translate("print.error.no-section"), { status: HTTP_BAD_REQUEST });
  }

  const [project, rounds, standings] = await Promise.all([
    getProject(projectId),
    getSchedule(projectId),
    getStandings(projectId),
  ]);
  const pdf = await createPdf(createResultsPdf({ project, rounds, standings }, sections));
  const fileName = encodeURIComponent(`${printFileName(project.name, sections)}.pdf`);
  return new Response(pdf, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename*=UTF-8''${fileName}`,
      "Cache-Control": "no-store",
    },
  });
}
