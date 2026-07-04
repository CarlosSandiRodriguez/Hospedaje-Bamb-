import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { estrellasHTML, starInputHTML } from "../js/utils/estrellas.js";

describe("estrellasHTML — elemento de calificación (lectura)", () => {
  it("pinta N llenas y (5-N) vacías", () => {
    const html = estrellasHTML(3);
    assert.equal((html.match(/★/g) || []).length, 5);
    assert.ok(html.includes('<span class="vacia">★★</span>'));
  });

  it("redondea y acota entre 0 y 5", () => {
    assert.ok(estrellasHTML(4.6).includes("★★★★★"));
    assert.ok(estrellasHTML(9).includes("★★★★★"));
    assert.ok(estrellasHTML(0).includes('<span class="vacia">★★★★★</span>'));
  });
});

describe("starInputHTML — elemento de calificación (entrada)", () => {
  it("genera 5 botones con data-val 1..5", () => {
    const html = starInputHTML();
    assert.equal((html.match(/data-val=/g) || []).length, 5);
    assert.ok(html.includes("data-star-input"));
    assert.ok(html.includes('data-val="5"'));
  });
});