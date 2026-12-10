import Link from "next/link";

const GROUPS: { title: string; links: { href: string; label: string; internal?: boolean }[] }[] = [
  {
    title: "Plataforma",
    links: [
      { href: "#como-funciona", label: "Cómo funciona" },
      { href: "#seguridad", label: "Seguridad" },
      { href: "#corredores", label: "Rutas disponibles" },
    ],
  },
  {
    title: "Cuenta",
    links: [
      { href: "/registro", label: "Crear cuenta", internal: true },
      { href: "/login", label: "Iniciar sesión", internal: true },
    ],
  },
];

const LINK_CLASS =
  "inline-flex min-h-9 items-center body-sm text-body-text transition-colors hover:text-ink";

export function MarketingFooter() {
  return (
    <footer className="border-t border-hairline bg-background px-4 py-12 sm:px-6 sm:py-16">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-10 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <p className="title-md font-bold text-primary">bringo</p>
          <p className="body-sm max-w-xs text-body-text">Plataforma de logística colaborativa.</p>
        </div>
        <div className="grid grid-cols-2 gap-x-16 gap-y-8">
          {GROUPS.map((group) => (
            <nav key={group.title} aria-label={group.title} className="space-y-2">
              <p className="caption-strong text-ink">{group.title}</p>
              <ul>
                {group.links.map((link) => (
                  <li key={link.href}>
                    {link.internal ? (
                      <Link href={link.href} className={LINK_CLASS}>
                        {link.label}
                      </Link>
                    ) : (
                      <a href={link.href} className={LINK_CLASS}>
                        {link.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>
      <div className="mx-auto mt-10 max-w-[1200px] border-t border-hairline-soft pt-6">
        <p className="caption text-body-text">
          © {new Date().getFullYear()} Bringo. Todos los derechos reservados.
        </p>
      </div>
    </footer>
  );
}
