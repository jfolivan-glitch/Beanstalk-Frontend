
"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from "react";

import { useParams } from "next/navigation";
  import { DashboardShell } from "@/components/dashboard-shell";
import { apiClient } from "@/lib/api";

type Row = Record<string, any>;

type Product = {
  id: number;
  product_name: string;
  description: string | null;
  price: number;
  category_id: number | null;
  category_name?: string;
  image_url: string | null;
  stock: number;
  status: string;
};

const money = (value: unknown) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
  }).format(Number(value) || 0);

const orderStatuses = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "completed",
  "cancelled",
];

const paymentStatuses = [
  "pending",
  "paid",
  "failed",
  "refunded",
];

const paymentMethods = [
  "cash",
  "gcash",
  "card",
  "bank_transfer",
];

const sections: Record<
  string,
  { title: string; eyebrow: string; description: string }
> = {
  preview: {
    title: "Customer Product Preview",
    eyebrow: "STORE PREVIEW",
    description: "See how your coffee products appear to customers.",
  },
  categories: {
    title: "Category Management",
    eyebrow: "PRODUCT ORGANIZATION",
    description: "Organize your coffee products into categories.",
  },
  inventory: {
    title: "Inventory Management",
    eyebrow: "STOCK CONTROL",
    description: "Monitor inventory movements and adjust stock.",
  },
  orders: {
    title: "Order Management",
    eyebrow: "CUSTOMER ORDERS",
    description: "Review orders and manage their current status.",
  },
  "order-items": {
    title: "Order Items",
    eyebrow: "ORDER DETAILS",
    description: "Review individual items belonging to customer orders.",
  },
  payments: {
    title: "Payment Management",
    eyebrow: "PAYMENT RECORDS",
    description: "Review payments and update payment statuses.",
  },
  users: {
    title: "User Management",
    eyebrow: "ACCOUNT ADMINISTRATION",
    description: "Manage customer and administrator accounts.",
  },
  reports: {
    title: "Sales Reports",
    eyebrow: "BUSINESS PERFORMANCE",
    description: "Review sales totals and daily sales records.",
  },
};

function DashboardSectionContent() {
  const params = useParams<{ section: string }>();
  const section = params.section;
  const info = sections[section];

  const [rows, setRows] = useState<Row[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Row[]>([]);
  const [totals, setTotals] = useState<Row>({});

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingRow, setEditingRow] = useState<Row | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Row | null>(null);
  const [detail, setDetail] = useState<Row | null>(null);

  const [form, setForm] = useState<Record<string, string>>({});
  const [statusChanges, setStatusChanges] = useState<Record<number, string>>({});

  const [search, setSearch] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const notify = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 3000);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      if (section === "preview") {
        const data = await apiClient<Product[]>("/products", {
          requiresAuth: true,
        });

        setProducts(Array.isArray(data) ? data : []);
      }

      if (section === "categories") {
        const data = await apiClient<Row[]>("/categories", {
          requiresAuth: true,
        });

        setRows(Array.isArray(data) ? data : []);
      }

      if (section === "inventory") {
        const [movementData, productData] = await Promise.all([
          apiClient<Row[]>("/inventory", {
            requiresAuth: true,
          }),
          apiClient<Product[]>("/products", {
            requiresAuth: true,
          }),
        ]);

        setRows(Array.isArray(movementData) ? movementData : []);
        setProducts(Array.isArray(productData) ? productData : []);
      }

      if (section === "orders") {
        const data = await apiClient<Row[]>("/orders", {
          requiresAuth: true,
        });

        setRows(Array.isArray(data) ? data : []);
      }

      if (section === "order-items") {
        const data = await apiClient<Row[]>("/order-items", {
          requiresAuth: true,
        });

        setRows(Array.isArray(data) ? data : []);
      }

      if (section === "payments") {
        const [paymentData, orderData] = await Promise.all([
          apiClient<Row[]>("/payments", {
            requiresAuth: true,
          }),
          apiClient<Row[]>("/orders", {
            requiresAuth: true,
          }),
        ]);

        setRows(Array.isArray(paymentData) ? paymentData : []);
        setOrders(Array.isArray(orderData) ? orderData : []);
      }

      if (section === "users") {
        const data = await apiClient<Row[]>("/admin/users", {
          requiresAuth: true,
        });

        setRows(Array.isArray(data) ? data : []);
      }

      if (section === "reports") {
        const query = new URLSearchParams();

        if (fromDate) query.set("from", fromDate);
        if (toDate) query.set("to", toDate);

        const suffix = query.toString()
          ? `?${query.toString()}`
          : "";

        const [salesData, totalsData] = await Promise.all([
          apiClient<Row[]>(`/sales${suffix}`, {
            requiresAuth: true,
          }),
          apiClient<Row>("/sales/totals", {
            requiresAuth: true,
          }),
        ]);

        setRows(Array.isArray(salesData) ? salesData : []);
        setTotals(totalsData ?? {});
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load information."
      );
    } finally {
      setLoading(false);
    }
  }, [section, fromDate, toDate]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredRows = rows.filter((row) =>
    Object.values(row).some((value) =>
      String(value ?? "")
        .toLowerCase()
        .includes(search.toLowerCase())
    )
  );

  const openCreate = () => {
    setEditingRow(null);
    setError("");

    if (section === "categories") {
      setForm({
        name: "",
        description: "",
        is_active: "1",
      });
    }

    if (section === "inventory") {
      setForm({
        product_id: "",
        quantity_change: "",
        notes: "",
      });
    }

    if (section === "payments") {
      setForm({
        order_id: "",
        amount: "",
        payment_method: "cash",
        transaction_reference: "",
      });
    }

    if (section === "users") {
      setForm({
        username: "",
        password: "",
        role: "customer",
      });
    }

    setShowForm(true);
  };

  const openEdit = (row: Row) => {
    setEditingRow(row);
    setError("");

    if (section === "categories") {
      setForm({
        name: String(row.name ?? ""),
        description: String(row.description ?? ""),
        is_active:
          row.is_active === 0 || row.is_active === false
            ? "0"
            : "1",
      });
    }

    if (section === "inventory") {
      setForm({
        quantity_change: String(row.quantity_change ?? ""),
        notes: String(row.notes ?? ""),
      });
    }

    if (section === "users") {
      setForm({
        username: String(row.username ?? ""),
        password: "",
        role: String(row.role ?? "customer"),
      });
    }

    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingRow(null);
    setForm({});
    setError("");
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setSaving(true);
    setError("");

    try {
      if (section === "categories") {
        const payload = {
          name: form.name.trim(),
          description: form.description.trim() || null,
          is_active: form.is_active === "1",
        };

        if (!payload.name) {
          throw new Error("Category name is required.");
        }

        if (editingRow) {
          await apiClient(`/categories/${editingRow.id}`, {
            method: "PUT",
            requiresAuth: true,
            body: JSON.stringify(payload),
          });

          notify("Category updated successfully.");
        } else {
          await apiClient("/categories", {
            method: "POST",
            requiresAuth: true,
            body: JSON.stringify(payload),
          });

          notify("Category created successfully.");
        }
      }

      if (section === "inventory") {
        const productId = Number(form.product_id);
        const quantityChange = Number(form.quantity_change);

        if (!editingRow && (!Number.isInteger(productId) || productId < 1)) {
          throw new Error("Select a valid product.");
        }

        if (
          !Number.isInteger(quantityChange) ||
          quantityChange === 0
        ) {
          throw new Error("Enter a valid stock adjustment.");
        }

        if (editingRow) {
          if (
            editingRow.movement_type !== "adjustment" ||
            editingRow.reference_type !== "manual"
          ) {
            throw new Error(
              "Only manual inventory adjustments can be edited."
            );
          }

          await apiClient(`/inventory/${editingRow.id}`, {
            method: "PUT",
            requiresAuth: true,
            body: JSON.stringify({
              quantity_change: quantityChange,
              notes: form.notes.trim() || null,
            }),
          });

          notify("Inventory adjustment updated.");
        } else {
          await apiClient("/inventory/adjust", {
            method: "POST",
            requiresAuth: true,
            body: JSON.stringify({
              product_id: productId,
              quantity_change: quantityChange,
              notes: form.notes.trim() || null,
            }),
          });

          notify("Stock adjustment saved.");
        }
      }

      if (section === "payments") {
        const orderId = Number(form.order_id);
        const amount = Number(form.amount);

        if (!Number.isInteger(orderId) || orderId < 1) {
          throw new Error("Select a valid order.");
        }

        if (!Number.isFinite(amount) || amount <= 0) {
          throw new Error("Enter a valid payment amount.");
        }

        await apiClient("/payments", {
          method: "POST",
          requiresAuth: true,
          body: JSON.stringify({
            order_id: orderId,
            amount,
            payment_method: form.payment_method,
            transaction_reference:
              form.transaction_reference.trim() || null,
          }),
        });

        notify("Payment created successfully.");
      }

      if (section === "users") {
        const username = form.username.trim();

        if (!username) {
          throw new Error("Username is required.");
        }

        if (!editingRow && form.password.length < 8) {
          throw new Error("Password must contain at least 8 characters.");
        }

        if (editingRow && form.password && form.password.length < 8) {
          throw new Error("New password must contain at least 8 characters.");
        }

        const payload: Row = {
          username,
          role: form.role,
        };

        if (form.password) {
          payload.password = form.password;
        }

        if (editingRow) {
          await apiClient(`/admin/users/${editingRow.id}`, {
            method: "PUT",
            requiresAuth: true,
            body: JSON.stringify(payload),
          });

          notify("User updated successfully.");
        } else {
          await apiClient("/admin/users", {
            method: "POST",
            requiresAuth: true,
            body: JSON.stringify(payload),
          });

          notify("User created successfully.");
        }
      }

      closeForm();
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save changes."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;

    setSaving(true);
    setError("");

    try {
      let endpoint = "";

      if (section === "categories") {
        endpoint = `/categories/${deleteTarget.id}`;
      }

      if (section === "inventory") {
        if (
          deleteTarget.movement_type !== "adjustment" ||
          deleteTarget.reference_type !== "manual"
        ) {
          throw new Error(
            "Historical order inventory movements cannot be deleted."
          );
        }

        endpoint = `/inventory/${deleteTarget.id}`;
      }

      if (section === "payments") {
        endpoint = `/payments/${deleteTarget.id}`;
      }

      if (section === "users") {
        endpoint = `/admin/users/${deleteTarget.id}`;
      }

      await apiClient(endpoint, {
        method: "DELETE",
        requiresAuth: true,
      });

      setDeleteTarget(null);
      notify("Record deleted successfully.");

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete record."
      );
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (row: Row) => {
    const id = Number(row.id);

    setSaving(true);
    setError("");

    try {
      if (section === "orders") {
        await apiClient(`/orders/${id}/status`, {
          method: "PUT",
          requiresAuth: true,
          body: JSON.stringify({
            order_status:
              statusChanges[id] ?? row.order_status,
          }),
        });
      }

      if (section === "payments") {
        await apiClient(`/payments/${id}/status`, {
          method: "PUT",
          requiresAuth: true,
          body: JSON.stringify({
            payment_status:
              statusChanges[id] ?? row.payment_status,
          }),
        });
      }

      notify("Status updated successfully.");
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update status."
      );
    } finally {
      setSaving(false);
    }
  };

  const viewDetails = async (row: Row) => {
    if (section !== "orders") {
      setDetail(row);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const data = await apiClient<Row>(
        `/orders/${row.id}`,
        { requiresAuth: true }
      );

      setDetail(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load order details."
      );
    } finally {
      setLoading(false);
    }
  };

  if (!info) {
    return (
      <DashboardShell>
        <div className="rounded-3xl border border-white/10 bg-[#281b15] p-10 text-center">
          <h2 className="text-2xl font-semibold">
            Page not found
          </h2>
          <a
            href="/dashboard"
            className="mt-5 inline-block text-[#d6a77e]"
          >
            Return to dashboard
          </a>
        </div>
      </DashboardShell>
    );
  }

  const canCreate = [
    "categories",
    "inventory",
    "payments",
    "users",
  ].includes(section);

  const canDelete = [
    "categories",
    "inventory",
    "payments",
    "users",
  ].includes(section);

  const headers: Record<string, string[]> = {
    categories: ["ID", "NAME", "DESCRIPTION", "ACTIVE"],
    inventory: [
      "ID",
      "PRODUCT",
      "CHANGE",
      "TYPE",
      "NOTES",
      "DATE",
    ],
    orders: [
      "ORDER",
      "CUSTOMER",
      "TOTAL",
      "TYPE",
      "STATUS",
      "DATE",
    ],
    "order-items": [
      "ID",
      "ORDER",
      "PRODUCT",
      "QUANTITY",
      "UNIT PRICE",
      "SUBTOTAL",
    ],
    payments: [
      "ID",
      "ORDER",
      "METHOD",
      "AMOUNT",
      "STATUS",
    ],
    users: ["ID", "USERNAME", "ROLE", "CREATED"],
    reports: [
      "DATE",
      "ORDERS",
      "TOTAL SALES",
    ],
  };

  return (
    <DashboardShell>
      <section className="mb-8 rounded-3xl border border-white/10 bg-gradient-to-r from-[#493023]/95 to-[#241913]/90 p-7 shadow-2xl md:p-9">
        <p className="mb-3 text-xs font-semibold tracking-[0.3em] text-[#d6a77e]">
          BEANSTALK MANAGEMENT
        </p>

        <h2 className="text-3xl font-semibold md:text-4xl">
          {info.title}
        </h2>

        <p className="mt-3 max-w-2xl text-sm leading-7 text-[#d9c8bb]">
          {info.description}
        </p>
      </section>

      {error && (
        <div className="mb-5 rounded-xl border border-red-400/20 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
          <button
            onClick={() => setError("")}
            className="float-right"
          >
            ×
          </button>
        </div>
      )}

      {section === "preview" && (
        <section>
          <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-2xl font-semibold">
                Our Coffee Collection
              </h3>
              <p className="mt-1 text-sm text-[#bba99b]">
                Customer-style preview of active products.
              </p>
            </div>

            <button
              onClick={() => void loadData()}
              className="rounded-xl border border-white/10 px-4 py-2 text-sm hover:border-[#bd8759]"
            >
              ↻ Refresh
            </button>
          </div>

          {loading ? (
            <p className="py-12 text-center text-[#bba99b]">
              Loading products...
            </p>
          ) : products.filter((product) => product.status === "active").length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#281b15]/90 p-10 text-center text-[#bba99b]">
              No active products available.
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {products
                .filter((product) => product.status === "active")
                .map((product) => (
                  <article
                    key={product.id}
                    className="overflow-hidden rounded-3xl border border-white/10 bg-[#281b15]/90 shadow-xl transition hover:-translate-y-1 hover:border-[#bd8759]/50"
                  >
                    <div className="flex h-56 items-center justify-center overflow-hidden bg-[#493023]">
                      {product.image_url ? (
                        <img
                          src={product.image_url}
                          alt={product.product_name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="text-6xl">☕</span>
                      )}
                    </div>

                    <div className="p-5">
                      <p className="text-[10px] uppercase tracking-[0.2em] text-[#c7956e]">
                        {product.category_name || "Coffee"}
                      </p>

                      <h3 className="mt-2 text-xl font-semibold">
                        {product.product_name}
                      </h3>

                      <p className="mt-2 min-h-12 text-sm leading-6 text-[#bba99b]">
                        {product.description || "Freshly prepared for you."}
                      </p>

                      <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/10 pt-4">
                        <span className="text-lg font-semibold text-[#e4b78f]">
                          {money(product.price)}
                        </span>

                        <span
                          className={`rounded-full px-3 py-1 text-[10px] font-semibold ${
                            Number(product.stock) > 0
                              ? "bg-green-500/10 text-green-300"
                              : "bg-red-500/10 text-red-300"
                          }`}
                        >
                          {Number(product.stock) > 0
                            ? "AVAILABLE"
                            : "OUT OF STOCK"}
                        </span>
                      </div>

                      <p className="mt-3 text-xs text-[#998477]">
                        {product.stock} items in stock
                      </p>
                    </div>
                  </article>
                ))}
            </div>
          )}
        </section>
      )}

      {section === "reports" && (
        <section className="mb-6 grid gap-4 sm:grid-cols-2">
          <SummaryCard
            label="TOTAL SALES"
            value={money(totals.total_sales)}
          />
          <SummaryCard
            label="TOTAL ORDERS"
            value={totals.total_orders ?? 0}
          />
        </section>
      )}

      {section === "reports" && (
        <section className="mb-6 rounded-2xl border border-white/10 bg-[#281b15]/90 p-5">
          <h3 className="mb-4 font-semibold">
            Filter Sales by Date
          </h3>

          <div className="grid gap-4 sm:grid-cols-3">
            <input
              type="date"
              value={fromDate}
              onChange={(event) => setFromDate(event.target.value)}
              className="form-input"
            />

            <input
              type="date"
              value={toDate}
              onChange={(event) => setToDate(event.target.value)}
              className="form-input"
            />

            <button
              onClick={() => void loadData()}
              className="rounded-xl bg-[#b77c50] px-5 py-3 text-sm font-semibold hover:bg-[#ca9063]"
            >
              Apply Filter
            </button>
          </div>
        </section>
      )}

      {section !== "preview" && (
        <section className="overflow-hidden rounded-3xl border border-white/10 bg-[#251a15]/95 shadow-2xl backdrop-blur-xl">
          <div className="flex flex-col justify-between gap-4 border-b border-white/10 p-6 md:flex-row md:items-center md:p-8">
            <div>
              <p className="mb-2 text-[10px] font-semibold tracking-[0.3em] text-[#c7956e]">
                {info.eyebrow}
              </p>

              <h3 className="text-2xl font-semibold">
                {info.title}
              </h3>

              <p className="mt-1 text-sm text-[#bba99b]">
                {rows.length} records found
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search records..."
                className="form-input min-w-0 sm:w-52"
              />

              {canCreate && (
                <button
                  onClick={openCreate}
                  className="rounded-xl bg-[#b77c50] px-5 py-3 text-sm font-semibold hover:bg-[#ca9063]"
                >
                  + Add New
                </button>
              )}

              <button
                onClick={() => void loadData()}
                className="rounded-xl border border-white/10 px-4 py-3 text-sm hover:border-[#bd8759]"
              >
                ↻ Refresh
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] text-left text-sm">
              <thead className="bg-[#1b120f] text-[10px] tracking-[0.15em] text-[#b89b85]">
                <tr>
                  {headers[section]?.map((header) => (
                    <th key={header} className="px-5 py-4">
                      {header}
                    </th>
                  ))}

                  <th className="px-5 py-4 text-right">
                    ACTIONS
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-white/5">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-14 text-center text-[#bba99b]">
                      Loading records...
                    </td>
                  </tr>
                ) : filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-14 text-center text-[#bba99b]">
                      No records found.
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((row) => (
                    <tr
                      key={row.id}
                      className="transition hover:bg-white/[0.03]"
                    >
                      {section === "categories" && (
                        <>
                          <Cell>{row.id}</Cell>
                          <Cell>{row.name}</Cell>
                          <Cell>{row.description || "—"}</Cell>
                          <Cell>
                            {row.is_active ? "Active" : "Inactive"}
                          </Cell>
                        </>
                      )}

                      {section === "inventory" && (
                        <>
                          <Cell>{row.id}</Cell>
                          <Cell>{row.product_name}</Cell>
                          <Cell>{row.quantity_change}</Cell>
                          <Cell>{row.movement_type}</Cell>
                          <Cell>{row.notes || "—"}</Cell>
                          <Cell>{formatDate(row.created_at)}</Cell>
                        </>
                      )}

                      {section === "orders" && (
                        <>
                          <Cell>#{row.id}</Cell>
                          <Cell>{row.username || row.user_id}</Cell>
                          <Cell>{money(row.total_amount)}</Cell>
                          <Cell>{row.order_type || "—"}</Cell>
                          <Cell>
                            <select
                              value={
                                statusChanges[row.id] ??
                                row.order_status
                              }
                              onChange={(event) =>
                                setStatusChanges({
                                  ...statusChanges,
                                  [row.id]: event.target.value,
                                })
                              }
                              className="form-input min-w-32"
                            >
                              {orderStatuses.map((status) => (
                                <option key={status} value={status}>
                                  {status}
                                </option>
                              ))}
                            </select>
                          </Cell>
                          <Cell>{formatDate(row.created_at)}</Cell>
                        </>
                      )}

                      {section === "order-items" && (
                        <>
                          <Cell>{row.id}</Cell>
                          <Cell>#{row.order_id}</Cell>
                          <Cell>{row.product_name}</Cell>
                          <Cell>{row.quantity}</Cell>
                          <Cell>{money(row.unit_price)}</Cell>
                          <Cell>{money(row.subtotal)}</Cell>
                        </>
                      )}

                      {section === "payments" && (
                        <>
                          <Cell>{row.id}</Cell>
                          <Cell>#{row.order_id}</Cell>
                          <Cell>{row.payment_method}</Cell>
                          <Cell>{money(row.amount)}</Cell>
                          <Cell>
                            <select
                              value={
                                statusChanges[row.id] ??
                                row.payment_status
                              }
                              onChange={(event) =>
                                setStatusChanges({
                                  ...statusChanges,
                                  [row.id]: event.target.value,
                                })
                              }
                              className="form-input min-w-32"
                            >
                              {paymentStatuses.map((status) => (
                                <option key={status} value={status}>
                                  {status}
                                </option>
                              ))}
                            </select>
                          </Cell>
                        </>
                      )}

                      {section === "users" && (
                        <>
                          <Cell>{row.id}</Cell>
                          <Cell>{row.username}</Cell>
                          <Cell>{row.role}</Cell>
                          <Cell>{formatDate(row.created_at)}</Cell>
                        </>
                      )}

                      {section === "reports" && (
                        <>
                          <Cell>{formatDate(row.sale_date)}</Cell>
                          <Cell>{row.total_orders}</Cell>
                          <Cell>{money(row.total_sales)}</Cell>
                        </>
                      )}

                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          {(section === "orders" ||
                            section === "order-items") && (
                            <button
                              onClick={() => void viewDetails(row)}
                              className="rounded-lg border border-white/10 px-3 py-2 text-xs text-[#e3bd9e] hover:border-[#bd8759]"
                            >
                              View
                            </button>
                          )}

                          {(section === "orders" ||
                            section === "payments") && (
                            <button
                              disabled={saving}
                              onClick={() => void updateStatus(row)}
                              className="rounded-lg bg-[#b77c50] px-3 py-2 text-xs font-semibold hover:bg-[#ca9063] disabled:opacity-50"
                            >
                              Save Status
                            </button>
                          )}

                          {(section === "categories" ||
                            section === "users" ||
                            (section === "inventory" &&
                              row.movement_type === "adjustment" &&
                              row.reference_type === "manual")) && (
                            <button
                              onClick={() => openEdit(row)}
                              className="rounded-lg border border-white/10 px-3 py-2 text-xs text-[#e3bd9e] hover:border-[#bd8759]"
                            >
                              Edit
                            </button>
                          )}

                          {canDelete && (
                            <button
                              onClick={() => setDeleteTarget(row)}
                              className="rounded-lg border border-red-400/20 px-3 py-2 text-xs text-red-300 hover:bg-red-500/10"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="border-t border-white/10 px-6 py-4 text-xs text-[#a58e7d]">
            Showing {filteredRows.length} of {rows.length} records
          </div>
        </section>
      )}

      {showForm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm">
          <div className="my-8 w-full max-w-xl rounded-3xl border border-white/10 bg-[#281b15] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 p-6">
              <h3 className="text-xl font-semibold">
                {editingRow ? "Update Record" : "Create New Record"}
              </h3>

              <button
                onClick={closeForm}
                className="rounded-lg px-3 py-2 text-xl text-[#bba99b] hover:bg-white/10"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-5 p-6">
              {section === "categories" && (
                <>
                  <Field label="Category Name *">
                    <input
                      required
                      value={form.name ?? ""}
                      onChange={(event) =>
                        setForm({ ...form, name: event.target.value })
                      }
                      className="form-input"
                    />
                  </Field>

                  <Field label="Description">
                    <textarea
                      rows={3}
                      value={form.description ?? ""}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          description: event.target.value,
                        })
                      }
                      className="form-input"
                    />
                  </Field>

                  <Field label="Status">
                    <select
                      value={form.is_active ?? "1"}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          is_active: event.target.value,
                        })
                      }
                      className="form-input"
                    >
                      <option value="1">Active</option>
                      <option value="0">Inactive</option>
                    </select>
                  </Field>
                </>
              )}

              {section === "inventory" && (
                <>
                  {!editingRow && (
                    <Field label="Product *">
                      <select
                        required
                        value={form.product_id ?? ""}
                        onChange={(event) =>
                          setForm({
                            ...form,
                            product_id: event.target.value,
                          })
                        }
                        className="form-input"
                      >
                        <option value="">Select product</option>

                        {products.map((product) => (
                          <option
                            key={product.id}
                            value={product.id}
                          >
                            {product.product_name} (Stock: {product.stock})
                          </option>
                        ))}
                      </select>
                    </Field>
                  )}

                  <Field label="Quantity Change *">
                    <input
                      required
                      type="number"
                      step="1"
                      value={form.quantity_change ?? ""}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          quantity_change: event.target.value,
                        })
                      }
                      placeholder="Example: 10 or -5"
                      className="form-input"
                    />
                  </Field>

                  <p className="text-xs text-[#998477]">
                    Use a positive number to add stock and a negative
                    number to reduce stock.
                  </p>

                  <Field label="Notes">
                    <textarea
                      rows={3}
                      value={form.notes ?? ""}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          notes: event.target.value,
                        })
                      }
                      className="form-input"
                    />
                  </Field>
                </>
              )}

              {section === "payments" && (
                <>
                  <Field label="Order *">
                    <select
                      required
                      value={form.order_id ?? ""}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          order_id: event.target.value,
                        })
                      }
                      className="form-input"
                    >
                      <option value="">Select order</option>

                      {orders
                        .filter((order) => order.order_status !== "cancelled")
                        .map((order) => (
                          <option
                            key={order.id}
                            value={order.id}
                          >
                            Order #{order.id} — {money(order.total_amount)}
                          </option>
                        ))}
                    </select>
                  </Field>

                  <Field label="Amount *">
                    <input
                      required
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={form.amount ?? ""}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          amount: event.target.value,
                        })
                      }
                      className="form-input"
                    />
                  </Field>

                  <Field label="Payment Method">
                    <select
                      value={form.payment_method ?? "cash"}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          payment_method: event.target.value,
                        })
                      }
                      className="form-input"
                    >
                      {paymentMethods.map((method) => (
                        <option key={method} value={method}>
                          {method.replace("_", " ").toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </Field>

                  <Field label="Transaction Reference">
                    <input
                      value={form.transaction_reference ?? ""}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          transaction_reference: event.target.value,
                        })
                      }
                      className="form-input"
                    />
                  </Field>
                </>
              )}

              {section === "users" && (
                <>
                  <Field label="Username *">
                    <input
                      required
                      value={form.username ?? ""}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          username: event.target.value,
                        })
                      }
                      className="form-input"
                    />
                  </Field>

                  <Field label={editingRow ? "New Password (optional)" : "Password *"}>
                    <input
                      type="password"
                      required={!editingRow}
                      minLength={8}
                      value={form.password ?? ""}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          password: event.target.value,
                        })
                      }
                      placeholder="Minimum 8 characters"
                      className="form-input"
                    />
                  </Field>

                  <Field label="Account Role">
                    <select
                      value={form.role ?? "customer"}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          role: event.target.value,
                        })
                      }
                      className="form-input"
                    >
                      <option value="customer">Customer</option>
                      <option value="admin">Administrator</option>
                    </select>
                  </Field>
                </>
              )}

              {error && (
                <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-300">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeForm}
                  className="rounded-xl border border-white/10 px-5 py-3 text-sm hover:bg-white/5"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#b77c50] px-6 py-3 text-sm font-semibold hover:bg-[#ca9063] disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#281b15] p-7 shadow-2xl">
            <h3 className="text-xl font-semibold">
              Delete Record?
            </h3>

            <p className="mt-3 text-sm leading-6 text-[#bba99b]">
              Are you sure you want to delete this record?
              This action may not be reversible.
            </p>

            {error && (
              <p className="mt-4 text-sm text-red-300">
                {error}
              </p>
            )}

            <div className="mt-7 flex justify-end gap-3">
              <button
                onClick={() => {
                  setDeleteTarget(null);
                  setError("");
                }}
                className="rounded-xl border border-white/10 px-4 py-3 text-sm hover:bg-white/5"
              >
                Cancel
              </button>

              <button
                onClick={() => void handleDelete()}
                disabled={saving}
                className="rounded-xl bg-red-700 px-5 py-3 text-sm font-semibold hover:bg-red-600 disabled:opacity-50"
              >
                {saving ? "Deleting..." : "Yes, Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {detail && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm">
          <div className="my-8 w-full max-w-xl rounded-3xl border border-white/10 bg-[#281b15] p-7 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-semibold">
                {section === "orders"
                  ? `Order #${detail.id}`
                  : "Record Details"}
              </h3>

              <button
                onClick={() => setDetail(null)}
                className="text-2xl text-[#bba99b]"
              >
                ×
              </button>
            </div>

            {Object.entries(detail).map(([key, value]) => {
              if (key === "items" || key === "password") {
                return null;
              }

              return (
                <div
                  key={key}
                  className="flex justify-between gap-4 border-b border-white/10 py-3 text-sm"
                >
                  <span className="text-[#bba99b]">
                    {key.replaceAll("_", " ")}
                  </span>

                  <span className="max-w-[60%] break-words text-right text-[#f7e9dc]">
                    {valueText(value)}
                  </span>
                </div>
              );
            })}

            {Array.isArray(detail.items) && (
              <div className="mt-5">
                <h4 className="mb-3 font-semibold">Order Items</h4>

                {detail.items.map((item: Row) => (
                  <div
                    key={item.id}
                    className="flex justify-between gap-4 border-b border-white/10 py-3 text-sm"
                  >
                    <span>{item.product_name} × {item.quantity}</span>
                    <span className="text-[#e4b78f]">
                      {money(item.subtotal)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <button
              onClick={() => setDetail(null)}
              className="mt-6 w-full rounded-xl bg-[#b77c50] px-5 py-3 text-sm font-semibold hover:bg-[#ca9063]"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {notice && (
        <div className="fixed bottom-6 right-6 z-[80] rounded-xl border border-green-400/20 bg-[#203b2b] px-5 py-4 text-sm text-green-200 shadow-2xl">
          ✓ {notice}
        </div>
      )}

      <style jsx global>{`
        .form-input {
          width: 100%;
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 0.75rem;
          background: #170f0c;
          padding: 0.85rem 1rem;
          color: #f8eee4;
          font-size: 0.875rem;
          outline: none;
        }

        .form-input:focus {
          border-color: #bd8759;
        }

        .form-input::placeholder {
          color: #806e61;
        }

        .form-input option {
          background: #281b15;
          color: #f8eee4;
        }
      `}</style>
    </DashboardShell>
  );
}

function Cell({ children }: { children: React.ReactNode }) {
  return (
    <td className="px-5 py-4 text-[#d8c9bc]">
      {children}
    </td>
  );
}

function SummaryCard({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#281b15]/90 p-6">
      <p className="text-xs tracking-[0.2em] text-[#b89b85]">
        {label}
      </p>

      <p className="mt-4 text-3xl font-semibold text-[#e4b78f]">
        {value}
      </p>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-2 block text-xs text-[#d7c3b3]">
        {label}
      </label>

      {children}
    </div>
  );
}

function formatDate(value: unknown) {
  if (!value) return "—";

  const date = new Date(String(value));

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleDateString("en-PH");
}

function valueText(value: unknown) {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  return String(value);
}

export default function DashboardSectionPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#170f0c] text-[#e4b78f]">
          Loading dashboard...
        </div>
      }
    >
      <DashboardSectionContent />
    </Suspense>
  );
}
