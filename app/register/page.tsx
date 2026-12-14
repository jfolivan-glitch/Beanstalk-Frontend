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
  user: {
    id: number;
    username: string;
    role: string;
  };
}

export default function RegisterPage() {
  const router = useRouter();

  const { isChecking } = useAuthGuard({
    requireAuth: false,
  });

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (isChecking) return null;

  const handleRegister = async (
    e: FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    setError("");

    const cleanUsername = username.trim();

    if (!cleanUsername || !password) {
      setError("Please complete all fields.");
      return;
    }

    if (password.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      // STEP 1: REGISTER CUSTOMER
      await apiClient("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          username: cleanUsername,
          password: password,
        }),
      });

      // STEP 2: AUTOMATIC LOGIN
      const data = await apiClient<LoginResponse>(
        "/auth/login",
        {
          method: "POST",
          body: JSON.stringify({
            username: cleanUsername,
            password: password,
          }),
        }
      );

      // STEP 3: VALIDATE TOKEN
      if (!data.access_token) {
        throw new Error(
          "Registration succeeded, but the server did not return an access token. Please log in."
        );
      }

      // STEP 4: SAVE TOKEN
      setTokens(data.access_token);

      // STEP 5: REDIRECT
      router.replace(CONFIG.ROUTES.DASHBOARD);

    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Registration failed. Please try again."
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
      {/* BACKGROUND */}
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

      {/* REGISTER FORM */}
      <section className="flex min-h-screen items-center justify-center px-5 pb-10 pt-28">

        <Card className="w-full max-w-md rounded-3xl border border-[#C58A52]/60 bg-[#F8EBDD]/95 text-[#3B2A1E] shadow-[0_0_35px_rgba(121,78,43,0.22)] backdrop-blur-xl">

          <CardHeader className="space-y-3 p-8 pb-5 sm:p-10">

            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#8A5A35]">
              Get Started
            </p>

            <CardTitle className="text-4xl font-bold text-[#3B2A1E]">
              Create Account
            </CardTitle>

            <CardDescription className="text-[#6B5140]/90">
              Create your BEANSTALK account by entering your details below.
            </CardDescription>

          </CardHeader>

          <form onSubmit={handleRegister}>

            <CardContent className="space-y-6 px-8 sm:px-10">

              {error && (
                <div className="rounded-xl border border-red-300/40 bg-red-500/15 p-3 text-sm text-red-100">
                  {error}
                </div>
              )}

              {/* USERNAME */}
              <div className="space-y-2">

                <Label htmlFor="username" className="text-[#3B2A1E]">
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
                  className="h-12 rounded-xl border-[#C9A77F]/70 bg-[#FFF9F0]/90 text-[#3B2A1E] placeholder:text-[#8A7562] focus-visible:ring-[#A66B3F]"
                />

              </div>

              {/* PASSWORD */}
              <div className="space-y-2">

                <Label htmlFor="password" className="text-[#3B2A1E]">
                  Password
                </Label>

                <Input
                  id="password"
                  type="password"
                  placeholder="Create a password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  className="h-12 rounded-xl border-[#C9A77F]/70 bg-[#FFF9F0]/90 text-[#3B2A1E] placeholder:text-[#8A7562] focus-visible:ring-[#A66B3F]"
                />

              </div>

              {/* CONFIRM PASSWORD */}
              <div className="space-y-2">

                <Label htmlFor="confirmPassword" className="text-[#3B2A1E]">
                  Confirm Password
                </Label>

                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder="Confirm your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  autoComplete="new-password"
                  className="h-12 rounded-xl border-[#C9A77F]/70 bg-[#FFF9F0]/90 text-[#3B2A1E] placeholder:text-[#8A7562] focus-visible:ring-[#A66B3F]"
                />

              </div>

              {/* SUBMIT */}
              <Button
                type="submit"
                disabled={loading}
                className="h-12 w-full rounded-xl bg-[#A96F43] text-base font-semibold text-white shadow-lg transition hover:bg-[#89532F]"
              >
                {loading ? "Creating Account..." : "Register"}
              </Button>

            </CardContent>

            <CardFooter className="flex flex-col gap-5 px-8 pb-9 pt-6 sm:px-10">

              <p className="text-center text-sm text-[#5B4636]/90">
                Already have an account?{" "}

                <Link
                  href={CONFIG.ROUTES.LOGIN}
                  className="font-bold text-[#8A5A35] underline underline-offset-4 hover:text-[#3B2A1E]"
                >
                  Login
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