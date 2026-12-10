import Link from "next/link";
import { AuthAside } from "@/components/layout/auth-aside";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-3 lg:p-3">
      <div className="flex min-h-screen flex-col lg:min-h-0">
        <header className="flex h-16 items-center px-6 lg:px-8">
          <Link href="/" className="title-md font-bold text-primary">
            bringo
          </Link>
        </header>
        <main className="flex flex-1 items-start justify-center px-5 pt-4 pb-16 sm:items-center sm:px-6">
          <div className="w-full max-w-[440px]">{children}</div>
        </main>
      </div>
      <AuthAside />
    </div>
  );
}
