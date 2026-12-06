import { describe, expect, it } from "vitest";
import { findPath, firstLeaf, flattenTree } from "./api";
import { embedUrl, hostOf } from "./components/material-block";
import type { TopicNode } from "./types";

const n = (id: number, children: TopicNode[] = []): TopicNode => ({
  id,
  name: `T${id}`,
  level: 1,
  grade: null,
  displayOrder: id,
  examWeight: null,
  isActive: true,
  children,
});
const tree = [n(1, [n(2, [n(3), n(4)])]), n(5)];

describe("cay chuyen de", () => {
  it("findPath tra duong di tu goc", () => {
    expect(findPath(tree, 4)?.map((x) => x.id)).toEqual([1, 2, 4]);
    expect(findPath(tree, 99)).toBeNull();
  });
  it("firstLeaf + flattenTree", () => {
    expect(firstLeaf(tree)?.id).toBe(3);
    expect(flattenTree(tree).map((x) => x.id)).toEqual([1, 2, 3, 4, 5]);
  });
});

describe("nhung video", () => {
  it.each([
    ["https://www.youtube.com/watch?v=abc123", "https://www.youtube-nocookie.com/embed/abc123"],
    ["https://youtu.be/abc123", "https://www.youtube-nocookie.com/embed/abc123"],
    ["https://m.youtube.com/shorts/xyz", "https://www.youtube-nocookie.com/embed/xyz"],
    ["https://vimeo.com/76979871", "https://player.vimeo.com/video/76979871"],
  ])("%s", (input, out) => expect(embedUrl(input)).toBe(out));

  it("khong nhung duoc thi tra null", () => {
    expect(embedUrl("https://example.com/video.mp4")).toBeNull();
    expect(embedUrl("khong-phai-url")).toBeNull();
    expect(embedUrl(null)).toBeNull();
  });

  it("hostOf bo www", () => expect(hostOf("https://www.vnu.edu.vn/a")).toBe("vnu.edu.vn"));
});
