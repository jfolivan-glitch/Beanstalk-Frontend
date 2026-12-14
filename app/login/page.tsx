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

export default function LoginPage() {
  const router = useRouter();
  const { isChecking } = useAuthGuard({ requireAuth: false });

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (isChecking) return null;

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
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
        err instanceof Error ? err.message : "Login failed."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main
      className="relative isolate min-h-screen w-full bg-cover bg-center bg-no-repeat"
      style={{
        backgroundImage: "url('/warmbg.png')",
        backgroundAttachment: "fixed",
      }}
    >
      {/* Background */}
      <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
        <div
          className="absolute -inset-2 bg-cover bg-center"
          style={{
            backgroundImage: "url('/warmbg.png')",
            filter: "blur(4px)",
          }}
        />
        <div className="absolute inset-0 bg-black/20" />
      </div>

      {/* Login Form */}
      <section className="flex min-h-screen items-center justify-center px-5 pb-10 pt-28">
        <Card className="w-full max-w-md rounded-3xl border border-[#C58A52]/60 bg-[#F8EBDD]/95 text-[#3B2A1E] shadow-[0_0_35px_rgba(121,78,43,0.22)] backdrop-blur-xl">

          <CardHeader className="space-y-3 p-8 pb-5 sm:p-10">
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#8A5A35]">
              Welcome Back
            </p>

            <CardTitle className="text-4xl font-bold text-[#3B2A1E]">
              Login
            </CardTitle>

            <CardDescription className="text-[#6B5140]/90">
              Please enter your account details to continue.
            </CardDescription>
          </CardHeader>

          <form onSubmit={handleLogin}>
            <CardContent className="space-y-6 px-8 sm:px-10">

              {error && (
                <div className="rounded-xl border border-red-300/40 bg-red-500/15 p-3 text-sm text-red-100">
                  {error}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="username" className="text-[#3B2A1E]">
                  Username
                </Label>

                <Input
                  id="username"
                  type="text"
                  placeholder="Enter your username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  autoComplete="username"
                  className="h-12 rounded-xl border-[#C9A77F]/70 bg-[#FFF9F0]/90 text-[#3B2A1E] placeholder:text-[#8A7562] focus-visible:ring-[#A66B3F]"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-[#3B2A1E]">
                  Password
                </Label>

                <Input
                  id="password"
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  className="h-12 rounded-xl border-[#C9A77F]/70 bg-[#FFF9F0]/90 text-[#3B2A1E] placeholder:text-[#8A7562] focus-visible:ring-[#A66B3F]"
                />
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="h-12 w-full rounded-xl bg-[#A96F43] text-base font-semibold text-white shadow-lg transition hover:bg-[#89532F]"
              >
                {loading ? "Logging In..." : "Login"}
              </Button>

            </CardContent>

            <CardFooter className="flex flex-col gap-5 px-8 pb-9 pt-6 sm:px-10">
              <p className="text-center text-sm text-[#5B4636]/90">
                Don't have an account?{" "}
                <Link
                  href={CONFIG.ROUTES.REGISTER}
                  className="font-bold text-[#8A5A35] underline underline-offset-4 hover:text-[#3B2A1E]"
                >
                  Register
                </Link>
              </p>

              <p className="text-center text-xs text-[#806B58]/80">
                © {new Date().getFullYear()} Julianne Francine Olivan
              </p>
            </CardFooter>
          </form>
        </Card>
      </section>
    </main>
  );
}