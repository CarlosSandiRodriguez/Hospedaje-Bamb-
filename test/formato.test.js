import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { colones, telWhatsapp } from "../js/utils/formato.js";

describe("colones — formato de moneda", () => {
  it("formatea números con el símbolo ₡", () => {
    const out = colones(114000);
    assert.ok(out.startsWith("₡"));
    assert.equal(out.replace(/\D/g, ""), "114000");
  });
  it("devuelve — si no es un número", () => {
    assert.equal(colones("x"), "—");
    assert.equal(colones(undefined), "—");
    assert.equal(colones(null), "—");
  });
  it("maneja el 0 como número válido", () => {
    assert.equal(colones(0), "₡0");
  });
});

describe("telWhatsapp — normalización de teléfono", () => {
  it("antepone 506 a un número local de 8 dígitos", () => {
    assert.equal(telWhatsapp("8888-4444"), "50688884444");
  });
  it("respeta un número que ya trae código de país", () => {
    assert.equal(telWhatsapp("+506 8888 4444"), "50688884444");
  });
  it("devuelve vacío si no hay dígitos", () => {
    assert.equal(telWhatsapp(""), "");
    assert.equal(telWhatsapp(null), "");
    assert.equal(telWhatsapp("sin numero"), "");
  });
});