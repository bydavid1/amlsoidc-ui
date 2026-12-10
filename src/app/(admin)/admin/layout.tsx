"use client";

import {
  Ban,
  IdCard,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  PackageCheck,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  UserCog,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { EmptyState } from "@/components/feedback/empty-state";
import { ShieldIllustration } from "@/components/illustrations/spot";
import { PageContainer } from "@/components/layout/page-container";
import { RequireAuth } from "@/components/layout/require-auth";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { TEAM_ROLES } from "@/features/admin/roles";
import { useAuth } from "@/features/auth/auth-provider";
import { Role } from "@/features/auth/schemas";
import { cn } from "@/lib/utils";

/** "ANY" = cualquier rol de equipo alcanza (hoy solo la home lo usa). */
type NavRole = Role | "ANY";

/** Grupo visual de la barra lateral (solo presentación; no interviene en permisos). */
type NavGroup = "general" | "operacion" | "riesgo" | "administracion";

const NAV: {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  role: NavRole;
  group: NavGroup;
}[] = [
  { href: "/admin", label: "Inicio", icon: LayoutDashboard, role: "ANY", group: "general" },
  { href: "/admin/operacion", label: "Pedidos", icon: PackageCheck, role: "OPS_AGENT", group: "operacion" },
  { href: "/admin/dinero", label: "Finanzas", icon: Landmark, role: "ADMIN", group: "operacion" },
  { href: "/admin/payouts", label: "Pagos y reembolsos", icon: Wallet, role: "ADMIN", group: "operacion" },
  { href: "/admin/disputas", label: "Disputas", icon: ShieldAlert, role: "SOPORTE_DISPUTAS", group: "operacion" },
  { href: "/admin/kyc", label: "Verificación KYC", icon: IdCard, role: "RIESGO_LEGAL", group: "riesgo" },
  { href: "/admin/blocklist", label: "Documentos bloqueados", icon: Ban, role: "RIESGO_LEGAL", group: "riesgo" },
  { href: "/admin/usuarios", label: "Usuarios", icon: Users, role: "RIESGO_LEGAL", group: "riesgo" },
  { href: "/admin/configuracion", label: "Configuración", icon: SlidersHorizontal, role: "ADMIN", group: "administracion" },
  { href: "/admin/curaduria", label: "Productos recomendados", icon: Sparkles, role: "ADMIN", group: "administracion" },
  { href: "/admin/equipo", label: "Equipo", icon: UserCog, role: "ADMIN", group: "administracion" },
];

const NAV_GROUPS: { id: NavGroup; label: string | null }[] = [
  { id: "general", label: null },
  { id: "operacion", label: "Operación" },
  { id: "riesgo", label: "Riesgo y cumplimiento" },
  { id: "administracion", label: "Administración" },
];

/**
 * Secciones sin entrada en la barra lateral (se llega por enlace desde otra
 * pantalla). Su rol debe coincidir con el `@Roles(...)` del backend.
 */
const HIDDEN_SECTIONS: { href: string; role: NavRole }[] = [
  // Perfil de riesgo y límite del viajero: enlazado desde KYC y la ficha de usuario.
  { href: "/admin/viajeros", role: "RIESGO_LEGAL" },
];

/** Sección de /admin cuyo rol gatea el pathname actual (match por segmento, no exacto — cubre rutas dinámicas como /admin/kyc/[caseId]). */
function requiredRoleFor(pathname: string): NavRole {
  const sections = [...NAV, ...HIDDEN_SECTIONS];
  const match = sections.sort((a, b) => b.href.length - a.href.length).find((item) => {
    if (item.href === "/admin") return pathname === "/admin";
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  });
  return match?.role ?? "ADMIN";
}

/** Entrada activa: la propia sección y sus rutas de detalle (Inicio solo en coincidencia exacta). */
function isActiveHref(pathname: string, href: string): boolean {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(`${href}/`);
}

type NavItem = (typeof NAV)[number];

function AdminBrand({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Link
      href="/admin"
      onClick={onNavigate}
      className="inline-flex items-baseline gap-2 rounded-full outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
    >
      <span className="title-md font-bold text-primary">bringo</span>
      <span className="body-sm font-medium text-body-text">Operación</span>
    </Link>
  );
}

function AdminNav({
  items,
  pathname,
  onNavigate,
  className,
}: {
  items: NavItem[];
  pathname: string;
  onNavigate?: () => void;
  className?: string;
}) {
  return (
    <nav aria-label="Secciones de la consola" className={cn("flex flex-col gap-5", className)}>
      {NAV_GROUPS.map((group) => {
        const groupItems = items.filter((item) => item.group === group.id);
        if (groupItems.length === 0) return null;
        return (
          <div key={group.id} className="space-y-1">
            {group.label && <p className="caption-strong px-4 pb-1 text-body-text">{group.label}</p>}
            <ul className="space-y-0.5">
              {groupItems.map((item) => {
                const active = isActiveHref(pathname, item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex h-11 items-center gap-3 rounded-full px-4 text-sm font-medium transition-colors outline-none focus-visible:ring-4 focus-visible:ring-primary/20 xl:h-10",
                        active
                          ? "bg-primary-soft text-primary"
                          : "text-body-text hover:bg-surface-soft hover:text-ink",
                      )}
                    >
                      <item.icon className="size-[18px] shrink-0" aria-hidden />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

function AccountFooter({ email, onLogout }: { email?: string; onLogout: () => void }) {
  return (
    <div className="space-y-2 border-t border-hairline-soft pt-4">
      {email && <p className="caption truncate px-4 text-body-text">{email}</p>}
      <Button variant="ghost" size="sm" className="w-full justify-start text-body-text" onClick={onLogout}>
        <LogOut aria-hidden /> Cerrar sesión
      </Button>
    </div>
  );
}

/** Consola de operación de Bringo — un rol de equipo, cada sección gateada por el suyo (ADMIN ve todo). */
function AdminShell({ children }: { children: React.ReactNode }) {
  const { user, hasRole, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  const isTeamMember = TEAM_ROLES.some(hasRole);

  if (!isTeamMember) {
    return (
      <PageContainer size="narrow" className="py-16 sm:py-24">
        <EmptyState
          illustration={<ShieldIllustration />}
          title="Acceso restringido"
          description="La consola de operación requiere un rol de equipo."
          action={
            <Button asChild variant="secondary">
              <Link href="/comprar">Ir a la aplicación</Link>
            </Button>
          }
        />
      </PageContainer>
    );
  }

  const visibleNav = NAV.filter(
    (item) => item.role === "ANY" || hasRole("ADMIN") || hasRole(item.role),
  );
  const requiredRole = requiredRoleFor(pathname);
  const canAccessSection =
    requiredRole === "ANY" || hasRole("ADMIN") || hasRole(requiredRole);

  async function handleLogout() {
    await logout();
    router.replace("/login");
  }

  return (
    <div className="flex min-h-screen flex-col bg-background xl:flex-row">
      {/* Escritorio: barra lateral fija */}
      <aside className="sticky top-0 hidden h-screen w-[272px] shrink-0 flex-col gap-8 overflow-y-auto border-r border-hairline bg-background px-3 py-6 xl:flex">
        <div className="px-4">
          <AdminBrand />
        </div>
        <AdminNav items={visibleNav} pathname={pathname} className="flex-1" />
        <AccountFooter email={user?.email} onLogout={handleLogout} />
      </aside>

      {/* Móvil, tableta y portátil estrecho: barra superior con menú lateral */}
      <header className="sticky top-0 z-40 flex h-14 items-center gap-2 border-b border-hairline bg-background/95 px-2 backdrop-blur supports-[backdrop-filter]:bg-background/80 xl:hidden">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Abrir menú"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(true)}
        >
          <Menu />
        </Button>
        <AdminBrand />
      </header>
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" aria-describedby={undefined} className="gap-6 overflow-y-auto px-3 pt-5">
          <SheetTitle className="sr-only">Menú de la consola</SheetTitle>
          <div className="px-4 pr-12">
            <AdminBrand onNavigate={() => setMenuOpen(false)} />
          </div>
          <AdminNav
            items={visibleNav}
            pathname={pathname}
            onNavigate={() => setMenuOpen(false)}
            className="flex-1"
          />
          <AccountFooter email={user?.email} onLogout={handleLogout} />
        </SheetContent>
      </Sheet>

      <main className="min-w-0 flex-1">
        {canAccessSection ? (
          children
        ) : (
          <PageContainer size="narrow" className="py-16 sm:py-24">
            <EmptyState
              illustration={<ShieldIllustration />}
              title="Acceso restringido"
              description="Tu rol no tiene acceso a esta sección. Secciones disponibles:"
              action={visibleNav.map((item) => (
                <Button key={item.href} asChild variant="secondary" size="sm">
                  <Link href={item.href}>{item.label}</Link>
                </Button>
              ))}
            />
          </PageContainer>
        )}
      </main>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth>
      <AdminShell>{children}</AdminShell>
    </RequireAuth>
  );
}
