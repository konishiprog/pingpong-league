"use client";

import { useRef, useState } from "react";
import { PRINT_SECTIONS, type PrintSection } from "@/lib/printResults";
import { openAndPrintPdf } from "@/lib/printUtils";
import { printPath } from "@/lib/routes";
import { translate } from "@/lib/translate";

export function PrintDialog({ projectId }: { projectId: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [selectedSections, setSelectedSections] = useState<PrintSection[]>(PRINT_SECTIONS);
  const [errorMessage, setErrorMessage] = useState("");

  function openDialog() {
    setErrorMessage("");
    dialogRef.current?.showModal();
  }

  function toggleSection(section: PrintSection) {
    setSelectedSections(
      PRINT_SECTIONS.filter((candidate) =>
        candidate === section ? !selectedSections.includes(candidate) : selectedSections.includes(candidate),
      ),
    );
  }

  function print() {
    if (openAndPrintPdf(printPath(projectId, selectedSections))) dialogRef.current?.close();
    else setErrorMessage(translate("print.error.popup-blocked"));
  }

  return (
    <>
      <button type="button" onClick={openDialog}>
        {translate("print.button.open")}
      </button>
      <dialog ref={dialogRef} className="dialog">
        <h3>{translate("print.title")}</h3>
        <div className="dialog-list">
          {PRINT_SECTIONS.map((section) => (
            <label key={section}>
              <input
                type="checkbox"
                checked={selectedSections.includes(section)}
                onChange={() => toggleSection(section)}
              />
              {translate(`print.section.${section}`)}
            </label>
          ))}
        </div>
        {errorMessage && <p className="error">{errorMessage}</p>}
        <div className="button-row">
          <button type="button" onClick={print} disabled={selectedSections.length === 0}>
            {translate("print.button.print")}
          </button>
          <button type="button" onClick={() => dialogRef.current?.close()}>
            {translate("print.button.cancel")}
          </button>
        </div>
      </dialog>
    </>
  );
}
