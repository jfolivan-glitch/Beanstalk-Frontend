"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { useAuthGuard } from "@/hooks/useAuthGuard";
import { clearTokens } from "@/lib/auth";
import { CONFIG } from "@/lib/config";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function DashboardPage() {
  const router = useRouter();
  const { isChecking } = useAuthGuard({ requireAuth: true });

  const handleLogout = () => {
    clearTokens();
    router.replace(CONFIG.ROUTES.LOGIN);
  };

  if (isChecking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-black">
        <div className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-white/20 border-t-[#E879C5]" />
          <p className="text-white/80">Verifying your session...</p>
        </div>
      </main>
    );
  }

  return (
    <main
      className="relative isolate min-h-screen w-full bg-cover bg-center bg-no-repeat"
      style={{
        backgroundImage: "url('/yeah.png')",
        backgroundAttachment: "fixed",
      }}
    >
      {/* Blurred Background */}
      <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
        <div
          className="absolute -inset-2 bg-cover bg-center"
          style={{
            backgroundImage: "url('/yeah.png')",
            filter: "blur(4px)",
          }}
        />

        {/* Dark Overlay */}
        <div className="absolute inset-0 bg-black/20" />
      </div>

      {/* Dashboard Header */}
      <header className="fixed left-0 top-0 z-50 w-full border-b border-white/10 bg-black/20 backdrop-blur-md">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6">
          <h1 className="text-2xl font-bold tracking-wide text-white">
            Dashboard
          </h1>

          <Button
            onClick={handleLogout}
            className="rounded-xl bg-[#E879C5] px-7 font-semibold text-white shadow-lg transition hover:bg-[#D44FA9] hover:shadow-[0_0_20px_rgba(232,121,197,0.4)]"
          >
            Logout
          </Button>
        </div>
      </header>

      {/* Main Dashboard */}
      <section className="flex min-h-screen items-center justify-center px-6 pb-10 pt-28">
        <div className="mx-auto w-full max-w-7xl">

          {/* Profile Box */}
          <Card className="overflow-hidden rounded-3xl border border-[#E879C5]/50 bg-white/40 text-white shadow-[0_0_30px_rgba(232,121,197,0.20)] backdrop-blur-xl">
            <CardContent className="p-8 md:p-12 lg:p-16">
              <div className="flex flex-col items-center gap-10 md:flex-row md:gap-12">

                {/* Profile Picture */}
                <div className="relative shrink-0">
                  <div className="absolute inset-0 rounded-full bg-[#E879C5] opacity-40 blur-2xl" />

                  <img
                    src="/julsi.png"
                    alt="Julianne Francine Olivan"
                    className="relative h-52 w-52 rounded-full border-8 border-[#E879C5]/50 object-cover shadow-[0_0_25px_rgba(232,121,197,0.45)] lg:h-60 lg:w-60"
                  />
                </div>

                {/* Profile Details */}
                <div className="text-center md:text-left">
                  <p className="mb-3 text-sm font-bold uppercase tracking-[0.3em] text-[#FFD0EC]">
                    Dashboard
                  </p>

                  <h2 className="text-3xl font-bold leading-tight text-white md:text-4xl lg:text-5xl">
                    Julianne Francine Olivan
                  </h2>

                  <p className="mt-4 text-lg font-semibold text-[#FFD0EC] md:text-xl">
                    Information Technology Student
                  </p>

                  <p className="mt-6 max-w-3xl text-base leading-relaxed text-white/90 md:text-lg">
                    A dedicated and ambitious student who loves learning,
                    exploring technology, expressing creativity, and
                    discovering new opportunities for personal growth.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

        </div>
      </section>
    </main>
  );
}