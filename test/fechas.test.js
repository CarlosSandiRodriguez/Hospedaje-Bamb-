import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  noches, haySolape, esPasada, estaCompletada, filtrarReservasQueChocan,
} from "../js/utils/fechas.js";

describe("noches", () => {
  it("cuenta las noches entre entrada y salida", () => {
    assert.equal(noches("2026-07-10", "2026-07-13"), 3);
  });
  it("devuelve 0 si falta una fecha o el rango es inválido", () => {
    assert.equal(noches("", "2026-07-13"), 0);
    assert.equal(noches("2026-07-13", "2026-07-10"), 0);
    assert.equal(noches("2026-07-10", "2026-07-10"), 0);
  });
});

describe("haySolape — disponibilidad de fechas", () => {
  it("detecta un solape parcial", () => {
    assert.equal(haySolape("2026-07-10", "2026-07-13", "2026-07-12", "2026-07-15"), true);
  });
  it("no solapa si una termina cuando la otra empieza (salida exclusiva)", () => {
    assert.equal(haySolape("2026-07-10", "2026-07-13", "2026-07-13", "2026-07-15"), false);
  });
  it("es false con datos incompletos", () => {
    assert.equal(haySolape("2026-07-10", "", "2026-07-12", "2026-07-15"), false);
  });
});

describe("esPasada / estaCompletada", () => {
  const hoy = "2026-07-04";
  it("esPasada es true si la salida ya pasó", () => {
    assert.equal(esPasada({ checkOut: "2026-07-01" }, hoy), true);
    assert.equal(esPasada({ checkOut: "2026-07-10" }, hoy), false);
  });
  it("estaCompletada requiere aprobada y pasada", () => {
    assert.equal(estaCompletada({ estado: "aprobada", checkOut: "2026-07-01" }, hoy), true);
    assert.equal(estaCompletada({ estado: "pendiente", checkOut: "2026-07-01" }, hoy), false);
    assert.equal(estaCompletada({ estado: "aprobada", checkOut: "2026-07-10" }, hoy), false);
  });
});

describe("filtrarReservasQueChocan", () => {
  const base = [
    { id: "a", habitacionId: "cab1", estado: "aprobada",  checkIn: "2026-07-10", checkOut: "2026-07-13" },
    { id: "b", habitacionId: "cab1", estado: "pendiente", checkIn: "2026-07-20", checkOut: "2026-07-22" },
    { id: "c", habitacionId: "cab1", estado: "cancelada", checkIn: "2026-07-11", checkOut: "2026-07-12" },
    { id: "d", habitacionId: "cab2", estado: "aprobada",  checkIn: "2026-07-11", checkOut: "2026-07-12" },
  ];
  it("encuentra los choques de la misma cabina (aprobada/pendiente)", () => {
    assert.deepEqual(filtrarReservasQueChocan(base, "cab1", "2026-07-12", "2026-07-14").map((r) => r.id), ["a"]);
  });
  it("ignora canceladas y otras cabinas", () => {
    assert.deepEqual(filtrarReservasQueChocan(base, "cab1", "2026-07-11", "2026-07-12").map((r) => r.id), ["a"]);
  });
  it("excluye la reserva indicada (edición de fechas)", () => {
    assert.deepEqual(filtrarReservasQueChocan(base, "cab1", "2026-07-10", "2026-07-13", "a"), []);
  });
});