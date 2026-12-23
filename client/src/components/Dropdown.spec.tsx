import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Dropdown } from "./Dropdown";

const OPTIONS = [
  { value: "single", label: "シングルス" },
  { value: "double", label: "ダブルス" },
];

describe("Dropdown", () => {
  it("shows the label of the default value", () => {
    const { container } = render(<Dropdown options={OPTIONS} defaultValue="double" />);

    expect(container.querySelector("summary")).toHaveTextContent("ダブルス");
  });

  it("selects an option, calls onChange and closes the menu", async () => {
    const onChange = jest.fn();
    const { container } = render(<Dropdown name="matchType" options={OPTIONS} defaultValue="single" onChange={onChange} />);
    container.querySelector("details")?.setAttribute("open", "");

    await userEvent.click(screen.getByRole("button", { name: "ダブルス" }));

    expect(onChange).toHaveBeenCalledWith("double");
    expect(container.querySelector("summary")).toHaveTextContent("ダブルス");
    expect(container.querySelector("details")).not.toHaveAttribute("open");
    expect(container.querySelector('input[name="matchType"]')).toHaveValue("double");
  });

  it("closes the menu when clicking outside", async () => {
    const { container } = render(<Dropdown options={OPTIONS} defaultValue="single" />);
    container.querySelector("details")?.setAttribute("open", "");

    await userEvent.click(document.body);

    expect(container.querySelector("details")).not.toHaveAttribute("open");
  });
});
