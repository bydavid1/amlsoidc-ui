import { describe, expect, it } from "vitest";
import {
  initialProfileSelection,
  onboardingRedirect,
  profilesToActivate,
  requiredProfileFor,
} from "./onboarding";
import { mapProfileValidationErrors } from "./validation";

describe("requiredProfileFor", () => {
  it("asocia cada espacio con su perfil", () => {
    expect(requiredProfileFor("/comprar")).toBe("BUYER");
    expect(requiredProfileFor("/comprar/nuevo")).toBe("BUYER");
    expect(requiredProfileFor("/viajar/viajes")).toBe("TRAVELER");
    expect(requiredProfileFor("/verificacion")).toBe("TRAVELER");
    expect(requiredProfileFor("/cuenta")).toBeNull();
    expect(requiredProfileFor("/comprarlo")).toBeNull();
  });
});

describe("initialProfileSelection", () => {
  it("preselecciona según next", () => {
    expect(initialProfileSelection("/viajar", [])).toEqual(["TRAVELER"]);
    expect(initialProfileSelection("/verificacion", [])).toEqual(["TRAVELER"]);
    expect(initialProfileSelection("/comprar/nuevo", [])).toEqual(["BUYER"]);
  });

  it("no preselecciona sin next, con una ruta neutra o si el perfil ya está activo", () => {
    expect(initialProfileSelection(null, [])).toEqual([]);
    expect(initialProfileSelection("/cuenta", [])).toEqual([]);
    expect(initialProfileSelection("/comprar", ["BUYER"])).toEqual([]);
  });
});

describe("profilesToActivate", () => {
  it("activa en orden solo los seleccionados que no están activos", () => {
    expect(profilesToActivate(["TRAVELER", "BUYER"], [])).toEqual(["BUYER", "TRAVELER"]);
    expect(profilesToActivate(["TRAVELER", "BUYER"], ["BUYER"])).toEqual(["TRAVELER"]);
    expect(profilesToActivate([], ["BUYER"])).toEqual([]);
  });
});

describe("onboardingRedirect", () => {
  it("va a next si el usuario ya tiene el perfil que exige", () => {
    expect(onboardingRedirect({ next: "/comprar/nuevo", roles: ["BUYER"], selected: ["BUYER"] })).toBe(
      "/comprar/nuevo",
    );
    expect(onboardingRedirect({ next: "/cuenta", roles: ["TRAVELER"], selected: ["TRAVELER"] })).toBe("/cuenta");
  });

  it("si no tiene el perfil de next, va al inicio del primer perfil seleccionado", () => {
    expect(onboardingRedirect({ next: "/comprar/nuevo", roles: ["TRAVELER"], selected: ["TRAVELER"] })).toBe(
      "/viajar",
    );
  });

  it("sin next, va al primer perfil seleccionado en el orden de las tarjetas", () => {
    expect(onboardingRedirect({ next: null, roles: ["BUYER", "TRAVELER"], selected: ["TRAVELER", "BUYER"] })).toBe(
      "/comprar",
    );
    expect(onboardingRedirect({ next: null, roles: ["BUYER", "TRAVELER"], selected: ["TRAVELER"] })).toBe("/viajar");
  });

  it("sin selección nueva, va al primer perfil activo", () => {
    expect(onboardingRedirect({ next: null, roles: ["TRAVELER"], selected: [] })).toBe("/viajar");
  });
});

describe("mapProfileValidationErrors", () => {
  it("traduce los campos de UpdateProfileDto y omite los desconocidos", () => {
    expect(
      mapProfileValidationErrors([
        { field: "phone", errors: ["phone must be a valid phone number"] },
        { field: "firstName", errors: ["firstName must be longer than or equal to 2 characters"] },
        { field: "email", errors: ["property email should not exist"] },
      ]),
    ).toEqual([
      { field: "phone", message: "Teléfono no válido. Formato: +503 7777 8888" },
      { field: "firstName", message: "El nombre debe tener entre 2 y 60 caracteres." },
    ]);
  });

  it("sin campos conocidos devuelve una lista vacía", () => {
    expect(mapProfileValidationErrors([{ field: "other", errors: [] }])).toEqual([]);
  });
});
