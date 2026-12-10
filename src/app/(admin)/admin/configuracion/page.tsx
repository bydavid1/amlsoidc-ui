"use client";

import { Info, Workflow } from "lucide-react";
import { useMemo, useState } from "react";
import { ErrorState } from "@/components/feedback/error-state";
import { FormActions, FormSection } from "@/components/layout/form-section";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useActiveFlowSetting, useSetActiveFlowSetting } from "@/features/admin/api";
import { flowDescription, flowLabel } from "@/features/admin/components/admin-format";

type FlowType =
  | "TRAVELER_PURCHASES_PRODUCT"
  | "BRINGO_PURCHASES_DIRECT_DELIVERY"
  | "BRINGO_PURCHASES_HUB_DELIVERY";

const FLOW_OPTIONS: FlowType[] = [
  "TRAVELER_PURCHASES_PRODUCT",
  "BRINGO_PURCHASES_DIRECT_DELIVERY",
  "BRINGO_PURCHASES_HUB_DELIVERY",
];

export default function AdminConfigurationPage() {
  const setting = useActiveFlowSetting();
  const setFlow = useSetActiveFlowSetting();

  const initialFlow = setting.data?.activeFlowType;
  const [pendingFlow, setPendingFlow] = useState<typeof initialFlow>();
  const [reason, setReason] = useState("");

  const selectedFlow = pendingFlow ?? initialFlow;

  const changed = useMemo(() => {
    return Boolean(initialFlow && selectedFlow && initialFlow !== selectedFlow);
  }, [initialFlow, selectedFlow]);

  const selectedDescription = selectedFlow ? flowDescription(selectedFlow) : null;

  return (
    <PageContainer size="narrow">
      <PageHeader title="Configuración" />

      {setting.isLoading ? (
        <div aria-busy aria-label="Cargando" className="space-y-4">
          <Skeleton className="h-72 w-full rounded-[24px]" />
        </div>
      ) : setting.isError ? (
        <ErrorState title="No se pudo cargar la configuración" error={setting.error} onRetry={() => void setting.refetch()} />
      ) : (
        <form
          className="space-y-6"
          onSubmit={(event) => {
            event.preventDefault();
            if (!selectedFlow) return;
            setFlow.mutate(
              { activeFlowType: selectedFlow, reason: reason.trim() || undefined },
              {
                onSuccess: () => {
                  setReason("");
                },
              },
            );
          }}
        >
          <FormSection title="Flujo de cumplimiento" icon={Workflow}>
            <div className="space-y-1 rounded-[16px] bg-surface-soft p-4 sm:col-span-2">
              <p className="caption text-body-text">Flujo activo</p>
              <p className="title-sm text-ink">{initialFlow ? flowLabel(initialFlow) : "No configurado"}</p>
              {initialFlow && flowDescription(initialFlow) && (
                <p className="body-sm text-body-text">{flowDescription(initialFlow)}</p>
              )}
            </div>

            <div className="flex min-w-0 flex-col gap-2 sm:col-span-2">
              <Label htmlFor="flow-select">Nuevo flujo</Label>
              <Select value={selectedFlow} onValueChange={(value) => setPendingFlow(value as FlowType)}>
                <SelectTrigger id="flow-select" aria-describedby="flow-select-hint">
                  <SelectValue placeholder="Selecciona un flujo" />
                </SelectTrigger>
                <SelectContent>
                  {FLOW_OPTIONS.map((value) => (
                    <SelectItem key={value} value={value}>
                      {flowLabel(value)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectedDescription && (
                <p id="flow-select-hint" className="caption text-body-text">
                  {selectedDescription}
                </p>
              )}
            </div>

            <div className="flex min-w-0 flex-col gap-2 sm:col-span-2">
              <Label htmlFor="flow-reason">Motivo (opcional)</Label>
              <Input
                id="flow-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Piloto de flujo B en San Salvador"
              />
            </div>

            <Alert variant="info" className="sm:col-span-2">
              <Info />
              <AlertDescription>
                El cambio aplica solo a pedidos nuevos. Los pedidos existentes conservan su flujo.
              </AlertDescription>
            </Alert>
          </FormSection>

          <FormActions>
            <Button type="submit" disabled={!changed || setFlow.isPending || !selectedFlow}>
              {setFlow.isPending ? "Guardando…" : "Guardar flujo"}
            </Button>
          </FormActions>
        </form>
      )}
    </PageContainer>
  );
}
