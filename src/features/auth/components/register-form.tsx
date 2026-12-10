"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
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
import { CountrySelect } from "@/features/geography/components/country-select";
import { DOCUMENT_TYPE_OPTIONS, IdentityDocumentType } from "@/features/kyc/document-types";
import { ApiError } from "@/lib/api/types";
import { useAuth } from "../auth-provider";
import { RegisterFormValues, registerFormSchema, toRegisterInput } from "../schemas";

/** Campo del DTO (`details[].field`) → campo del formulario. */
const VALIDATION_FIELD_MAP: Record<string, keyof RegisterFormValues> = {
  email: "email",
  password: "password",
  identityDocument: "documentNumber",
  "identityDocument.countryIso2": "documentCountryIso2",
  "identityDocument.type": "documentType",
  "identityDocument.number": "documentNumber",
};

/** Códigos de dominio del documento de identidad (IdentityDocumentService / RegisterUserUseCase). */
const DOCUMENT_ERROR_MESSAGES: Record<string, string> = {
  DOCUMENT_ALREADY_REGISTERED: "Este documento ya está registrado en otra cuenta.",
  BLOCKED_DOCUMENT: "Este documento no puede utilizarse para crear una cuenta.",
  DOCUMENT_INVALID: "Documento no válido. Verifica el país, el tipo y el número.",
};

export function RegisterForm() {
  const { register } = useAuth();
  const router = useRouter();

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: {
      email: "",
      password: "",
      confirmPassword: "",
      documentCountryIso2: "",
      documentType: undefined,
      documentNumber: "",
    },
  });

  async function onSubmit(values: RegisterFormValues) {
    try {
      await register(toRegisterInput(values));
      router.replace("/onboarding");
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.code === "EMAIL_ALREADY_REGISTERED") {
          form.setError("email", { message: "Este correo ya está registrado." });
          return;
        }
        const documentMessage = DOCUMENT_ERROR_MESSAGES[error.code];
        if (documentMessage) {
          form.setError("documentNumber", { message: documentMessage });
          return;
        }
        if (error.code === "VALIDATION_ERROR") {
          // detalle por campo directo del backend (incluido el documento anidado)
          let mapped = false;
          for (const detail of error.validationDetails) {
            const field = VALIDATION_FIELD_MAP[detail.field];
            if (field) {
              form.setError(field, {
                message:
                  detail.errors.length > 0
                    ? detail.errors.join(". ")
                    : "Revisa los datos del documento de identidad.",
              });
              mapped = true;
            }
          }
          if (!mapped) {
            toast.error("Datos de registro no válidos.");
          }
          return;
        }
        if (error.code === "RATE_LIMITED") {
          toast.error("Demasiados intentos. Espera unos minutos.");
          return;
        }
      }
      toast.error("No se pudo crear la cuenta. Intenta de nuevo.");
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Correo electrónico</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  autoComplete="email"
                  placeholder="tu@correo.com"
                  className="h-12 rounded-[12px]"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Contraseña</FormLabel>
              <FormControl>
                <Input
                  type="password"
                  autoComplete="new-password"
                  placeholder="Mínimo 8 caracteres"
                  className="h-12 rounded-[12px]"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="confirmPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Confirmar contraseña</FormLabel>
              <FormControl>
                <Input
                  type="password"
                  autoComplete="new-password"
                  className="h-12 rounded-[12px]"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <fieldset className="space-y-5">
          <legend className="title-sm text-ink">Documento de identidad</legend>
          <div className="space-y-5">
            <FormField
              control={form.control}
              name="documentCountryIso2"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>País de emisión</FormLabel>
                  <FormControl>
                    <CountrySelect value={field.value} onChange={field.onChange} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="documentType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tipo de documento</FormLabel>
                  <Select
                    value={field.value ?? ""}
                    onValueChange={(v) => field.onChange(v as IdentityDocumentType)}
                  >
                    <FormControl>
                      <SelectTrigger className="h-12 w-full rounded-[12px]">
                        <SelectValue placeholder="Seleccionar tipo" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {DOCUMENT_TYPE_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={form.control}
            name="documentNumber"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Número de documento</FormLabel>
                <FormControl>
                  <Input
                    autoComplete="off"
                    placeholder="Número como aparece en el documento"
                    className="h-12 rounded-[12px]"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <p className="caption text-muted-foreground">
            El número no se almacena en texto plano ni es visible para otros usuarios.
          </p>
        </fieldset>

        <Button
          type="submit"
          disabled={form.formState.isSubmitting}
          className="h-12 w-full rounded-full text-base font-semibold"
        >
          {form.formState.isSubmitting ? "Creando cuenta…" : "Crear cuenta"}
        </Button>
        <p className="body-sm text-body-text text-center">
          ¿Ya tienes cuenta?{" "}
          <Link href="/login" className="font-semibold text-primary">
            Inicia sesión
          </Link>
        </p>
      </form>
    </Form>
  );
}
