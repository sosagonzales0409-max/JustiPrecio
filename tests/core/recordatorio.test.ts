import { describe, expect, test } from "vitest";

import { debeRecordar, haceDias, posponerHasta, type EstadoRespaldo } from "../../src/core/recordatorio";

const dia = (n: number) => new Date(Date.UTC(2026, 0, 1 + n, 12));

// Datos desde el día 0, último cambio el día 5; hoy es el día 40.
const base: EstadoRespaldo = {
  ahora: dia(40),
  ultimoRespaldo: null,
  pospuestoHasta: null,
  primerDato: dia(0),
  ultimoCambio: dia(5),
};

describe("debeRecordar (D56)", () => {
  test("sin respaldo y con más de 30 días de datos: avisa", () => {
    expect(debeRecordar(base)).toBe(true);
  });

  test("sin datos no avisa", () => {
    expect(debeRecordar({ ...base, primerDato: null, ultimoCambio: null })).toBe(false);
  });

  test("sin cambios después del último respaldo no avisa, aunque pase mucho tiempo", () => {
    expect(debeRecordar({ ...base, ultimoRespaldo: dia(6), ahora: dia(200) })).toBe(false);
  });

  test("con cambios después del respaldo, avisa solo pasados 30 días del respaldo", () => {
    const conCambio = { ...base, ultimoRespaldo: dia(20), ultimoCambio: dia(25) };
    expect(debeRecordar({ ...conCambio, ahora: dia(49) })).toBe(false);
    expect(debeRecordar({ ...conCambio, ahora: dia(50) })).toBe(true);
  });

  test("datos de hace menos de 30 días: todavía no", () => {
    expect(debeRecordar({ ...base, ahora: dia(29) })).toBe(false);
  });

  test("'Ahora no' lo esconde 7 días", () => {
    const hasta = posponerHasta(dia(40));
    expect(debeRecordar({ ...base, ahora: dia(46), pospuestoHasta: hasta })).toBe(false);
    expect(debeRecordar({ ...base, ahora: dia(47), pospuestoHasta: hasta })).toBe(true);
  });
});

describe("haceDias", () => {
  test("hoy, ayer y hace N días", () => {
    expect(haceDias(0)).toBe("hoy");
    expect(haceDias(1)).toBe("ayer");
    expect(haceDias(40)).toBe("hace 40 días");
  });
});
