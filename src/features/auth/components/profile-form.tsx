"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { UserRound } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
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
import { apiPatch } from "@/lib/api/client";
import { ApiError } from "@/lib/api/types";
import { useAuth } from "../auth-provider";

const profileFormSchema = z.object({
  firstName: z.string().min(2, "Mínimo 2 caracteres").max(60, "Máximo 60 caracteres"),
  phone: z
    .string()
    .regex(/^\+?[0-9\s-]{8,20}$/, "Teléfono no válido. Formato: +503 7777 8888"),
});
type ProfileFormValues = z.infer<typeof profileFormSchema>;

/**
 * Perfil mínimo del modelo hub: Bringo necesita nombre y teléfono para
 * coordinar contigo. Requerido antes de crear pedidos o publicar viajes.
 * Se usa en `/cuenta` y en el primer paso de `/onboarding`.
 */
export function ProfileForm({ submitLabel = "Guardar cambios" }: { submitLabel?: string }) {
  const { user, refreshUser } = useAuth();

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    values: {
      firstName: user?.firstName ?? "",
      phone: user?.phone ?? "",
    },
  });

  async function onSubmit(values: ProfileFormValues) {
    try {
      await apiPatch("/users/me", values);
      await refreshUser();
      toast.success("Perfil actualizado");
    } catch (error) {
      if (error instanceof ApiError && error.code === "VALIDATION_ERROR") {
        for (const d of error.validationDetails) {
          form.setError(d.field as keyof ProfileFormValues, {
            message: d.errors.join(". "),
          });
        }
        return;
      }
      toast.error("No se pudo guardar el perfil. Inténtalo de nuevo.");
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FormSection title="Datos del perfil" icon={UserRound}>
          <FormField
            control={form.control}
            name="firstName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nombre</FormLabel>
                <FormControl>
                  <Input autoComplete="given-name" placeholder="Carlos" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Teléfono o WhatsApp</FormLabel>
                <FormControl>
                  <Input
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="+503 7777 8888"
                    className="font-mono"
                    {...field}
                  />
                </FormControl>
                <FormDescription>
                  Solo para coordinación con Bringo. No se comparte con otros usuarios.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormActions className="sm:col-span-2">
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? "Guardando…" : submitLabel}
            </Button>
          </FormActions>
        </FormSection>
      </form>
    </Form>
  );
}
