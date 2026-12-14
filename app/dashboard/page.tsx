"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useRouter, useSearchParams } from "next/navigation";
import { DashboardShell } from "@/components/dashboard-shell";
import { apiClient } from "@/lib/api";

type Product = {
  id: number;
  category_id: number | null;
  category_name?: string | null;
  product_name: string;
  description: string | null;
  price: number;
  stock?: number;
  quantity?: number;
  status?: string;
  image_url?: string | null;
};

type Category = {
  id: number;
  name?: string;
  category_name?: string;
};

type Overview = {
  total_products?: number;
  total_categories?: number;
  total_orders?: number;
  total_revenue?: number;
  low_stock?: number;
  recent_orders?: {
    id: number;
    customer_name?: string;
    total_amount?: number;
    status?: string;
    created_at?: string;
  }[];
};

type PageSection = "home" | "products";
type NotificationType = "success" | "error";

const brownCard =
  "rounded-2xl border border-[#C58A52]/20 bg-gradient-to-br from-[#493023] to-[#241913] p-6 shadow-lg shadow-black/10";

const inputStyle =
  "w-full rounded-xl border border-[#C58A52]/20 bg-[#F7F0E5] px-4 py-3 text-sm text-[#2B1B14] placeholder:text-[#A58A75] outline-none transition-all duration-200 focus:border-[#B87945] focus:ring-2 focus:ring-[#B87945]/20";

function DashboardFallback() {
  return (
    <div className="min-h-[400px] space-y-6">
      <div className="h-44 animate-pulse rounded-3xl bg-gradient-to-r from-[#493023] to-[#241913]" />

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="h-36 animate-pulse rounded-2xl bg-[#493023]/60"
          />
        ))}
      </div>

      <div className="h-48 animate-pulse rounded-2xl bg-[#493023]/60" />
    </div>
  );
}

function extractArray<T>(response: any, key: string): T[] {
  const result =
    response?.[key] ??
    response?.data?.[key] ??
    response?.data ??
    response;

  return Array.isArray(result) ? result : [];
}

function DashboardPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const activePage: PageSection =
    searchParams.get("view") === "products" ? "products" : "home";

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [overview, setOverview] = useState<Overview>({});
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const [notification, setNotification] = useState("");
  const [notificationType, setNotificationType] =
    useState<NotificationType>("success");

  const [saving, setSaving] = useState(false);
  const [imageError, setImageError] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [form, setForm] = useState({
    product_name: "",
    category_id: "",
    description: "",
    price: "",
    stock: "",
    image_url: "",
  });

  // NOTIFICATION
  const showNotification = (
    message: string,
    type: NotificationType = "success"
  ) => {
    setNotificationType(type);
    setNotification(message);
  };

  useEffect(() => {
    if (!notification) return;

    const timer = window.setTimeout(() => {
      setNotification("");
    }, 4000);

    return () => window.clearTimeout(timer);
  }, [notification]);

  // NAVIGATION
  const goToPage = (page: PageSection) => {
    router.push(
      page === "products"
        ? "/dashboard?view=products"
        : "/dashboard"
    );
  };

  // LOAD DASHBOARD DATA
  const loadData = useCallback(async () => {
    setLoading(true);

    try {
      const [productResult, categoryResult, overviewResult] =
        await Promise.allSettled([
          apiClient<any>("/products", {
            method: "GET",
            requiresAuth: true,
          }),

          apiClient<any>("/categories", {
            method: "GET",
            requiresAuth: true,
          }),

          apiClient<any>("/admin/overview", {
            method: "GET",
            requiresAuth: true,
          }),
        ]);

      let hasError = false;
      const errors: string[] = [];

      if (productResult.status === "fulfilled") {
        setProducts(
          extractArray<Product>(productResult.value, "products")
        );
      } else {
        hasError = true;
        errors.push("Unable to load products.");
        console.error("PRODUCTS API FAILED:", productResult.reason);
      }

      if (categoryResult.status === "fulfilled") {
        setCategories(
          extractArray<Category>(categoryResult.value, "categories")
        );
      } else {
        hasError = true;
        errors.push("Unable to load categories.");
        console.error("CATEGORIES API FAILED:", categoryResult.reason);
      }

      if (overviewResult.status === "fulfilled") {
        const overviewData =
          overviewResult.value?.overview ??
          overviewResult.value?.data?.overview ??
          overviewResult.value?.data ??
          overviewResult.value ??
          {};

        setOverview(overviewData);
      } else {
        hasError = true;
        errors.push("Unable to load dashboard overview.");
        console.error("ADMIN OVERVIEW API FAILED:", overviewResult.reason);
      }

      if (hasError) {
        showNotification(errors.join(" "), "error");
      }
    } catch (error) {
      console.error("Dashboard loading error:", error);

      showNotification(
        error instanceof Error
          ? error.message
          : "Unable to load dashboard.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // SEARCH AND CATEGORY FILTER
  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesSearch =
        (product.product_name ?? "")
          .toLowerCase()
          .includes(search.toLowerCase()) ||
        (product.category_name ?? "")
          .toLowerCase()
          .includes(search.toLowerCase());

      const matchesCategory =
        categoryFilter === "all" ||
        String(product.category_id) === categoryFilter;

      return matchesSearch && matchesCategory;
    });
  }, [products, search, categoryFilter]);

  // ADD PRODUCT
  const openAddModal = () => {
    setEditingProduct(null);
    setImageError(false);

    setForm({
      product_name: "",
      category_id: "",
      description: "",
      price: "",
      stock: "",
      image_url: "",
    });

    setShowModal(true);
  };

  // EDIT PRODUCT
  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setImageError(false);

    setForm({
      product_name: product.product_name,
      category_id: String(product.category_id ?? ""),
      description: product.description ?? "",
      price: String(product.price),
      stock: String(product.stock ?? product.quantity ?? 0),
      image_url: product.image_url ?? "",
    });

    setShowModal(true);
  };

  // SAVE PRODUCT
  const handleSaveProduct = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!form.product_name.trim() || !form.price) {
      showNotification("Please complete the required fields.", "error");
      return;
    }

    if (
      !Number.isFinite(Number(form.price)) ||
      !Number.isFinite(Number(form.stock || 0)) ||
      Number(form.price) < 0 ||
      Number(form.stock || 0) < 0 ||
      !Number.isInteger(Number(form.stock || 0))
    ) {
      showNotification("Please enter valid price and stock values.", "error");
      return;
    }

    if (
      form.image_url.trim() &&
      !/^https?:\/\/.+/i.test(form.image_url.trim())
    ) {
      showNotification("Please enter a valid image URL.", "error");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        product_name: form.product_name.trim(),
        category_id: form.category_id
          ? Number(form.category_id)
          : null,
        description: form.description.trim(),
        price: Number(form.price),
        stock: Number(form.stock || 0),
        image_url: form.image_url.trim() || null,
        ...(editingProduct
          ? {
              status: editingProduct.status ?? "active",
            }
          : {}),
      };

      if (editingProduct) {
        await apiClient(`/products/${editingProduct.id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
          requiresAuth: true,
        });

        showNotification("Product updated successfully.");
      } else {
        await apiClient("/products", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
          requiresAuth: true,
        });

        showNotification("Product added successfully.");
      }

      setShowModal(false);
      await loadData();
    } catch (error) {
      console.error("Product save error:", error);

      showNotification(
        error instanceof Error ? error.message : "Unable to save product.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  // OPEN DELETE CONFIRMATION
  const handleDeleteProduct = (product: Product) => {
    setDeleteTarget(product);
  };

  // PERMANENTLY DELETE PRODUCT
  const confirmDeleteProduct = async () => {
    if (!deleteTarget || deleting) return;

    const productId = deleteTarget.id;

    try {
      setDeleting(true);

      const response = await apiClient<any>(`/products/${productId}`, {
        method: "DELETE",
        requiresAuth: true,
      });

      // Remove the product from the frontend immediately.
      setProducts((current) =>
        current.filter((product) => product.id !== productId)
      );

      setDeleteTarget(null);

      showNotification(
        response?.message ?? "Product deleted successfully."
      );

      // Refresh dashboard statistics and product list.
      await loadData();
    } catch (error) {
      console.error("Permanent product deletion error:", error);

      showNotification(
        error instanceof Error
          ? error.message
          : "Unable to permanently delete product.",
        "error"
      );
    } finally {
      setDeleting(false);
    }
  };

  // DASHBOARD STATISTICS
  const activeProducts = products.filter(
    (product) =>
      String(product.status ?? "active").toLowerCase() === "active"
  );

  const totalProducts = overview.total_products ?? products.length;

  const totalCategories =
    overview.total_categories ?? categories.length;

  const lowStock =
    overview.low_stock ??
    activeProducts.filter(
      (product) => (product.stock ?? product.quantity ?? 0) <= 5
    ).length;

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-[#493023] border-t-[#C58A52]" />

          <p className="text-sm text-[#C49A78]">
            Loading dashboard...
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* NOTIFICATION */}
      {notification && (
        <div
          key={`${notificationType}-${notification}`}
          role={notificationType === "error" ? "alert" : "status"}
          aria-live={notificationType === "error" ? "assertive" : "polite"}
          className={`fixed right-6 top-6 z-[100] w-[calc(100%-3rem)] max-w-md overflow-hidden rounded-2xl border shadow-2xl backdrop-blur-xl animate-in slide-in-from-top-3 fade-in duration-300 ${
            notificationType === "success"
              ? "border-[#A96F43]/50 bg-[#211713]/95"
              : "border-red-500/30 bg-[#261714]/95"
          }`}
        >
          <div className="flex items-start gap-4 p-5">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-xl font-bold ${
                notificationType === "success"
                  ? "border border-[#C58A52]/30 bg-[#A96F43]/20 text-[#E7B078]"
                  : "border border-red-400/20 bg-red-500/10 text-red-300"
              }`}
            >
              {notificationType === "success" ? "✓" : "!"}
            </div>

            <div className="min-w-0 flex-1 pt-0.5">
              <h3 className="text-sm font-bold text-[#F8EBDD]">
                {notificationType === "success"
                  ? "Successfully Completed"
                  : "Something Went Wrong"}
              </h3>

              <p className="mt-1.5 break-words text-sm leading-6 text-[#CDB8A5]">
                {notification}
              </p>

              <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#98765D]">
                Beanstalk Coffee Management
              </p>
            </div>

            <button
              type="button"
              aria-label="Close notification"
              onClick={() => setNotification("")}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-lg text-[#98765D] transition hover:bg-[#493023] hover:text-[#F8EBDD]"
            >
              ×
            </button>
          </div>

          <div
            className={`h-1 w-full ${
              notificationType === "success"
                ? "bg-gradient-to-r from-[#493023] via-[#C58A52] to-[#A96F43]"
                : "bg-gradient-to-r from-red-950 via-red-500 to-red-300"
            }`}
          />
        </div>
      )}

      {/* PERMANENT DELETE CONFIRMATION */}
      {deleteTarget && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-3xl border border-red-400/20 bg-gradient-to-br from-[#352219] to-[#1F1510] shadow-2xl">
            <div className="p-7">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-red-400/20 bg-red-500/10 text-3xl text-red-300">
                !
              </div>

              <div className="mt-5 text-center">
                <h3 className="text-xl font-bold text-[#F8EBDD]">
                  Permanently Delete Product?
                </h3>

                <p className="mt-3 text-sm leading-6 text-[#CDB8A5]">
                  Are you sure you want to permanently delete this
                  product? This action cannot be undone.
                </p>

                <p className="mt-2 text-xs leading-5 text-red-300">
                  Products linked to existing orders may not be deleted
                  because the order records must be preserved.
                </p>

                <div className="mt-5 rounded-xl border border-[#C58A52]/20 bg-[#211713]/80 px-4 py-3">
                  <p className="text-xs font-medium uppercase tracking-wider text-[#A98262]">
                    Product to delete
                  </p>

                  <p className="mt-1 break-words text-sm font-semibold text-[#E7B078]">
                    {deleteTarget.product_name}
                  </p>
                </div>
              </div>

              <div className="mt-7 flex gap-3">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  disabled={deleting}
                  className="flex-1 rounded-xl border border-[#C58A52]/30 bg-[#493023]/50 px-4 py-3 text-sm font-semibold text-[#E5CDB8] transition hover:bg-[#493023] disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={confirmDeleteProduct}
                  disabled={deleting}
                  className="flex-1 rounded-xl border border-red-400/20 bg-[#9B4335] px-4 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-[#B94F3E] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {deleting ? "Deleting..." : "Yes, Delete"}
                </button>
              </div>
            </div>

            <div className="h-1 w-full bg-gradient-to-r from-red-950 via-red-500 to-red-300" />
          </div>
        </div>
      )}

      {/* HOME PAGE */}
      {activePage === "home" ? (
        <div className="space-y-8">
          <section className="relative overflow-hidden rounded-3xl border border-[#C58A52]/20 bg-gradient-to-r from-[#493023] via-[#342219] to-[#241913] p-8 shadow-xl">
            <div className="relative z-10 max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#D6A77E]">
                Welcome Back
              </p>

              <h3 className="mt-3 text-3xl font-bold leading-tight text-[#FFF4E8] md:text-4xl">
                Manage your coffee shop with ease.
              </h3>

              <p className="mt-4 max-w-xl text-sm leading-7 text-[#D1B9A3]">
                Keep track of your products, inventory, and daily
                operations all in one place.
              </p>

              <button
                onClick={() => goToPage("products")}
                className="mt-6 rounded-xl bg-[#A96F43] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#BD8759]"
              >
                Manage Products →
              </button>
            </div>

            <div className="pointer-events-none absolute -right-10 -top-16 text-[240px] opacity-[0.07]">
              ☕
            </div>
          </section>

          <section>
            <div className="mb-5">
              <h3 className="text-xl font-bold text-[#F8EBDD]">
                Dashboard Overview
              </h3>

              <p className="mt-1 text-sm text-[#A98262]">
                Your shop's current statistics.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                icon="☕"
                label="Total Products"
                value={totalProducts}
                description="Products in your catalog"
              />

              <StatCard
                icon="▦"
                label="Categories"
                value={totalCategories}
                description="Available product categories"
              />

              <StatCard
                icon="▣"
                label="Total Orders"
                value={overview.total_orders ?? 0}
                description="Orders recorded"
              />

              <StatCard
                icon="₱"
                label="Total Revenue"
                value={`₱${Number(
                  overview.total_revenue ?? 0
                ).toLocaleString()}`}
                description="Recorded revenue"
              />
            </div>
          </section>

          <section className={brownCard}>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-xl font-bold text-[#F8EBDD]">
                  Inventory Summary
                </h3>

                <p className="mt-1 text-sm text-[#C49A78]">
                  A quick look at your current inventory.
                </p>
              </div>

              <button
                onClick={() => goToPage("products")}
                className="rounded-lg border border-[#C58A52]/40 px-4 py-2 text-sm font-semibold text-[#D6A77E] transition hover:bg-[#493023]"
              >
                View Products →
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <InventoryCard label="Total Items" value={totalProducts} />
              <InventoryCard label="Low Stock Items" value={lowStock} highlight />
              <InventoryCard label="Categories" value={totalCategories} />
            </div>
          </section>

          <section className={brownCard}>
            <h3 className="text-xl font-bold text-[#F8EBDD]">
              Recent Orders
            </h3>

            <p className="mt-1 text-sm text-[#C49A78]">
              Latest orders recorded in your system.
            </p>

            <div className="mt-5 overflow-x-auto">
              {overview.recent_orders?.length ? (
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#C58A52]/20 text-xs uppercase tracking-wider text-[#C49A78]">
                      <th className="px-4 py-4">Order ID</th>
                      <th className="px-4 py-4">Customer</th>
                      <th className="px-4 py-4">Amount</th>
                      <th className="px-4 py-4">Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {overview.recent_orders.map((order) => (
                      <tr
                        key={order.id}
                        className="border-b border-[#C58A52]/10 text-[#F8EBDD]"
                      >
                        <td className="px-4 py-4">#{order.id}</td>
                        <td className="px-4 py-4">
                          {order.customer_name ?? "Customer"}
                        </td>
                        <td className="px-4 py-4">
                          ₱{Number(order.total_amount ?? 0).toLocaleString()}
                        </td>
                        <td className="px-4 py-4">
                          {order.status ?? "Pending"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="py-8 text-center text-sm text-[#C49A78]">
                  No recent orders available.
                </p>
              )}
            </div>
          </section>
        </div>
      ) : (
        /* PRODUCTS PAGE */
        <div className="space-y-7">
          <section className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-2xl font-bold text-[#F8EBDD]">
                Product Management
              </h3>

              <p className="mt-2 text-sm text-[#A98262]">
                Manage, organize, and update your coffee shop products.
              </p>
            </div>

            <button
              onClick={openAddModal}
              className="rounded-xl bg-[#A96F43] px-5 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-[#BD8759]"
            >
              + Add New Product
            </button>
          </section>

          <section className="grid gap-5 sm:grid-cols-3">
            <StatCard
              icon="☕"
              label="Total Products"
              value={products.length}
              description="All registered products"
            />

            <StatCard
              icon="▦"
              label="Categories"
              value={categories.length}
              description="Available product categories"
            />

            <StatCard
              icon="!"
              label="Low Stock"
              value={lowStock}
              description="Products with 5 or fewer items"
            />
          </section>

          <section className="overflow-hidden rounded-2xl border border-[#C58A52]/20 bg-[#2B1D17] shadow-xl">
            <div className="border-b border-[#C58A52]/20 p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-[#F8EBDD]">
                    All Products
                  </h3>

                  <p className="mt-1 text-sm text-[#C49A78]">
                    {filteredProducts.length} product(s) found
                  </p>
                </div>

                <div className="flex w-full flex-wrap gap-3 sm:w-auto">
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search products..."
                    className="min-w-[200px] flex-1 rounded-xl border border-[#C58A52]/30 bg-[#211713] px-4 py-3 text-sm text-[#F8EBDD] outline-none placeholder:text-[#98765D] focus:border-[#BD8759] sm:flex-none"
                  />

                  <select
                    value={categoryFilter}
                    onChange={(event) => setCategoryFilter(event.target.value)}
                    className="rounded-xl border border-[#C58A52]/30 bg-[#211713] px-4 py-3 text-sm text-[#F8EBDD] outline-none focus:border-[#BD8759]"
                  >
                    <option value="all">All Categories</option>

                    {categories.map((category) => (
                      <option key={category.id} value={String(category.id)}>
                        {category.category_name ??
                          category.name ??
                          "Unnamed Category"}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] text-left text-sm">
                <thead className="bg-[#493023] text-xs uppercase tracking-wider text-[#D6A77E]">
                  <tr>
                    <th className="px-6 py-4">Product</th>
                    <th className="px-6 py-4">Category</th>
                    <th className="px-6 py-4">Price</th>
                    <th className="px-6 py-4">Stock</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#C58A52]/10">
                  {filteredProducts.length ? (
                    filteredProducts.map((product) => {
                      const stock =
                        product.stock ?? product.quantity ?? 0;

                      const isActive =
                        String(product.status ?? "active").toLowerCase() ===
                        "active";

                      const isLow = stock <= 5;

                      return (
                        <tr
                          key={product.id}
                          className={`transition hover:bg-[#493023]/40 ${
                            !isActive ? "opacity-70" : ""
                          }`}
                        >
                          <td className="px-6 py-5">
                            <div className="flex items-center gap-3">
                              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-[#C58A52]/20 bg-[#493023]">
                                {product.image_url ? (
                                  <img
                                    src={product.image_url}
                                    alt={product.product_name}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <div className="flex h-full items-center justify-center text-xl">
                                    ☕
                                  </div>
                                )}
                              </div>

                              <div className="min-w-0">
                                <p className="font-semibold text-[#F8EBDD]">
                                  {product.product_name}
                                </p>

                                <p className="mt-1 max-w-xs truncate text-xs text-[#C49A78]">
                                  {product.description || "No description"}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-6 py-5 text-[#D1B9A3]">
                            {product.category_name || "Uncategorized"}
                          </td>

                          <td className="px-6 py-5 font-semibold text-[#F8EBDD]">
                            ₱{Number(product.price).toLocaleString()}
                          </td>

                          <td className="px-6 py-5 text-[#F8EBDD]">
                            {stock}
                          </td>

                          <td className="px-6 py-5">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                !isActive
                                  ? "bg-red-900/40 text-red-300"
                                  : isLow
                                    ? "bg-[#A96F43]/20 text-[#E7B078]"
                                    : "bg-green-900/40 text-green-300"
                              }`}
                            >
                              {!isActive
                                ? "Inactive"
                                : isLow
                                  ? "Low Stock"
                                  : "Active"}
                            </span>
                          </td>

                          <td className="px-6 py-5">
                            <div className="flex justify-end gap-2">
                              <button
                                onClick={() => openEditModal(product)}
                                className="rounded-lg border border-[#C58A52]/30 px-3 py-2 text-xs font-semibold text-[#D6A77E] transition hover:bg-[#493023]"
                              >
                                Edit
                              </button>

                              <button
                                onClick={() => handleDeleteProduct(product)}
                                className="rounded-lg border border-red-900/50 px-3 py-2 text-xs font-semibold text-red-300 transition hover:bg-red-950/50"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-6 py-16 text-center text-[#C49A78]"
                      >
                        No products found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="border-t border-[#C58A52]/20 px-6 py-4">
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#C49A78]">
                <p>
                  Showing {filteredProducts.length} of {products.length} products
                </p>

                <button
                  onClick={loadData}
                  className="rounded-lg border border-[#C58A52]/30 px-4 py-2 font-semibold text-[#D6A77E] transition hover:bg-[#493023]"
                >
                  ↻ Refresh Products
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ADD / EDIT PRODUCT MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm">
          <div className="my-auto max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#C58A52]/20 bg-[#211713] shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#C58A52]/20 bg-[#211713] px-6 py-5">
              <div>
                <h3 className="text-xl font-bold text-[#F8EBDD]">
                  {editingProduct ? "Edit Product" : "Add New Product"}
                </h3>

                <p className="mt-1 text-xs text-[#C49A78]">
                  Enter your product information below.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-2xl text-[#C49A78] transition hover:bg-[#493023] hover:text-white"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-5 p-6">
              <div>
                <label className="mb-2 block text-sm font-semibold text-[#D6A77E]">
                  Product Name *
                </label>

                <input
                  required
                  value={form.product_name}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      product_name: event.target.value,
                    })
                  }
                  placeholder="Enter product name"
                  className={inputStyle}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#D6A77E]">
                  Category
                </label>

                <select
                  value={form.category_id}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      category_id: event.target.value,
                    })
                  }
                  className={inputStyle}
                >
                  <option value="">Select a category</option>

                  {categories.map((category) => (
                    <option key={category.id} value={String(category.id)}>
                      {category.category_name ??
                        category.name ??
                        "Unnamed Category"}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#D6A77E]">
                  Product Image
                </label>

                <input
                  type="url"
                  value={form.image_url}
                  onChange={(event) => {
                    setForm({
                      ...form,
                      image_url: event.target.value,
                    });

                    setImageError(false);
                  }}
                  placeholder="Paste product image URL here"
                  className={inputStyle}
                />

                <p className="mt-2 text-xs text-[#A98262]">
                  Add an image URL to display your product picture.
                </p>

                {form.image_url.trim() && (
                  <div className="mt-4 overflow-hidden rounded-xl border border-[#C58A52]/20 bg-[#2B1D17] p-3">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#C49A78]">
                      Image Preview
                    </p>

                    {!imageError ? (
                      <img
                        src={form.image_url}
                        alt="Product preview"
                        className="h-48 w-full rounded-lg object-cover"
                        onError={() => setImageError(true)}
                      />
                    ) : (
                      <div className="flex h-32 items-center justify-center rounded-lg bg-[#493023] text-sm text-[#D6A77E]">
                        Unable to load image. Check the URL.
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#D6A77E]">
                  Description
                </label>

                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      description: event.target.value,
                    })
                  }
                  placeholder="Enter product description"
                  className={`${inputStyle} resize-none`}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#D6A77E]">
                    Price *
                  </label>

                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        price: event.target.value,
                      })
                    }
                    placeholder="0.00"
                    className={inputStyle}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#D6A77E]">
                    Stock
                  </label>

                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={form.stock}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        stock: event.target.value,
                      })
                    }
                    placeholder="0"
                    className={inputStyle}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-[#C58A52]/20 pt-5">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  disabled={saving}
                  className="rounded-xl border border-[#C58A52]/30 px-5 py-3 text-sm font-semibold text-[#D1B9A3] transition hover:bg-[#493023]"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#A96F43] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#BD8759] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingProduct
                      ? "Save Changes"
                      : "Add Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

// STAT CARD
function StatCard({
  icon,
  label,
  value,
  description,
}: {
  icon: string;
  label: string;
  value: string | number;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-[#C58A52]/20 bg-gradient-to-br from-[#493023] to-[#241913] p-6 shadow-lg shadow-black/10 transition hover:-translate-y-1 hover:border-[#C58A52]/40">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-[#C49A78]">{label}</p>

        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#A96F43]/20 text-xl text-[#D6A77E]">
          {icon}
        </span>
      </div>

      <p className="mt-5 text-3xl font-bold text-[#F8EBDD]">
        {value}
      </p>

      <p className="mt-2 text-xs text-[#C49A78]">{description}</p>
    </div>
  );
}

// INVENTORY CARD
function InventoryCard({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: number;
  highlight?: boolean;
}) {
  return (
    <div className="rounded-xl border border-[#C58A52]/20 bg-[#211713]/70 p-5">
      <p className="text-sm text-[#C49A78]">{label}</p>

      <p
        className={`mt-2 text-3xl font-bold ${
          highlight ? "text-[#E7B078]" : "text-[#F8EBDD]"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

// MAIN DASHBOARD
export default function DashboardPage() {
  return (
    <DashboardShell>
      <Suspense fallback={<DashboardFallback />}>
        <DashboardPageContent />
      </Suspense>
    </DashboardShell>
  );
}