import { describe, expect, it } from "vitest";
import {
  arrivalDateError,
  arrivalDateToIso,
  isAcceptedArrivalDate,
  minArrivalDate,
} from "./arrival-date";

// 10 dic 2026, 10:00 en El Salvador (UTC−6) = 16:00 UTC
const MORNING_SV = new Date("2026-12-10T16:00:00.000Z");
// 10 dic 2026, 18:30 en El Salvador = 11 dic 00:30 UTC
const EVENING_SV = new Date("2026-12-11T00:30:00.000Z");

describe("isAcceptedArrivalDate (misma regla que Trip.create)", () => {
  it("hoy nunca es válido", () => {
    expect(isAcceptedArrivalDate("2026-12-10", MORNING_SV)).toBe(false);
  });

  it("mañana es válido antes de las 18:00 en UTC−6", () => {
    expect(isAcceptedArrivalDate("2026-12-11", MORNING_SV)).toBe(true);
  });

  it("desde las 18:00 en UTC−6 mañana ya no es válido: su medianoche UTC pasó", () => {
    expect(isAcceptedArrivalDate("2026-12-11", EVENING_SV)).toBe(false);
    expect(isAcceptedArrivalDate("2026-12-12", EVENING_SV)).toBe(true);
  });

  it("la medianoche UTC exacta no es posterior a ahora", () => {
    expect(isAcceptedArrivalDate("2026-12-11", new Date("2026-12-11T00:00:00.000Z"))).toBe(false);
  });

  it("rechaza valores que no son yyyy-MM-dd", () => {
    expect(isAcceptedArrivalDate("", MORNING_SV)).toBe(false);
    expect(isAcceptedArrivalDate("11/12/2026", MORNING_SV)).toBe(false);
  });
});

describe("minArrivalDate", () => {
  it("es la primera fecha que acepta la API", () => {
    expect(minArrivalDate(MORNING_SV)).toBe("2026-12-11");
    expect(minArrivalDate(EVENING_SV)).toBe("2026-12-12");
    expect(isAcceptedArrivalDate(minArrivalDate(EVENING_SV), EVENING_SV)).toBe(true);
  });

  it("cruza fin de año", () => {
    expect(minArrivalDate(new Date("2026-12-31T15:00:00.000Z"))).toBe("2027-01-01");
  });
});

describe("arrivalDateError", () => {
  it("fecha válida: sin error", () => {
    expect(arrivalDateError("2026-12-11", MORNING_SV, "2026-12-10")).toBeNull();
  });

  it("hoy por la mañana en UTC−6: debe ser posterior a hoy", () => {
    expect(arrivalDateError("2026-12-10", MORNING_SV, "2026-12-10")).toBe(
      "La fecha de llegada debe ser posterior a hoy.",
    );
  });

  it("mañana a las 18:30 en UTC−6: indica la primera fecha admitida", () => {
    expect(arrivalDateError("2026-12-11", EVENING_SV, "2026-12-10")).toBe(
      "La fecha de llegada debe ser el 12 dic 2026 o posterior.",
    );
  });

  it("campo vacío o con formato incorrecto", () => {
    expect(arrivalDateError("", MORNING_SV, "2026-12-10")).toBe("Indica la fecha de llegada");
    expect(arrivalDateError("2026-1-1", MORNING_SV, "2026-12-10")).toBe("Fecha no válida");
  });
});

describe("arrivalDateToIso", () => {
  it("envía la medianoche UTC del día elegido", () => {
    expect(arrivalDateToIso("2026-12-22")).toBe("2026-12-22T00:00:00.000Z");
  });
});
