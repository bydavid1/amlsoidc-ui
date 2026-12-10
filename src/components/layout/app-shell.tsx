"use client";

import { Bell, LayoutDashboard, LogOut, Plane, ShoppingBag, User, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { TEAM_ROLES } from "@/features/admin/roles";
import { useAuth } from "@/features/auth/auth-provider";
import { useUnreadCount } from "@/features/notifications/api";
import { cn } from "@/lib/utils";

type NavItem = { href: string; label: string; icon: LucideIcon; match: string[] };

const SPACES: NavItem[] = [
  { href: "/comprar", label: "Comprar", icon: ShoppingBag, match: ["/comprar"] },
  { href: "/viajar", label: "Viajar", icon: Plane, match: ["/viajar", "/verificacion"] },
];

function isActive(pathname: string, item: NavItem) {
  return item.match.some((m) => pathname === m || pathname.startsWith(`${m}/`));
}

function unreadLabel(unread: number) {
  return unread > 9 ? "9+" : String(unread);
}

/**
 * top-nav-light del design system (64px, wordmark, cambio de espacio) en
 * escritorio; en móvil, barra superior mínima y navegación inferior fija.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout, hasRole } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const unread = useUnreadCount();
  const isTeamMember = TEAM_ROLES.some(hasRole);
  const initial = (user?.firstName ?? user?.email ?? "?").trim().charAt(0).toUpperCase();

  async function handleLogout() {
    await logout();
    router.replace("/login");
  }

  const mobileItems: (NavItem & { badge?: number })[] = [
    ...SPACES,
    { href: "/notificaciones", label: "Notificaciones", icon: Bell, match: ["/notificaciones"], badge: unread },
    { href: "/cuenta", label: "Cuenta", icon: User, match: ["/cuenta"] },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-40 border-b border-hairline bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-8">
            <Link href="/comprar" className="title-md font-bold text-primary">
              bringo
            </Link>
            <nav aria-label="Espacios" className="hidden items-center gap-1 md:flex">
              {SPACES.map((space) => (
                <Link
                  key={space.href}
                  href={space.href}
                  aria-current={isActive(pathname, space) ? "page" : undefined}
                  className={cn(
                    "inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors",
                    isActive(pathname, space)
                      ? "bg-surface-strong text-ink"
                      : "text-body-text hover:bg-surface-soft hover:text-ink",
                  )}
                >
                  <space.icon className="size-4" aria-hidden />
                  {space.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-1.5">
            {isTeamMember && (
              <Button asChild variant="ghost" size="sm" className="text-primary">
                <Link href="/admin">
                  <LayoutDashboard aria-hidden /> Operación
                </Link>
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="relative hidden md:inline-flex"
              aria-label={unread > 0 ? `Notificaciones (${unread} sin leer)` : "Notificaciones"}
              onClick={() => router.push("/notificaciones")}
            >
              <Bell />
              {unread > 0 && (
                <span className="absolute top-1 right-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                  {unreadLabel(unread)}
                </span>
              )}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Cuenta"
                  className="hidden size-10 items-center justify-center rounded-full bg-primary-soft text-sm font-semibold text-primary transition-colors outline-none hover:bg-primary/15 focus-visible:ring-4 focus-visible:ring-primary/20 md:inline-flex"
                >
                  {initial}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuLabel className="space-y-0.5">
                  {user?.firstName && <span className="block text-sm font-medium text-ink">{user.firstName}</span>}
                  <span className="block truncate">{user?.email}</span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => router.push("/cuenta")}>
                  <User /> Mi cuenta
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleLogout} variant="destructive">
                  <LogOut /> Cerrar sesión
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <main className="flex-1 pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0">{children}</main>

      <nav
        aria-label="Navegación principal"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-hairline bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <ul className="grid h-16 grid-cols-4">
          {mobileItems.map((item) => {
            const active = isActive(pathname, item);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex h-full flex-col items-center justify-center gap-1 text-xs font-medium transition-colors",
                    active ? "text-primary" : "text-body-text",
                  )}
                >
                  <span className="relative">
                    <item.icon className="size-5" aria-hidden />
                    {item.badge ? (
                      <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                        {unreadLabel(item.badge)}
                      </span>
                    ) : null}
                  </span>
                  <span className="max-w-full truncate tracking-tight">{item.label}</span>
                  {item.badge ? <span className="sr-only">({item.badge} sin leer)</span> : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
