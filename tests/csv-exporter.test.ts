import { describe, expect, it } from "vitest";
import { generateAnkiCSV, getFullAudioUrl } from "../src/lib/csv-exporter";
import { makeWord } from "./fixtures";

describe("generateAnkiCSV", () => {
  it("writes Anki import headers and one tab-separated row per word", () => {
    const csv = generateAnkiCSV([makeWord(), makeWord({ word: "other" })]);
    const lines = csv.replace(/^﻿/, "").split("\n");

    expect(lines.slice(0, 3)).toEqual(["# separator:tab", "# html:true", "# tags:cambridge-dictionary anki-dict-extension"]);
    expect(lines[3].split("\t")).toHaveLength(8);
    expect(lines).toHaveLength(6);
  });

  it("expands relative audio URLs and escapes HTML in definitions", () => {
    const row = generateAnkiCSV([makeWord()]).split("\n")[4].split("\t");

    expect(row[3]).toBe("https://dictionary.cambridge.org/media/english/uk_pron/test.mp3");
    expect(row[4]).toBe("https://example.com/test-us.mp3");
    expect(row[5]).toContain("&lt;what&gt;");
  });

  it("escapes double quotes in the grouped examples", () => {
    const row = generateAnkiCSV([makeWord()]).split("\n")[4].split("\t");

    expect(row[5]).toContain("&quot;blood&quot;");
  });

  it("groups examples by definition and leaves the legacy Examples column empty", () => {
    const word = makeWord({
      definitions: [
        { partOfSpeech: "noun", meaning: "first sense", examples: ["one", "two", "three", "four", "five", "six"] },
        { partOfSpeech: "noun", meaning: "sense without examples", examples: [] },
        { partOfSpeech: "verb", meaning: "last sense", examples: ["another example"] },
      ],
    });
    const row = generateAnkiCSV([word]).split("\n")[4].split("\t");
    const definitions = document.createElement("div");
    definitions.innerHTML = row[5].replace(/^"|"$/g, "").replace(/""/g, '"');
    const groups = Array.from(definitions.children).filter(element => element.tagName === "DIV");

    expect(groups).toHaveLength(3);
    expect(groups[0].textContent).toContain("first sense");
    expect(groups[1].textContent).toContain("sense without examples");
    expect(groups[2].textContent).toContain("last sense");
    expect(groups.map(group => Array.from(group.querySelectorAll("li"), item => item.textContent))).toEqual([
      ["one", "two", "three"],
      [],
      ["another example"],
    ]);
    expect(groups[1].querySelector("ul")).toBeNull();
    expect(row).toHaveLength(8);
    expect(row[6]).toBe("");
    expect(row[7]).toBe(word.sourceUrl);
  });
});

describe("getFullAudioUrl", () => {
  it("returns an empty string when there is no audio", () => {
    expect(getFullAudioUrl(undefined)).toBe("");
  });
});
