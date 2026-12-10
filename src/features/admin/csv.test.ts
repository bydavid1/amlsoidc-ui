import { describe, expect, it } from "vitest";
import { CSV_BOM, CsvColumn, csvFileName, guardFormula, isoDay, slugify, toCsv } from "./csv";

interface Row {
  name: string | null;
  amount: number;
}

const columns: CsvColumn<Row>[] = [
  { header: "Nombre", value: (r) => r.name },
  { header: "Importe", value: (r) => r.amount, decimals: 2 },
];

/** CSV sin BOM, dividido en líneas, para comparar celdas. */
function lines(csv: string): string[] {
  return csv.slice(CSV_BOM.length).split("\r\n");
}

describe("toCsv", () => {
  it("empieza por el BOM UTF-8 y termina en CRLF", () => {
    const csv = toCsv([{ name: "Ana", amount: 1 }], columns);
    expect(csv.startsWith("﻿")).toBe(true);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv.endsWith("\r\n")).toBe(true);
  });

  it("escribe la cabecera y una línea por fila", () => {
    const csv = toCsv(
      [
        { name: "Ana", amount: 10 },
        { name: "Luis", amount: 2.5 },
      ],
      columns,
    );
    expect(lines(csv)).toEqual(["Nombre,Importe", "Ana,10.00", "Luis,2.50", ""]);
  });

  it("sin filas devuelve solo la cabecera", () => {
    expect(lines(toCsv([], columns))).toEqual(["Nombre,Importe", ""]);
  });

  it("entrecomilla celdas con comas, comillas y saltos de línea", () => {
    const csv = toCsv(
      [
        { name: "Cámara, kit 18-45", amount: 1 },
        { name: 'Pantalla 27" 4K', amount: 1 },
        { name: "Línea 1\nLínea 2", amount: 1 },
        { name: "Retorno\r\nfinal", amount: 1 },
      ],
      columns,
    );
    const body = csv.slice(CSV_BOM.length);
    expect(body).toContain('"Cámara, kit 18-45",1.00');
    expect(body).toContain('"Pantalla 27"" 4K",1.00');
    expect(body).toContain('"Línea 1\nLínea 2",1.00');
    expect(body).toContain('"Retorno\r\nfinal",1.00');
  });

  it("protege contra inyección de fórmulas con el prefijo '", () => {
    const csv = toCsv(
      [
        { name: "=HYPERLINK(\"http://x\")", amount: 1 },
        { name: "+1+2", amount: 1 },
        { name: "-2+3", amount: 1 },
        { name: "@SUM(A1)", amount: 1 },
        { name: "\tTab", amount: 1 },
        { name: "\rRetorno", amount: 1 },
      ],
      columns,
    );
    const rows = csv.slice(CSV_BOM.length);
    expect(rows).toContain(`"'=HYPERLINK(""http://x"")",1.00`);
    expect(rows).toContain("'+1+2,1.00");
    expect(rows).toContain("'-2+3,1.00");
    expect(rows).toContain("'@SUM(A1),1.00");
    expect(rows).toContain("'\tTab,1.00");
    // el retorno de carro obliga además a entrecomillar
    expect(rows).toContain(`"'\rRetorno",1.00`);
  });

  it("no altera texto seguro ni números negativos", () => {
    expect(guardFormula("Ana")).toBe("Ana");
    expect(guardFormula("1Z999AA1")).toBe("1Z999AA1");
    expect(guardFormula("a=b")).toBe("a=b");
    expect(lines(toCsv([{ name: "Ajuste", amount: -12.5 }], columns))[1]).toBe("Ajuste,-12.50");
  });

  it("escribe decimales con punto y sin separador de miles", () => {
    const csv = toCsv([{ name: "Total", amount: 1234567.891 }], columns);
    expect(lines(csv)[1]).toBe("Total,1234567.89");
    const raw = toCsv([{ v: 0.1 + 0.2 }], [{ header: "v", value: (r: { v: number }) => r.v }]);
    expect(lines(raw)[1]).toBe(String(0.1 + 0.2));
    expect(lines(raw)[1]).not.toContain(",");
  });

  it("deja vacías las celdas nulas, indefinidas o no finitas", () => {
    const csv = toCsv(
      [{ name: null, amount: Number.NaN }],
      columns,
    );
    expect(lines(csv)[1]).toBe(",");
  });
});

describe("nombre del fichero", () => {
  it("usa la fecha local en formato YYYY-MM-DD", () => {
    expect(isoDay(new Date(2026, 11, 10, 23, 59))).toBe("2026-12-10");
    expect(isoDay(new Date(2026, 0, 5))).toBe("2026-01-05");
  });

  it("normaliza el nombre base", () => {
    expect(slugify("Pendiente de asignación")).toBe("pendiente-de-asignacion");
    expect(slugify("  Pagos al viajero  ")).toBe("pagos-al-viajero");
    expect(csvFileName("pagos-al-viajero", new Date(2026, 11, 10))).toBe("pagos-al-viajero-2026-12-10.csv");
    expect(csvFileName("Finanzas Entregado", new Date(2026, 11, 10))).toBe("finanzas-entregado-2026-12-10.csv");
  });
});
