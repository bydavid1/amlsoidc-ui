import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// FE-02: los colores salen de los tokens de globals.css. Estas reglas detectan
// los tres caminos por los que se cuela un color literal en un componente:
// valor arbitrario de Tailwind (bg-[#0052ff], text-[rgb(...)]), atributo de
// SVG (fill="#fff") y propiedad de estilo en línea (style={{ color: "#000" }}).
const RAW_COLOR_MESSAGE =
  "Color literal en un componente: usa un token de globals.css (FE-02, docs/proyecto/06-design-system.md).";
const ARBITRARY_COLOR = String.raw`/\[(#[0-9a-fA-F]{3,8}|(rgba?|hsla?|oklch|oklab|lab|lch)\()/`;
const HEX_VALUE = String.raw`/^\s*#[0-9a-fA-F]{3,8}\s*$/`;

const noRawColors = {
  files: ["src/**/*.{ts,tsx}"],
  rules: {
    "no-restricted-syntax": [
      "error",
      { selector: `Literal[value=${ARBITRARY_COLOR}]`, message: RAW_COLOR_MESSAGE },
      { selector: `TemplateElement[value.raw=${ARBITRARY_COLOR}]`, message: RAW_COLOR_MESSAGE },
      {
        selector: `JSXAttribute[name.name=/^(fill|stroke|color|stopColor|floodColor|lightingColor)$/] > Literal[value=${HEX_VALUE}]`,
        message: RAW_COLOR_MESSAGE,
      },
      {
        selector: `Property[key.name=/(color|Color|background|fill|stroke)$/] > Literal[value=${HEX_VALUE}]`,
        message: RAW_COLOR_MESSAGE,
      },
    ],
  },
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  noRawColors,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
