"use client";

import { Check, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { ListSkeleton } from "@/components/feedback/list-skeleton";
import { SearchIllustration } from "@/components/illustrations/spot";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AdminUser, useAdminUsers, useSetTeamRoles } from "@/features/admin/api";
import { flattenPages } from "@/features/admin/pagination";
import { TEAM_ROLES, teamRoleLabel } from "@/features/admin/roles";
import { useDebouncedValue } from "@/features/admin/use-debounced-value";
import { useAuth } from "@/features/auth/auth-provider";
import { cn } from "@/lib/utils";
import { personLabel, roleLabel } from "./admin-format";
import { PersonAvatar, UserStatusBadge } from "./admin-ui";
import { LoadMore } from "./load-more";

function RoleChip({
  user,
  role,
  isSelf,
}: {
  user: AdminUser;
  role: string;
  isSelf: boolean;
}) {
  const setRoles = useSetTeamRoles();
  const active = user.roles.includes(role);
  const currentTeamRoles = user.roles.filter((r) => (TEAM_ROLES as string[]).includes(r));
  const lockedAdminOnSelf = isSelf && role === "ADMIN";

  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={setRoles.isPending || lockedAdminOnSelf}
      title={lockedAdminOnSelf ? "No puedes quitarte tu propio rol de administrador" : undefined}
      onClick={() => {
        const next = active
          ? currentTeamRoles.filter((r) => r !== role)
          : [...currentTeamRoles, role];
        setRoles.mutate({ userId: user.id, roles: next });
      }}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors outline-none focus-visible:ring-4 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50",
        active
          ? "border-primary/30 bg-primary-soft text-primary"
          : "border-hairline bg-background text-body-text hover:border-muted-soft hover:text-ink",
      )}
    >
      {active && <Check className="size-4" aria-hidden />}
      {teamRoleLabel(role)}
    </button>
  );
}

export function TeamRoles() {
  const [q, setQ] = useState("");
  const debouncedQ = useDebouncedValue(q.trim(), 300);
  const users = useAdminUsers(debouncedQ);
  const rows = useMemo(() => flattenPages(users.data?.pages), [users.data]);
  const { user: me } = useAuth();

  return (
    <PageContainer>
      <PageHeader
        title="Equipo"
        description="Roles internos por usuario: Admin, Operación, Soporte de disputas y Riesgo / Legal."
      />

      <div className="max-w-md space-y-2">
        <Label htmlFor="team-search">Buscar usuario</Label>
        <div className="relative">
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="team-search"
            type="search"
            placeholder="Nombre, correo o teléfono"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="pl-11"
          />
        </div>
      </div>

      {users.isPending ? (
        <ListSkeleton rows={5} />
      ) : users.isError && !users.data ? (
        <ErrorState title="No se pudieron cargar los usuarios" error={users.error} onRetry={() => void users.refetch()} />
      ) : rows.length === 0 ? (
        <EmptyState
          illustration={<SearchIllustration />}
          title="Sin resultados"
          description={q ? `Ningún usuario coincide con «${q}».` : "No hay usuarios registrados."}
        />
      ) : (
        <>
          <ul className="divide-y divide-hairline-soft overflow-hidden rounded-[24px] border border-hairline bg-card">
            {rows.map((u) => {
              const name = personLabel(u.firstName, u.email);
              const customerRoles = u.roles.filter((r) => !(TEAM_ROLES as string[]).includes(r));
              return (
                <li
                  key={u.id}
                  className="flex flex-col gap-4 px-4 py-4 sm:px-5 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <PersonAvatar name={name} />
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2">
                        <span className="title-sm truncate text-ink">{u.firstName ?? "Sin nombre"}</span>
                        {u.status !== "ACTIVE" && <UserStatusBadge status={u.status} />}
                      </p>
                      <p className="caption truncate text-body-text">
                        {u.email}
                        {" · "}
                        {customerRoles.length > 0
                          ? customerRoles.map(roleLabel).join(", ")
                          : "Sin roles de cliente"}
                      </p>
                    </div>
                  </div>
                  <div role="group" aria-label={`Roles de equipo de ${name}`} className="flex flex-wrap gap-2">
                    {TEAM_ROLES.map((role) => (
                      <RoleChip key={role} user={u} role={role} isSelf={u.id === me?.id} />
                    ))}
                  </div>
                </li>
              );
            })}
          </ul>
          <LoadMore query={users} loaded={rows.length} noun={["usuario cargado", "usuarios cargados"]} />
        </>
      )}
    </PageContainer>
  );
}
