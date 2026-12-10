"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plane } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { RouteIllustration } from "@/components/illustrations/spot";
import { FormActions, FormSection } from "@/components/layout/form-section";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCities, useCorridors } from "@/features/geography/api";
import { ApiError } from "@/lib/api/types";
import { tripsApi } from "../api";
import { arrivalDateError, arrivalDateToIso, minArrivalDate } from "../arrival-date";
import { CreateTripFormValues, createTripFormSchema } from "../schemas";
import { formatDay } from "./trip-format";
import { TripRoute } from "./trip-route";

const NO_CITY = "__none__";
const DATE_INPUT = /^\d{4}-\d{2}-\d{2}$/;

function SummaryItem({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-0.5">
      <dt className="caption text-body-text">{label}</dt>
      <dd className="body-sm font-medium text-ink">{children}</dd>
    </div>
  );
}

export function CreateTripForm() {
  const router = useRouter();
  const corridors = useCorridors();

  const corridorRows = useMemo(() => corridors.data ?? [], [corridors.data]);

  const origins = useMemo(() => {
    const byId = new Map<string, (typeof corridorRows)[number]["origin"]>();
    for (const row of corridorRows) {
      byId.set(row.origin.id, row.origin);
    }
    return Array.from(byId.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [corridorRows]);

  const form = useForm<CreateTripFormValues>({
    resolver: zodResolver(createTripFormSchema),
    defaultValues: { corridorKey: "", destinationCityId: NO_CITY, arrivalDate: "" },
  });

  const corridorKey = useWatch({ control: form.control, name: "corridorKey" });
  const destinationCityId = useWatch({ control: form.control, name: "destinationCityId" });
  const arrivalDate = useWatch({ control: form.control, name: "arrivalDate" });
  const selectedOriginId = corridorKey ? corridorKey.split("|")[0] : "";
  const selectedDestinationId = corridorKey ? corridorKey.split("|")[1] : "";

  const destinationsForOrigin = useMemo(() => {
    if (!selectedOriginId) return [];
    const byId = new Map<string, (typeof corridorRows)[number]["destination"]>();
    for (const row of corridorRows) {
      if (row.origin.id === selectedOriginId) {
        byId.set(row.destination.id, row.destination);
      }
    }
    return Array.from(byId.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [corridorRows, selectedOriginId]);

  const selectedOrigin = origins.find((country) => country.id === selectedOriginId) ?? null;
  const selectedDestination =
    destinationsForOrigin.find((country) => country.id === selectedDestinationId) ?? null;

  const destinationCountryId = selectedDestination?.id ?? null;
  const cities = useCities(destinationCountryId);
  const selectedCityName =
    destinationCityId && destinationCityId !== NO_CITY
      ? cities.data?.find((city) => city.id === destinationCityId)?.name
      : undefined;

  // primera fecha que acepta la API (en UTC−6, desde las 18:00 es pasado mañana)
  const minArrival = minArrivalDate();

  async function onSubmit(values: CreateTripFormValues) {
    const [originCountryId, destCountryId] = values.corridorKey.split("|");
    try {
      const trip = await tripsApi.create({
        originCountryId,
        destinationCountryId: destCountryId,
        destinationCityId:
          values.destinationCityId && values.destinationCityId !== NO_CITY
            ? values.destinationCityId
            : undefined,
        arrivalDate: arrivalDateToIso(values.arrivalDate),
      });
      await tripsApi.publish(trip.id);
      toast.success("Viaje publicado. Consulta los encargos compatibles desde el viaje.");
      router.replace("/viajar");
    } catch (error) {
      if (error instanceof ApiError) {
        switch (error.code) {
          case "PROFILE_INCOMPLETE":
            toast.error("Completa tu perfil (nombre y teléfono) para publicar viajes.");
            router.push("/onboarding?next=/viajar/nuevo");
            return;
          case "TRAVELER_PROFILE_REQUIRED":
            toast.error("Activa el perfil de viajero para publicar viajes.");
            return;
          case "CORRIDOR_NOT_ENABLED":
            form.setError("corridorKey", { message: "Ruta no habilitada." });
            return;
          case "TRIP_ARRIVAL_IN_PAST":
            form.setError("arrivalDate", {
              message: arrivalDateError(values.arrivalDate) ?? "La fecha de llegada debe ser posterior a hoy.",
            });
            return;
          case "VALIDATION_ERROR":
            for (const d of error.validationDetails) {
              // el DTO repite la regla de fecha con @MinDate y un mensaje en inglés
              if (d.field === "arrivalDate") {
                form.setError("arrivalDate", {
                  message:
                    arrivalDateError(values.arrivalDate) ?? "La fecha de llegada debe ser posterior a hoy.",
                });
                continue;
              }
              form.setError(d.field as keyof CreateTripFormValues, {
                message: d.errors.join(". "),
              });
            }
            return;
        }
      }
      toast.error("No se pudo publicar el viaje. Inténtalo de nuevo.");
    }
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6" noValidate>
          <FormSection title="Datos del viaje" icon={Plane}>
            <FormField
              control={form.control}
              name="corridorKey"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>País de origen</FormLabel>
                  <Select
                    onValueChange={(v) => {
                      const destinations = corridorRows.filter((row) => row.origin.id === v);
                      const defaultDestination = destinations[0]?.destination;
                      if (defaultDestination) {
                        field.onChange(`${v}|${defaultDestination.id}`);
                      } else {
                        field.onChange("");
                      }
                      form.setValue("destinationCityId", NO_CITY);
                    }}
                    value={selectedOriginId}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={corridors.isLoading ? "Cargando…" : "Seleccionar país"} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {origins.map((country) => (
                        <SelectItem key={country.id} value={country.id}>
                          {country.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* El destino forma parte de la misma ruta (corridorKey = origen|destino) */}
            <FormField
              control={form.control}
              name="corridorKey"
              render={() => (
                <FormItem>
                  <FormLabel>País de destino</FormLabel>
                  <Select
                    onValueChange={(destinationId) => {
                      if (!selectedOrigin) return;
                      form.setValue("corridorKey", `${selectedOrigin.id}|${destinationId}`, {
                        shouldValidate: true,
                      });
                      form.setValue("destinationCityId", NO_CITY);
                    }}
                    value={selectedDestinationId}
                    disabled={!selectedOrigin}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Seleccionar país" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {destinationsForOrigin.map((country) => (
                        <SelectItem key={country.id} value={country.id}>
                          {country.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="destinationCityId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="gap-1">
                    Ciudad de llegada
                    <span className="font-normal text-body-text">(opcional)</span>
                  </FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value}
                    disabled={!destinationCountryId}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Seleccionar ciudad" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value={NO_CITY}>Sin especificar</SelectItem>
                      {cities.data?.map((city) => (
                        <SelectItem key={city.id} value={city.id}>
                          {city.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="arrivalDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Fecha de llegada</FormLabel>
                  <FormControl>
                    <Input type="date" min={minArrival} {...field} />
                  </FormControl>
                  <FormDescription>Define qué encargos son compatibles con el viaje.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </FormSection>

          <FormActions>
            <Button asChild variant="outline">
              <Link href="/viajar">Cancelar</Link>
            </Button>
            <Button type="submit" disabled={form.formState.isSubmitting}>
              <Plane aria-hidden /> {form.formState.isSubmitting ? "Publicando…" : "Publicar viaje"}
            </Button>
          </FormActions>
        </form>
      </Form>

      <aside aria-label="Resumen del viaje" className="hidden lg:block">
        <div className="space-y-5 rounded-[24px] border border-hairline bg-surface-soft p-6">
          <div className="mx-auto h-28 w-40">
            <RouteIllustration />
          </div>
          <h2 className="title-sm text-ink">Resumen</h2>
          <dl className="space-y-4">
            <SummaryItem label="Ruta">
              {selectedOrigin && selectedDestination ? (
                <TripRoute origin={selectedOrigin.name} destination={selectedDestination.name} />
              ) : (
                <span className="text-muted-soft">Sin seleccionar</span>
              )}
            </SummaryItem>
            <SummaryItem label="Ciudad de llegada">
              {selectedCityName ?? <span className="text-muted-soft">Sin especificar</span>}
            </SummaryItem>
            <SummaryItem label="Fecha de llegada">
              {arrivalDate && DATE_INPUT.test(arrivalDate) ? (
                formatDay(arrivalDate, "d 'de' MMMM yyyy")
              ) : (
                <span className="text-muted-soft">Sin seleccionar</span>
              )}
            </SummaryItem>
          </dl>
        </div>
      </aside>
    </div>
  );
}
