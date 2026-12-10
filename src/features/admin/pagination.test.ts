import { describe, expect, it } from "vitest";
import {
  collectPages,
  CursorPage,
  flattenPages,
  headCountLabel,
  loadedCountLabel,
} from "./pagination";

/** API simulada: `total` filas numeradas, páginas de `size`, cursor = índice de inicio. */
function fakeApi(total: number, size: number) {
  const calls: (string | null)[] = [];
  const fetchPage = async (cursor: string | null): Promise<CursorPage<number>> => {
    calls.push(cursor);
    const start = cursor ? Number(cursor) : 0;
    const items = Array.from({ length: Math.max(0, Math.min(size, total - start)) }, (_, i) => start + i);
    const next = start + size < total ? String(start + size) : null;
    return { items, nextCursor: next };
  };
  return { fetchPage, calls };
}

describe("collectPages", () => {
  it("recorre todas las páginas hasta nextCursor null", async () => {
    const api = fakeApi(250, 100);
    const result = await collectPages(api.fetchPage, 2000);
    expect(result.rows).toHaveLength(250);
    expect(result.rows[249]).toBe(249);
    expect(result.truncated).toBe(false);
    expect(api.calls).toEqual([null, "100", "200"]);
  });

  it("con una sola página no pide más", async () => {
    const api = fakeApi(3, 100);
    const result = await collectPages(api.fetchPage, 2000);
    expect(result).toEqual({ rows: [0, 1, 2], truncated: false });
    expect(api.calls).toEqual([null]);
  });

  it("sin filas devuelve un listado vacío", async () => {
    const api = fakeApi(0, 100);
    expect(await collectPages(api.fetchPage, 2000)).toEqual({ rows: [], truncated: false });
  });

  it("corta en el tope y avisa de que hay más", async () => {
    const api = fakeApi(2500, 100);
    const result = await collectPages(api.fetchPage, 2000);
    expect(result.rows).toHaveLength(2000);
    expect(result.truncated).toBe(true);
    expect(api.calls).toHaveLength(20);
  });

  it("no marca truncado si el total coincide exactamente con el tope", async () => {
    const api = fakeApi(200, 100);
    const result = await collectPages(api.fetchPage, 200);
    expect(result.rows).toHaveLength(200);
    expect(result.truncated).toBe(false);
  });

  it("recorta una página que sobrepasa el tope", async () => {
    const api = fakeApi(150, 100);
    const result = await collectPages(api.fetchPage, 120);
    expect(result.rows).toHaveLength(120);
    expect(result.truncated).toBe(true);
  });

  it("se detiene si la API repite un cursor", async () => {
    let calls = 0;
    const result = await collectPages(async () => {
      calls += 1;
      return { items: [calls], nextCursor: "mismo" };
    }, 2000);
    expect(calls).toBe(2);
    expect(result).toEqual({ rows: [1, 2], truncated: false });
  });

  it("propaga el error de la API", async () => {
    await expect(
      collectPages(async () => {
        throw new Error("INVALID_CURSOR");
      }),
    ).rejects.toThrow("INVALID_CURSOR");
  });
});

describe("recuentos", () => {
  it("aplana las páginas en orden", () => {
    expect(
      flattenPages([
        { items: [1, 2], nextCursor: "a" },
        { items: [3], nextCursor: null },
      ]),
    ).toEqual([1, 2, 3]);
    expect(flattenPages(undefined)).toEqual([]);
  });

  it("indica 50+ cuando la primera página tiene continuación", () => {
    expect(headCountLabel({ items: new Array(50).fill(0), nextCursor: "x" })).toBe("50+");
    expect(headCountLabel({ items: [1, 2], nextCursor: null })).toBe("2");
    expect(headCountLabel({ items: [], nextCursor: null })).toBe("0");
    expect(headCountLabel(undefined)).toBeUndefined();
  });

  it("indica lo cargado con + si quedan páginas", () => {
    expect(loadedCountLabel(100, true)).toBe("100+");
    expect(loadedCountLabel(37, false)).toBe("37");
  });
});
