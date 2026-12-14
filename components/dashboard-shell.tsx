
"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";

import { clearTokens } from "@/lib/auth";

const navigation = [
  { name: "Home", href: "/dashboard", icon: "⌂", view: "home" },
  { name: "Products", href: "/dashboard?view=products", icon: "▣", view: "products" },
  { name: "Preview", href: "/dashboard/preview", icon: "◉" },
  { name: "Categories", href: "/dashboard/categories", icon: "▤" },
  { name: "Inventory", href: "/dashboard/inventory", icon: "▥" },
  { name: "Orders", href: "/dashboard/orders", icon: "▧" },
  { name: "Payments", href: "/dashboard/payments", icon: "₱" },
  { name: "Users", href: "/dashboard/users", icon: "♙" },
  { name: "Reports", href: "/dashboard/reports", icon: "▨" },
];

function NavigationFallback() {
  return (
    <div className="space-y-2">
      {navigation.map((item) => (
        <div
          key={item.name}
          className="h-11 animate-pulse rounded-xl bg-[#211713]"
        />
      ))}
    </div>
  );
}

function NavigationItems() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentView = searchParams.get("view") || "home";

  return (
    <nav className="space-y-2">
      {navigation.map((item) => {
        const isActive =
          item.view !== undefined
            ? pathname === "/dashboard" && currentView === item.view
            : pathname === item.href ||
              (item.href !== "/dashboard" &&
                pathname.startsWith(item.href));

        return (
          <Link
            key={item.name}
            href={item.href}
            className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all ${
              isActive
                ? "border border-[#765036] bg-[#493023] text-[#F2D5B5] shadow-sm"
                : "text-[#B9A18E] hover:bg-[#302019] hover:text-[#F2D5B5]"
            }`}
          >
            <span className="flex h-6 w-6 items-center justify-center text-lg">
              {item.icon}
            </span>
            <span>{item.name}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function DashboardHeading() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentView = searchParams.get("view") || "home";

  const activeItem = navigation.find((item) => {
    if (item.view) {
      return pathname === "/dashboard" && currentView === item.view;
    }

    return (
      pathname === item.href ||
      (item.href !== "/dashboard" && pathname.startsWith(item.href))
    );
  });

  return activeItem?.name || "Dashboard";
}

export function DashboardShell({
  children,
}: {
  children: ReactNode;
}) {
  const router = useRouter();

  function handleLogout() {
    clearTokens();
    router.replace("/login");
  }

  return (
    <div className="min-h-screen bg-[#17110E] text-[#F4E9DD]">
      <div className="flex min-h-screen">

        {/* SIDEBAR */}
        <aside className="fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-[#38251B] bg-[#1D1511]">

          {/* BRAND */}
          <div className="border-b border-[#38251B] px-6 py-6">
            <Link href="/dashboard" className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#493023] text-2xl">
                ☕
              </div>

              <div>
                <h1 className="text-lg font-bold tracking-wide text-[#F2D5B5]">
                  Beanstalk
                </h1>
                <p className="text-xs tracking-widest text-[#A98A70]">
                  COFFEE MANAGEMENT
                </p>
              </div>
            </Link>
          </div>

          {/* NAVIGATION */}
          <div className="flex-1 overflow-y-auto px-4 py-6">
            <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-[#806650]">
              Main Menu
            </p>

            <Suspense fallback={<NavigationFallback />}>
              <NavigationItems />
            </Suspense>
          </div>

          {/* LOGOUT */}
          <div className="border-t border-[#38251B] p-4">
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-[#C49A83] transition-all hover:bg-[#3A211B] hover:text-[#F0B5A5]"
            >
              <span className="text-lg">⇥</span>
              <span>Logout</span>
            </button>
          </div>
        </aside>

        {/* MAIN CONTENT */}
        <div className="ml-64 flex min-h-screen min-w-0 flex-1 flex-col">

          {/* HEADER */}
          <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-[#38251B] bg-[#1D1511]/95 px-8 backdrop-blur">
            <div>
              <Suspense
                fallback={
                  <h2 className="text-lg font-semibold text-[#F2D5B5]">
                    Dashboard
                  </h2>
                }
              >
                <h2 className="text-lg font-semibold text-[#F2D5B5]">
                  <DashboardHeading />
                </h2>
              </Suspense>

              <p className="text-xs text-[#947B68]">
                Welcome to Beanstalk Coffee Management
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 rounded-full border border-[#493023] bg-[#211713] px-4 py-2">
                <span className="h-2 w-2 rounded-full bg-green-500" />
                <span className="text-xs font-medium text-[#D7B99E]">
                  Administrator
                </span>
              </div>
            </div>
          </header>

          {/* PAGE CONTENT */}
          <main className="flex-1 p-8">
            {children}
          </main>

        </div>
      </div>
    </div>
  );
}
