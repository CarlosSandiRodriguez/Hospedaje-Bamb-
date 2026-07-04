import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { escapeHtml } from "../js/utils/dom.js";

describe("escapeHtml — inserción segura de texto en el DOM", () => {
  it("escapa los caracteres especiales de HTML", () => {
    assert.equal(
      escapeHtml('<a href="x">& \'</a>'),
      "&lt;a href=&quot;x&quot;&gt;&amp; &#39;&lt;/a&gt;"
    );
  });

  it("neutraliza un intento de inyección de <script>", () => {
    assert.equal(
      escapeHtml('<script>alert(1)</script>'),
      "&lt;script&gt;alert(1)&lt;/script&gt;"
    );
  });

  it("convierte valores no-string y vacíos", () => {
    assert.equal(escapeHtml(), "");
    assert.equal(escapeHtml(123), "123");
  });

  it("deja intacto un texto sin caracteres especiales", () => {
    assert.equal(escapeHtml("Cabina Guayacán"), "Cabina Guayacán");
  });
});