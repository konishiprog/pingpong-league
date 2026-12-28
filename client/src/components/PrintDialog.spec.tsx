import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PrintDialog } from "./PrintDialog";
import { PRINT_SECTION } from "@/lib/printResults";
import { openAndPrintPdf } from "@/lib/printUtils";
import { printPath } from "@/lib/routes";
import { translate } from "@/lib/translate";

jest.mock("@/lib/printUtils", () => ({ openAndPrintPdf: jest.fn() }));

const PROJECT_ID = "project-1";

function printButton() {
  return screen.getByRole("button", { name: translate("print.button.print") });
}

describe("PrintDialog", () => {
  beforeEach(async () => {
    (openAndPrintPdf as jest.Mock).mockReturnValue(true);
    render(<PrintDialog projectId={PROJECT_ID} />);
    await userEvent.click(screen.getByRole("button", { name: translate("print.button.open") }));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("prints only the selected sections and closes", async () => {
    await userEvent.click(screen.getByLabelText(translate("print.section.league")));
    await userEvent.click(printButton());

    expect(openAndPrintPdf).toHaveBeenCalledWith(
      printPath(PROJECT_ID, [PRINT_SECTION.standings, PRINT_SECTION.schedule]),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("cannot print without a section", async () => {
    for (const checkbox of screen.getAllByRole("checkbox")) await userEvent.click(checkbox);

    expect(printButton()).toBeDisabled();
  });

  it("shows the error and stays open when the window is blocked", async () => {
    (openAndPrintPdf as jest.Mock).mockReturnValue(false);

    await userEvent.click(printButton());

    expect(screen.getByText(translate("print.error.popup-blocked"))).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
