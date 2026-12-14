"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { useAuthGuard } from "@/hooks/useAuthGuard";
import { apiClient } from "@/lib/api";
import { setTokens } from "@/lib/auth";
import { CONFIG } from "@/lib/config";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface LoginResponse {
  message: string;
  access_token: string;
  user?: {
    id?: number;
    username?: string;
  };
}

export default function RegisterPage() {
  const router = useRouter();
  const { isChecking } = useAuthGuard({ requireAuth: false });

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (isChecking) return null;

  const handleRegister = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await apiClient("/auth/register", {
        method: "POST",
        body: JSON.stringify({ username, password }),
      });

      const data = await apiClient<LoginResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ username, password }),
      });

      if (!data.access_token) {
        throw new Error("No access token returned by the server.");
      }

      setTokens(data.access_token);
      router.replace(CONFIG.ROUTES.DASHBOARD);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Registration failed."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main
      className="relative isolate min-h-screen w-full bg-cover bg-center bg-no-repeat"
      style={{
        backgroundImage: "url('/yeah.png')",
        backgroundAttachment: "fixed",
      }}
    >
      {/* Background */}
      <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
        <div
          className="absolute -inset-2 bg-cover bg-center"
          style={{
            backgroundImage: "url('/yeah.png')",
            filter: "blur(4px)",
          }}
        />
        <div className="absolute inset-0 bg-black/20" />
      </div>

      {/* Register Form */}
      <section className="flex min-h-screen items-center justify-center px-5 pb-10 pt-28">
        <Card className="w-full max-w-md rounded-3xl border border-[#E879C5]/50 bg-white/40 text-white shadow-[0_0_35px_rgba(232,121,197,0.20)] backdrop-blur-xl">

          <CardHeader className="space-y-3 p-8 pb-5 sm:p-10">
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#FFD0EC]">
              Get Started
            </p>

            <CardTitle className="text-4xl font-bold text-white">
              Create Account
            </CardTitle>

            <CardDescription className="text-white/80">
              Create your account by entering your details below.
            </CardDescription>
          </CardHeader>

          <form onSubmit={handleRegister}>
            <CardContent className="space-y-6 px-8 sm:px-10">

              {error && (
                <div className="rounded-xl border border-red-300/40 bg-red-500/15 p-3 text-sm text-red-100">
                  {error}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="username" className="text-white">
                  Username
                </Label>

                <Input
                  id="username"
                  type="text"
                  placeholder="Create a username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  autoComplete="username"
                  className="h-12 rounded-xl border-white/40 bg-white/30 text-white placeholder:text-white/60 focus-visible:ring-[#E879C5]"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-white">
                  Password
                </Label>

                <Input
                  id="password"
                  type="password"
                  placeholder="Create a password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="new-password"
                  className="h-12 rounded-xl border-white/40 bg-white/30 text-white placeholder:text-white/60 focus-visible:ring-[#E879C5]"
                />
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="h-12 w-full rounded-xl bg-[#E879C5] text-base font-semibold text-white shadow-lg transition hover:bg-[#D44FA9]"
              >
                {loading ? "Creating Account..." : "Register"}
              </Button>

            </CardContent>

            <CardFooter className="flex flex-col gap-5 px-8 pb-9 pt-6 sm:px-10">
              <p className="text-center text-sm text-white/90">
                Already have an account?{" "}
                <Link
                  href={CONFIG.ROUTES.LOGIN}
                  className="font-bold text-[#FFD0EC] underline underline-offset-4 hover:text-white"
                >
                  Login
                </Link>
              </p>

              <p className="text-center text-xs text-white/60">
                © {new Date().getFullYear()} Julianne Francine Olivan
              </p>
            </CardFooter>
          </form>
        </Card>
      </section>
    </main>
  );
}