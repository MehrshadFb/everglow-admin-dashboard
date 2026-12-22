import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { BarList } from "@/components/charts/bar-list";
import { StatTile } from "@/components/charts/stat-tile";
import { StepBars, worstStep } from "@/components/charts/step-bars";

afterEach(cleanup);

const rowTexts = () => screen.getAllByRole("listitem").map((row) => row.textContent);

describe("BarList", () => {
  it("prints every number, and tells nothing from not counted", () => {
    render(
      <BarList
        bars={[
          { label: "Spam", value: 21 },
          { label: "Violence", value: 0 },
          { label: "Other", value: null },
        ]}
      />,
    );
    expect(rowTexts()).toEqual(["Spam21", "Violence0", "OtherNot counted"]);
  });

  it("copes with nothing but zeros", () => {
    render(<BarList bars={[{ label: "Spam", value: 0 }]} />);
    expect(rowTexts()).toEqual(["Spam0"]);
  });
});

describe("StepBars", () => {
  it("says what is left and what each step lost", () => {
    render(
      <StepBars
        steps={[
          { label: "Signed Up", value: 200 },
          { label: "Onboarded", value: 190 },
          { label: "In an Event", value: 100 },
        ]}
      />,
    );
    expect(rowTexts()).toEqual([
      "Signed Up200 · 100%",
      "Onboarded190 · 95%10 stopped here",
      "In an Event100 · 50%90 stopped here",
    ]);
  });

  it("marks no step as the worst when nobody was lost", () => {
    expect(
      worstStep([
        { label: "a", value: 3 },
        { label: "b", value: 3 },
      ]),
    ).toBeNull();
    expect(
      worstStep([
        { label: "a", value: 0 },
        { label: "b", value: 0 },
      ]),
    ).toBeNull();
    expect(
      worstStep([
        { label: "a", value: 9 },
        { label: "b", value: 8 },
        { label: "c", value: 2 },
      ]),
    ).toBe(2);
  });
});

describe("StatTile", () => {
  it("shows a number that wasn't measured as such, without its comparison", () => {
    render(
      <StatTile label="Photos Stored" value={null} aside={{ text: "286 GB" }}>
        In open galleries.
      </StatTile>,
    );
    expect(screen.getByText("Not counted yet")).toBeDefined();
    expect(screen.queryByText("286 GB")).toBeNull();
  });
});
