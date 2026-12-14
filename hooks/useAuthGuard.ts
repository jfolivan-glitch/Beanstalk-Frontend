"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { apiClient } from "@/lib/api";
import { getAccessToken } from "@/lib/auth";
import { CONFIG } from "@/lib/config";

interface AuthGuardOptions {
  requireAuth?: boolean;
  requireAdmin?: boolean;
}

interface UserProfile {
  id: number;
  username: string;
  role: "admin" | "customer";
}

export function useAuthGuard({
  requireAuth = true,
  requireAdmin = true,
}: AuthGuardOptions = {}) {
  const router = useRouter();

  const [isChecking, setIsChecking] = useState(true);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    let active = true;

    async function verifyAuthentication() {
      if (!requireAuth) {
        if (active) setIsChecking(false);
        return;
      }

      const token = getAccessToken();

      if (!token) {
        router.replace(CONFIG.ROUTES.LOGIN);
        return;
      }

      try {
        const profile = await apiClient<UserProfile>(
          "/auth/profile",
          {
            requiresAuth: true,
          }
        );

        if (requireAdmin && profile.role !== "admin") {
          if (active) {
            setAuthError(
              "Access denied. Your account does not have administrator privileges."
            );
            setIsChecking(false);
          }

          return;
        }

        if (active) {
          setAuthError("");
          setIsChecking(false);
        }
      } catch (error) {
        if (active) {
          setAuthError(
            error instanceof Error
              ? error.message
              : "Unable to verify your account."
          );

          setIsChecking(false);
        }
      }
    }

    void verifyAuthentication();

    return () => {
      active = false;
    };
  }, [requireAuth, requireAdmin, router]);

  return {
    isChecking,
    authError,
  };
}