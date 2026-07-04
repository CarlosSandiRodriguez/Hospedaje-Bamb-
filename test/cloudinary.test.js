import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { optimizar } from "../js/utils/cloudinary.js";

const URL = "https://res.cloudinary.com/demo/image/upload/sample.jpg";

describe("optimizar — transformación de URLs de imagen", () => {
  it("inserta las transformaciones tras /upload/", () => {
    assert.equal(
      optimizar(URL, { w: 800, h: 500 }),
      "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_800,h_500,c_fill/sample.jpg"
    );
  });

  it("usa el crop indicado", () => {
    assert.ok(optimizar(URL, { w: 100, h: 100, crop: "thumb" }).includes("c_thumb"));
  });

  it("sin ancho/alto solo agrega f_auto,q_auto", () => {
    assert.equal(
      optimizar(URL),
      "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto/sample.jpg"
    );
  });

  it("omite c_ si falta una dimensión", () => {
    const out = optimizar(URL, { w: 400 });
    assert.ok(out.includes("w_400"));
    assert.ok(!out.includes("c_fill"));
  });

  it("devuelve intacta una URL que no es de Cloudinary o vacía", () => {
    assert.equal(optimizar("https://ejemplo.com/foto.jpg", { w: 10 }), "https://ejemplo.com/foto.jpg");
    assert.equal(optimizar(""), "");
    assert.equal(optimizar(undefined), undefined);
  });
});