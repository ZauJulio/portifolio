import "@testing-library/jest-dom";
import { defaultMdxComponents } from "@indago/hyper-down";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { mdxComponents } from "@/components/mdx/mdx-components";

// The MDX component map HyperDown ships and the app renders article/recipe
// bodies with. Real rendering against happy-dom — no mocks.

const { h1: H1, p: P, strong: Strong, ul: Ul, li: Li } = defaultMdxComponents;

describe("defaultMdxComponents", () => {
  it("renders a heading with the right role and level", () => {
    render(<H1>Hello World</H1>);
    expect(screen.getByRole("heading", { level: 1, name: "Hello World" })).toBeInTheDocument();
  });

  it("renders paragraph and strong text", () => {
    render(
      <P>
        plain <Strong>bold</Strong>
      </P>,
    );
    expect(screen.getByText("plain", { exact: false })).toBeInTheDocument();
    expect(screen.getByText("bold").tagName.toLowerCase()).toBe("strong");
  });

  it("renders list items", () => {
    render(
      <Ul>
        <Li>One</Li>
        <Li>Two</Li>
      </Ul>,
    );
    expect(screen.getByRole("list")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });
});

describe("mdxComponents", () => {
  it("suppresses duplicate MDX H1 titles while keeping deep-link anchor IDs", () => {
    const ReaderH1 = mdxComponents.h1;
    const { container } = render(
      <ReaderH1 id="building-zerowhats">
        Building ZeroWhats: Rust, Tauri, and the Case Against Bundling a Browser
      </ReaderH1>,
    );

    expect(screen.queryByRole("heading", { level: 1 })).not.toBeInTheDocument();
    expect(container.querySelector("#building-zerowhats")).toBeInTheDocument();
  });
});
