"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowRight,
  ClipboardCheck,
  History,
  MapPin,
  PackageCheck,
  Route,
  ShoppingCart,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { DetailItem, DetailList } from "@/components/data/detail-list";
import { IconTile } from "@/components/feedback/icon-tile";
import { FormActions, FormSection } from "@/components/layout/form-section";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import { formatDay } from "@/lib/dates";
import { ordersApi } from "../api";
import { useSizeQuotes } from "../hooks";
import { isQuotablePrice, parseOrderPrefill } from "../order-prefill";
import { CreateOrderFormValues, createOrderFormSchema } from "../schemas";
import { productResolver } from "../product-resolver";
import { FormSteps } from "./form-steps";
import { formatMoney, LONG_DATE_PATTERN, sizeLabel, storeHost } from "./order-format";
import { SizeIcon } from "./size-icon";
import { SizeSelector } from "./size-selector";

const MAX_DELIVERY_DAYS = 120;

/** Campo del DTO (`details[].field`) → campo del formulario. */
const VALIDATION_FIELD_MAP: Record<string, keyof CreateOrderFormValues> = {
  destinationCountryId: "destinationCountryId",
  destinationCityId: "destinationCityId",
  productName: "productName",
  productUrl: "productUrl",
  estimatedPriceAmount: "estimatedPriceAmount",
  sizeCategory: "sizeCategory",
  neededBy: "neededBy",
};

/** Campos del paso «Entrega»; el resto está en «Producto». */
const STEP_1_FIELDS: ReadonlySet<keyof CreateOrderFormValues> = new Set([
  "destinationCountryId",
  "destinationCityId",
  "neededBy",
]);
const DESTINATION_PREFERENCE_KEY = "bringo.buyer.destination.v1";

type UrlAnalysisState = "idle" | "analyzing" | "resolved" | "unresolved" | "invalid";
type FormStep = 0 | 1 | 2;
type DestinationPreference = { countryId: string; cityId: string };

const FORM_STEPS = ["Producto", "Entrega", "Resumen"] as const;

/** Atajos de la fecha límite: días desde hoy (`null` = sin fecha límite). */
const DEADLINE_SHORTCUTS: Array<{ label: string; days: number | null }> = [
  { label: "Sin fecha límite", days: null },
  { label: "2 semanas", days: 14 },
  { label: "1 mes", days: 30 },
  { label: "2 meses", days: 60 },
];

function toDateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dateFromToday(days: number): string {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return toDateInputValue(date);
}

export function CreateOrderForm() {
  const router = useRouter();
  const corridors = useCorridors();

  const searchParams = useSearchParams();
  // name, url, price, size y repeat: ver order-prefill.ts
  const prefill = parseOrderPrefill(searchParams);
  const prefillPrice = prefill.price;
  const sizeLabelId = useId();

  const [manualOriginCountryId, setManualOriginCountryId] = useState("");
  const [step, setStep] = useState<FormStep>(0);
  const hasRestoredDestinationRef = useRef(false);
  const productNameInputRef = useRef<HTMLInputElement | null>(null);
  const estimatedPriceInputRef = useRef<HTMLInputElement | null>(null);
  const sizeInputRef = useRef<HTMLInputElement | null>(null);

  const form = useForm<CreateOrderFormValues>({
    resolver: zodResolver(createOrderFormSchema),
    defaultValues: {
      destinationCountryId: "",
      destinationCityId: "",
      productName: prefill.name,
      productUrl: prefill.url,
      ...(typeof prefillPrice === "number" ? { estimatedPriceAmount: prefillPrice } : {}),
      // sin `size` válido en la URL no se preselecciona: el comprador lo elige
      ...(prefill.size ? { sizeCategory: prefill.size } : {}),
      neededBy: "",
    },
  });

  const corridorRows = useMemo(() => corridors.data ?? [], [corridors.data]);
  const destinationCountries = useMemo(() => {
    const byId = new Map<string, (typeof corridorRows)[number]["destination"]>();
    for (const corridor of corridorRows) {
      byId.set(corridor.destination.id, corridor.destination);
    }
    return Array.from(byId.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [corridorRows]);

  const destinationCountryId =
    useWatch({ control: form.control, name: "destinationCountryId" }) || null;
  const destinationCityId = useWatch({ control: form.control, name: "destinationCityId" }) || null;
  const destinationCountry =
    destinationCountries.find((country) => country.id === destinationCountryId) ?? null;

  const originOptionsForDestination = useMemo(() => {
    if (!destinationCountryId) return [];
    const byId = new Map<string, (typeof corridorRows)[number]["origin"]>();
    for (const corridor of corridorRows) {
      if (corridor.destination.id === destinationCountryId) {
        byId.set(corridor.origin.id, corridor.origin);
      }
    }
    return Array.from(byId.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [corridorRows, destinationCountryId]);

  const productUrl = useWatch({ control: form.control, name: "productUrl" });
  const productName = useWatch({ control: form.control, name: "productName" });

  const normalizedProductUrl = productUrl?.trim() ?? "";
  const parsedProductUrl = useMemo(() => {
    if (!normalizedProductUrl) return null;
    try {
      const url = new URL(normalizedProductUrl);
      return url.protocol.startsWith("http") ? url : null;
    } catch {
      return null;
    }
  }, [normalizedProductUrl]);

  const resolverQuery = useQuery({
    queryKey: ["orders", "product-resolution", normalizedProductUrl, prefillPrice],
    queryFn: () =>
      productResolver.resolve({
        url: normalizedProductUrl,
        prefillName: productName,
        prefillPrice,
      }),
    enabled: !!parsedProductUrl,
    staleTime: 60_000,
  });

  const resolvedProduct =
    resolverQuery.data?.status === "resolved" ? resolverQuery.data.data : null;

  const detectedOrigin = useMemo(() => {
    if (!resolvedProduct?.purchaseCountryIso2) return null;
    const iso2 = resolvedProduct.purchaseCountryIso2.toUpperCase();
    return (
      originOptionsForDestination.find((country) => country.iso2.toUpperCase() === iso2) ??
      null
    );
  }, [originOptionsForDestination, resolvedProduct]);

  const isDetectedOriginStrict =
    !!resolvedProduct?.purchaseCountryIso2 && resolvedProduct.confidence === "high";

  const selectedOrigin = useMemo(() => {
    if (detectedOrigin) return detectedOrigin;
    if (!manualOriginCountryId) return null;
    return (
      originOptionsForDestination.find((origin) => origin.id === manualOriginCountryId) ?? null
    );
  }, [detectedOrigin, manualOriginCountryId, originOptionsForDestination]);

  const corridorAvailable =
    !!selectedOrigin &&
    !!destinationCountryId &&
    corridorRows.some(
      (corridor) =>
        corridor.origin.id === selectedOrigin.id &&
        corridor.destination.id === destinationCountryId,
    );

  const cities = useCities(destinationCountryId);

  const urlState: UrlAnalysisState = !normalizedProductUrl
    ? "idle"
    : !parsedProductUrl
      ? "invalid"
      : resolverQuery.isFetching
        ? "analyzing"
        : resolvedProduct
          ? "resolved"
          : "unresolved";

  useEffect(() => {
    if (!resolvedProduct) return;
    const nameState = form.getFieldState("productName");
    const priceState = form.getFieldState("estimatedPriceAmount");

    if (resolvedProduct.productName && !nameState.isDirty) {
      form.setValue("productName", resolvedProduct.productName, { shouldValidate: true });
    }
    if (
      typeof resolvedProduct.priceAmount === "number" &&
      Number.isFinite(resolvedProduct.priceAmount) &&
      !priceState.isDirty
    ) {
      form.setValue("estimatedPriceAmount", resolvedProduct.priceAmount, {
        shouldValidate: true,
      });
    }
  }, [form, resolvedProduct]);

  useEffect(() => {
    if (hasRestoredDestinationRef.current) return;
    if (!destinationCountries.length) return;
    if (form.getValues("destinationCountryId")) {
      hasRestoredDestinationRef.current = true;
      return;
    }

    if (typeof window === "undefined") return;

    try {
      const raw = window.localStorage.getItem(DESTINATION_PREFERENCE_KEY);
      if (!raw) {
        hasRestoredDestinationRef.current = true;
        return;
      }

      const parsed = JSON.parse(raw) as Partial<DestinationPreference>;
      if (typeof parsed.countryId !== "string") {
        hasRestoredDestinationRef.current = true;
        return;
      }

      const countryExists = destinationCountries.some((country) => country.id === parsed.countryId);
      if (!countryExists) {
        hasRestoredDestinationRef.current = true;
        return;
      }

      form.setValue("destinationCountryId", parsed.countryId, { shouldValidate: false });
    } catch {
      // Ignore malformed local data and continue with empty defaults.
    } finally {
      hasRestoredDestinationRef.current = true;
    }
  }, [destinationCountries, form]);

  useEffect(() => {
    if (!hasRestoredDestinationRef.current) return;
    if (!destinationCountryId) return;
    if (form.getValues("destinationCityId")) return;
    if (!cities.data?.length) return;
    if (typeof window === "undefined") return;

    try {
      const raw = window.localStorage.getItem(DESTINATION_PREFERENCE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<DestinationPreference>;
      if (
        typeof parsed.countryId !== "string" ||
        typeof parsed.cityId !== "string" ||
        parsed.countryId !== destinationCountryId
      ) {
        return;
      }

      const cityExists = cities.data.some((city) => city.id === parsed.cityId);
      if (!cityExists) return;

      form.setValue("destinationCityId", parsed.cityId, { shouldValidate: false });
    } catch {
      // Ignore malformed local data and continue with manual selection.
    }
  }, [cities.data, destinationCountryId, form]);

  useEffect(() => {
    if (!destinationCountryId || !destinationCityId) return;
    if (typeof window === "undefined") return;

    const payload: DestinationPreference = {
      countryId: destinationCountryId,
      cityId: destinationCityId,
    };

    try {
      window.localStorage.setItem(DESTINATION_PREFERENCE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage failures (private mode/full quota) without blocking checkout flow.
    }
  }, [destinationCountryId, destinationCityId]);

  const price = useWatch({ control: form.control, name: "estimatedPriceAmount" });
  const sizeCategory = useWatch({ control: form.control, name: "sizeCategory" });
  // Una cotización por tamaño, con debounce; el resumen reutiliza la del tamaño elegido.
  const sizeQuotes = useSizeQuotes(price);
  const selectedQuote = sizeCategory ? sizeQuotes[sizeCategory] : null;
  const estimatedTotal = selectedQuote?.total;

  // «Servicio de entrega» = total − precio: el comprador ya conoce ambos (decisión 2026-12-10).
  const serviceAmount =
    typeof estimatedTotal === "number" && typeof price === "number"
      ? Math.max(0, estimatedTotal - price)
      : null;
  const maxDeliveryDate = dateFromToday(MAX_DELIVERY_DAYS);

  // Solo presentación del resumen.
  const neededBy = useWatch({ control: form.control, name: "neededBy" });
  const destinationCity = cities.data?.find((city) => city.id === destinationCityId) ?? null;
  const productHost = storeHost(normalizedProductUrl);

  function focusField(
    fieldName: "productName" | "estimatedPriceAmount" | "sizeCategory",
    inputRef: React.RefObject<HTMLInputElement | null>,
  ) {
    form.setFocus(fieldName);

    requestAnimationFrame(() => {
      const input = inputRef.current;
      if (!input) return;
      input.focus({ preventScroll: true });
      input.scrollIntoView({ behavior: "smooth", block: "center" });
      if (fieldName === "estimatedPriceAmount") {
        input.select();
      }
    });
  }

  async function goToNextStep() {
    if (step === 0) {
      if (urlState === "analyzing") {
        toast.info("Análisis del enlace en curso.");
        return;
      }

      const hasResolvedName = !!resolvedProduct?.productName;
      const hasResolvedPrice =
        typeof resolvedProduct?.priceAmount === "number" &&
        Number.isFinite(resolvedProduct.priceAmount) &&
        resolvedProduct.priceAmount > 0;
      const currentName = (form.getValues("productName") ?? "").trim();
      const currentPrice = form.getValues("estimatedPriceAmount");

      if (!hasResolvedName && currentName.length < 2) {
        focusField("productName", productNameInputRef);
        void form.trigger("productName");
        toast.info("Ingresa el nombre del producto.");
        return;
      }

      if (
        !hasResolvedPrice &&
        !(typeof currentPrice === "number" && Number.isFinite(currentPrice) && currentPrice > 0)
      ) {
        focusField("estimatedPriceAmount", estimatedPriceInputRef);
        void form.trigger("estimatedPriceAmount");
        toast.info("Ingresa el precio estimado del producto.");
        return;
      }

      const valid = await form.trigger(["productUrl", "productName", "estimatedPriceAmount"]);
      if (!valid) return;
      if (!(await form.trigger("sizeCategory"))) {
        focusField("sizeCategory", sizeInputRef);
        return;
      }
      setStep(1);
      return;
    }

    if (step === 1) {
      const valid = await form.trigger(["destinationCountryId", "destinationCityId", "neededBy"]);
      if (!valid) return;
      if (!selectedOrigin) {
        toast.error("Selecciona el país de compra.");
        return;
      }
      if (!corridorAvailable) {
        form.setError("destinationCountryId", {
          message: "Ruta no habilitada para este país de compra y destino.",
        });
        return;
      }
      setStep(2);
    }
  }

  function goToPreviousStep() {
    setStep((current) => (current === 0 ? 0 : ((current - 1) as FormStep)));
  }

  async function onSubmit(values: CreateOrderFormValues) {
    const originCountryId = selectedOrigin?.id ?? null;
    if (!originCountryId) {
      const message =
        urlState === "resolved"
          ? "No se pudo determinar el país de compra para este destino."
          : "Selecciona el país de compra.";
      toast.error(message);
      return;
    }

    if (!corridorAvailable) {
      form.setError("destinationCountryId", {
        message: "Ruta no habilitada para este país de compra y destino.",
      });
      return;
    }

    try {
      const order = await ordersApi.create({
        originCountryId,
        destinationCountryId: values.destinationCountryId,
        destinationCityId: values.destinationCityId,
        productName: values.productName,
        productUrl: values.productUrl,
        estimatedPriceAmount: values.estimatedPriceAmount,
        estimatedPriceCurrency: "USD",
        sizeCategory: values.sizeCategory,
        neededBy: values.neededBy ? new Date(values.neededBy).toISOString() : undefined,
      });
      toast.success("Pedido creado. Disponible para los viajeros de la ruta.");
      router.replace(`/comprar/${order.id}`);
    } catch (error) {
      if (error instanceof ApiError) {
        switch (error.code) {
          case "PROFILE_INCOMPLETE":
            toast.error("Completa tu perfil (nombre y teléfono) para continuar.");
            router.push("/onboarding?next=/comprar/nuevo");
            return;
          case "BUYER_PROFILE_REQUIRED":
            toast.error("Activa el perfil de comprador para crear pedidos.");
            return;
          case "CORRIDOR_NOT_ENABLED":
            form.setError("destinationCountryId", {
              message: "Ruta no habilitada.",
            });
            return;
          case "CITY_NOT_IN_DESTINATION_COUNTRY":
            form.setError("destinationCityId", {
              message: "La ciudad no pertenece al país de destino.",
            });
            return;
          case "VALIDATION_ERROR": {
            // El error se muestra en el paso donde está el campo.
            let firstStep: FormStep | null = null;
            for (const d of error.validationDetails) {
              const field = VALIDATION_FIELD_MAP[d.field];
              if (!field) continue;
              form.setError(field, { message: d.errors.join(". ") || "Valor no válido." });
              const fieldStep: FormStep = STEP_1_FIELDS.has(field) ? 1 : 0;
              firstStep = firstStep === null ? fieldStep : (Math.min(firstStep, fieldStep) as FormStep);
            }
            if (firstStep === null) {
              toast.error("Datos del pedido no válidos. Revisa los pasos anteriores.");
            } else {
              setStep(firstStep);
            }
            return;
          }
        }
      }
      toast.error("No se pudo crear el pedido. Intenta de nuevo.");
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormSteps steps={FORM_STEPS} current={step} />

        {step === 0 && (
          <FormSection
            title="Producto"
            icon={ShoppingCart}
            description="El nombre y el precio se completan desde el enlace cuando es posible."
          >
            {prefill.repeat && (
              <Alert variant="info" className="sm:col-span-2">
                <History aria-hidden />
                <AlertTitle>Datos copiados del pedido anterior</AlertTitle>
                <AlertDescription>Verifica el precio actual en la tienda antes de continuar.</AlertDescription>
              </Alert>
            )}
            <FormField
              control={form.control}
              name="productUrl"
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <FormLabel>Enlace del producto</FormLabel>
                  <FormControl>
                    <Input
                      type="url"
                      inputMode="url"
                      autoComplete="url"
                      placeholder="https://www.tienda.com/producto"
                      {...field}
                    />
                  </FormControl>
                  {urlState === "idle" && (
                    <FormDescription>URL de la página del producto en la tienda.</FormDescription>
                  )}
                  {urlState === "analyzing" && (
                    <FormDescription>Analizando enlace…</FormDescription>
                  )}
                  {urlState === "invalid" && (
                    <FormDescription className="text-semantic-down">
                      Introduce un enlace válido.
                    </FormDescription>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />

            {urlState === "unresolved" && (
              <Alert variant="warning" className="sm:col-span-2">
                <AlertCircle aria-hidden />
                <AlertTitle>Datos del producto no detectados</AlertTitle>
                <AlertDescription>Ingresa el nombre y el precio del producto.</AlertDescription>
              </Alert>
            )}

            {urlState === "resolved" && resolvedProduct && (
              <div className="flex items-start gap-3 rounded-[16px] border border-hairline bg-surface-soft p-4 sm:col-span-2">
                <IconTile icon={PackageCheck} size="sm" />
                <div className="min-w-0 space-y-0.5">
                  <p className="caption-strong text-body-text">Producto detectado</p>
                  <p className="title-sm text-ink">
                    {resolvedProduct.productName ?? "Nombre no detectado"}
                  </p>
                  <p className="body-sm text-body-text">
                    {[
                      resolvedProduct.storeName ?? "Tienda no detectada",
                      resolvedProduct.purchaseCountryIso2
                        ? `Compra en ${resolvedProduct.purchaseCountryIso2.toUpperCase()}`
                        : null,
                      typeof resolvedProduct.priceAmount === "number"
                        ? `Precio detectado: ${formatMoney(resolvedProduct.priceAmount)} USD`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
              </div>
            )}

            <FormField
              control={form.control}
              name="productName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nombre del producto</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="iPhone 15 Pro 256 GB"
                      name={field.name}
                      ref={(element) => {
                        field.ref(element);
                        productNameInputRef.current = element;
                      }}
                      onBlur={field.onBlur}
                      value={field.value}
                      onChange={field.onChange}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="estimatedPriceAmount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Precio del producto (USD)</FormLabel>
                  <div className="relative">
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-base text-body-text"
                    >
                      $
                    </span>
                    <FormControl>
                      <Input
                        type="number"
                        inputMode="decimal"
                        step="0.01"
                        min="0"
                        placeholder="0.00"
                        className="pl-8"
                        name={field.name}
                        ref={(element) => {
                          field.ref(element);
                          estimatedPriceInputRef.current = element;
                        }}
                        onBlur={field.onBlur}
                        value={field.value ?? ""}
                        onChange={(e) =>
                          field.onChange(e.target.value === "" ? undefined : Number(e.target.value))
                        }
                      />
                    </FormControl>
                  </div>
                  <FormDescription>Precio aproximado en la tienda.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="sizeCategory"
              render={({ field, fieldState }) => (
                <FormItem className="sm:col-span-2">
                  <span
                    id={sizeLabelId}
                    data-error={!!fieldState.error}
                    className="text-sm font-medium text-ink data-[error=true]:text-destructive"
                  >
                    Tamaño del paquete
                  </span>
                  <FormControl>
                    <SizeSelector
                      name={field.name}
                      value={field.value}
                      onChange={(size) => field.onChange(size)}
                      onBlur={field.onBlur}
                      quotes={sizeQuotes}
                      showTotals={isQuotablePrice(price) && price > 0}
                      labelledBy={sizeLabelId}
                      invalid={!!fieldState.error}
                      inputRef={(element) => {
                        field.ref(element);
                        sizeInputRef.current = element;
                      }}
                    />
                  </FormControl>
                  <FormDescription>
                    Define el costo del servicio y permite al viajero valorar si el paquete cabe en su equipaje.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </FormSection>
        )}

        {step === 1 && (
          <FormSection title="Entrega" icon={MapPin}>
            <FormField
              control={form.control}
              name="destinationCountryId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>País de entrega</FormLabel>
                  <Select
                    onValueChange={(value) => {
                      field.onChange(value);
                      form.setValue("destinationCityId", "");
                      setManualOriginCountryId("");
                    }}
                    value={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue
                          placeholder={corridors.isLoading ? "Cargando países…" : "Selecciona el país"}
                        />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {destinationCountries.map((country) => (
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

            <FormField
              control={form.control}
              name="destinationCityId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Ciudad de entrega</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value}
                    disabled={!destinationCountryId}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue
                          placeholder={
                            destinationCountryId ? "Selecciona la ciudad" : "Selecciona primero el país"
                          }
                        />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {cities.data?.map((city) => (
                        <SelectItem key={city.id} value={city.id}>
                          {city.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {destinationCountryId && destinationCityId && (
                    <FormDescription>País y ciudad se guardan para próximos pedidos.</FormDescription>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />

            {destinationCountryId && !detectedOrigin && (
              <FormItem>
                <FormLabel>País de compra</FormLabel>
                <Select
                  onValueChange={setManualOriginCountryId}
                  value={manualOriginCountryId}
                  disabled={isDetectedOriginStrict}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona el país" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {originOptionsForDestination.map((country) => (
                      <SelectItem key={country.id} value={country.id}>
                        {country.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormDescription>Requerido si el enlace no indica el país de compra.</FormDescription>
              </FormItem>
            )}

            {detectedOrigin && destinationCountry && (
              <div className="flex items-start gap-3 rounded-[16px] border border-hairline bg-surface-soft p-4 sm:col-span-2">
                <IconTile icon={Route} size="sm" />
                <div className="min-w-0 space-y-0.5">
                  <p className="caption-strong text-body-text">Ruta</p>
                  <p className="flex flex-wrap items-center gap-x-2 title-sm text-ink">
                    {detectedOrigin.name}
                    <ArrowRight aria-label="hacia" className="size-4 text-body-text" />
                    {destinationCountry.name}
                  </p>
                  <p className="caption text-body-text">País de compra obtenido del enlace.</p>
                </div>
              </div>
            )}

            <FormField
              control={form.control}
              name="neededBy"
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <FormLabel>
                    Fecha límite de entrega
                    <span className="font-normal text-body-text">(opcional)</span>
                  </FormLabel>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <FormControl>
                      <Input
                        type="date"
                        min={dateFromToday(0)}
                        max={maxDeliveryDate}
                        {...field}
                      />
                    </FormControl>
                  </div>
                  <div role="group" aria-label="Plazos" className="flex flex-wrap gap-2">
                    {DEADLINE_SHORTCUTS.map((shortcut) => {
                      const value = shortcut.days === null ? "" : dateFromToday(shortcut.days);
                      const pressed = (field.value ?? "") === value;
                      return (
                        <Button
                          key={shortcut.label}
                          type="button"
                          variant="secondary"
                          aria-pressed={pressed}
                          className={
                            pressed ? "bg-primary-soft text-primary hover:bg-primary-soft" : undefined
                          }
                          onClick={() => {
                            form.setValue("neededBy", value, { shouldValidate: true });
                          }}
                        >
                          {shortcut.label}
                        </Button>
                      );
                    })}
                  </div>
                  <FormDescription>Hasta {MAX_DELIVERY_DAYS} días desde hoy.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </FormSection>
        )}

        {step === 2 && (
          <FormSection
            title="Resumen"
            icon={ClipboardCheck}
            description="Verifica los datos antes de crear el pedido."
          >
            <DetailList className="-my-3 sm:col-span-2">
              <DetailItem label="Producto">{productName || "Sin nombre"}</DetailItem>
              <DetailItem label="Enlace">
                <a
                  href={normalizedProductUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium break-all text-primary hover:underline"
                >
                  {productHost ?? normalizedProductUrl}
                </a>
              </DetailItem>
              <DetailItem label="Tamaño">
                {sizeCategory ? (
                  <span className="inline-flex items-center gap-2">
                    <SizeIcon size={sizeCategory} className="size-4 text-body-text" />
                    {sizeLabel(sizeCategory)}
                  </span>
                ) : (
                  "Sin seleccionar"
                )}
              </DetailItem>
              {selectedOrigin && destinationCountry && (
                <DetailItem label="Ruta">
                  <span className="inline-flex flex-wrap items-center gap-x-2">
                    {selectedOrigin.name}
                    <ArrowRight aria-label="hacia" className="size-3.5 text-body-text" />
                    {destinationCountry.name}
                  </span>
                </DetailItem>
              )}
              {destinationCity && (
                <DetailItem label="Ciudad de entrega">{destinationCity.name}</DetailItem>
              )}
              <DetailItem label="Fecha límite">
                {neededBy ? formatDay(neededBy, LONG_DATE_PATTERN) : "Sin fecha límite"}
              </DetailItem>
            </DetailList>

            <div className="space-y-3 rounded-[16px] bg-surface-soft p-4 sm:col-span-2 sm:p-5">
              <div className="flex items-baseline justify-between gap-4">
                <span className="body-sm text-body-text">Precio del producto</span>
                <span className="number-display text-base text-ink">
                  {typeof price === "number" ? formatMoney(price) : "—"}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <span className="body-sm text-body-text">Servicio de entrega</span>
                <span className="number-display text-base text-ink">
                  {typeof serviceAmount === "number" ? formatMoney(serviceAmount) : "—"}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-4 border-t border-hairline pt-3">
                <span className="title-sm text-ink">Total estimado</span>
                <span className="number-display text-2xl text-ink">
                  {typeof estimatedTotal === "number" ? (
                    <>
                      {formatMoney(estimatedTotal)}{" "}
                      <span className="text-sm text-body-text">USD</span>
                    </>
                  ) : (
                    "—"
                  )}
                </span>
              </div>
            </div>

            <p className="caption text-body-text sm:col-span-2">
              El precio final del producto puede variar en la tienda.
            </p>
          </FormSection>
        )}

        {/* Solo con un país de compra elegido: sin él, el campo ya indica que es requerido. */}
        {!corridorAvailable && step >= 1 && destinationCountryId && selectedOrigin && (
          <Alert variant="error">
            <AlertCircle aria-hidden />
            <AlertDescription>Ruta no habilitada para este país de compra y destino.</AlertDescription>
          </Alert>
        )}

        <FormActions>
          {step === 0 ? (
            <Button asChild variant="ghost" size="lg">
              <Link href="/comprar">Cancelar</Link>
            </Button>
          ) : (
            <Button type="button" variant="secondary" size="lg" onClick={goToPreviousStep}>
              Atrás
            </Button>
          )}

          {step < 2 && (
            <Button type="button" size="lg" onClick={goToNextStep}>
              Continuar
            </Button>
          )}

          {step === 2 && (
            <Button
              type="submit"
              size="lg"
              disabled={form.formState.isSubmitting || !corridorAvailable}
            >
              {form.formState.isSubmitting ? "Creando pedido…" : "Crear pedido"}
            </Button>
          )}
        </FormActions>
      </form>
    </Form>
  );
}
