import type { Metadata } from "next";
import { RegisterForm } from "@/features/auth/components/register-form";

export const metadata: Metadata = { title: "Crear cuenta" };

export default function RegisterPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="display-sm text-ink">Crear cuenta</h1>
        <p className="body-md text-body-text">Una cuenta para comprar y para viajar.</p>
      </div>
      <RegisterForm />
    </div>
  );
}
