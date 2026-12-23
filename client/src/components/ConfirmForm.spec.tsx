import { fireEvent, render } from "@testing-library/react";
import { ConfirmForm } from "./ConfirmForm";

describe("ConfirmForm", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("stops submitting when the confirmation is cancelled", () => {
    const confirm = jest.spyOn(window, "confirm").mockReturnValue(false);
    const { container } = render(<ConfirmForm confirmMessage="よろしいですか？" />);

    const isSubmitted = fireEvent.submit(container.querySelector("form")!);

    expect(confirm).toHaveBeenCalledWith("よろしいですか？");
    expect(isSubmitted).toBe(false);
  });

  it("submits when the confirmation is accepted", () => {
    jest.spyOn(window, "confirm").mockReturnValue(true);
    const { container } = render(<ConfirmForm confirmMessage="よろしいですか？" />);

    expect(fireEvent.submit(container.querySelector("form")!)).toBe(true);
  });

  it("submits without asking when there is no message", () => {
    const confirm = jest.spyOn(window, "confirm");
    const { container } = render(<ConfirmForm confirmMessage={null} />);

    expect(fireEvent.submit(container.querySelector("form")!)).toBe(true);
    expect(confirm).not.toHaveBeenCalled();
  });
});
