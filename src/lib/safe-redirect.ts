/**
 * Destino de redirección tomado de la URL (`?next=`). Solo se aceptan rutas
 * internas: empiezan por "/", no por "//" ni "/\" (protocolo relativo) y no
 * contienen espacios ni caracteres de control (el navegador los elimina y
 * "/\t/sitio.com" acabaría siendo "//sitio.com"). Cualquier otra cosa → `fallback`.
 */
export function safeNextPath(value: string | null | undefined, fallback: string): string {
  if (!value) return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001F\u007F\s]/.test(value)) return fallback;
  return value;
}
