// src/app/account/page.tsx
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { updateOwnRole } from "./action";

export default async function AccountPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect("/login");
  }

  const userId = String(session.user.id);
  const email = session.user.email ?? "";
  const displayName = session.user.name ?? "";

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      roles: { include: { role: true } },
      permissions: { include: { permission: true } },
    },
  });

  if (!user) {
    redirect("/login");
  }

  const allRoles = await prisma.role.findMany({
    orderBy: { name: "asc" },
  });

  const currentRoles = user.roles.map((ur) => ur.role);
  const primaryRole = currentRoles[0] ?? null;

  const isAdmin = currentRoles.some((r) => r.name === "Administrator");
  const canManageRole =
    isAdmin ||
    user.permissions.some((up) => up.permission.key === "rbac.manage");

  const isClient = currentRoles.some((r) => r.name === "Client");

  const clientOrders = isClient
    ? await prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 10,
    })
    : [];

  const formatUGX = new Intl.NumberFormat("en-UG", {
    style: "currency",
    currency: "UGX",
    maximumFractionDigits: 0,
  }).format;

  return (
    <main className="bg-[var(--brand-bg)] text-[var(--text)]">
      <section className="container-6xl py-8 md:py-12">
        <header className="mb-8">
          <h1 className="font-serif text-[clamp(22px,2.6vw,30px)] font-bold">
            Account
          </h1>
          <p className="text-sm text-muted">
            Manage your profile and access level.
          </p>
        </header>

        <div className="grid gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <div className="space-y-6">
            {/* Profile summary */}
            <section className="rounded-xl-soft border border-[var(--border)] bg-white/80 p-4 shadow-soft backdrop-blur">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-[0.12em] text-gray-500">
                Profile
              </h2>

              <dl className="space-y-3 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-gray-500">Name</dt>
                  <dd className="font-medium text-right">{displayName || "—"}</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-gray-500">Email</dt>
                  <dd className="font-mono text-xs text-right">{email}</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-gray-500">Status</dt>
                  <dd>
                    <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-[2px] text-[11px] font-semibold text-emerald-700">
                      {user.isActive ? "Active" : "Inactive"}
                    </span>
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-gray-500">Current roles</dt>
                  <dd className="text-right text-xs">
                    {currentRoles.length
                      ? currentRoles.map((r) => r.name).join(", ")
                      : "None"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-gray-500">Last login</dt>
                  <dd className="text-right text-xs">
                    {user.lastLoginAt
                      ? new Date(user.lastLoginAt).toLocaleString()
                      : "—"}
                  </dd>
                </div>
              </dl>
            </section>

            {/* Role management */}
            <section className="rounded-xl-soft border border-[var(--border)] bg-white/80 p-4 shadow-soft backdrop-blur">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-gray-500">
                  Role &amp; access
                </h2>
                {canManageRole ? (
                  <span className="text-[11px] font-medium text-emerald-700">
                    You can change your role
                  </span>
                ) : (
                  <span className="text-[11px] text-gray-500">
                    View only – managed by admin
                  </span>
                )}
              </div>

              <p className="mb-4 text-xs text-gray-600">
                Your role controls what you can do in the admin area. Changing
                this will immediately update your permissions on the next request.
              </p>

              <form action={updateOwnRole} className="space-y-3">
                <input type="hidden" name="userId" value={user.id} />

                <label className="block text-xs text-gray-600" htmlFor="roleId">
                  Role
                </label>
                <select
                  id="roleId"
                  name="roleId"
                  defaultValue={primaryRole?.id ?? ""}
                  disabled={!canManageRole}
                  className="mt-1 w-full rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm disabled:bg-gray-100 disabled:text-gray-500"
                >
                  <option value="" disabled>
                    Select a role…
                  </option>
                  {allRoles.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.name}
                    </option>
                  ))}
                </select>

                {canManageRole && (
                  <p className="text-[11px] text-gray-500">
                    Tip: keep at least one Administrator account, so you don’t
                    lock yourself out of the RBAC tools.
                  </p>
                )}

                <div className="pt-2">
                  <button
                    type="submit"
                    className="btn btn--gold"
                    disabled={!canManageRole}
                  >
                    Save role
                  </button>
                </div>
              </form>
            </section>
          </div>

          {/* Order History (Client Only) */}
          {isClient && (
            <section className="rounded-xl-soft border border-[var(--border)] bg-white/80 p-6 shadow-soft backdrop-blur">
              <h2 className="mb-6 text-sm font-semibold uppercase tracking-[0.12em] text-gray-500">
                Order History
              </h2>

              {clientOrders.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="mb-4 h-12 w-12 rounded-full bg-gray-100 text-2xl leading-[3rem] text-gray-400">
                    ∅
                  </div>
                  <p className="text-sm text-gray-500">
                    You haven&apos;t placed any orders yet.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {clientOrders.map((order) => (
                    <div
                      key={order.id}
                      className="group flex flex-col gap-4 rounded-lg border border-gray-100 bg-white p-4 transition-all hover:border-[#C05621]/30 hover:shadow-md sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-sm font-medium text-[#2D2A26]">
                            {order.orderNumber}
                          </span>
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${order.status === "DELIVERED"
                                ? "bg-emerald-100 text-emerald-800"
                                : order.status === "CANCELLED"
                                  ? "bg-red-100 text-red-800"
                                  : "bg-blue-100 text-blue-800"
                              }`}
                          >
                            {order.status}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500">
                          {new Date(order.createdAt).toLocaleDateString("en-UG", {
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                          })}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-6 sm:justify-end">
                        <div className="text-right">
                          <p className="text-sm font-medium text-[#2D2A26]">
                            {formatUGX(order.totalUgx)}
                          </p>
                          <p className="text-[10px] uppercase tracking-wider text-gray-400">
                            {order.paymentStatus}
                          </p>
                        </div>
                        {/* Placeholder for future "View Details" button */}
                        {/* <button className="text-xs font-medium text-[#C05621] hover:underline">
                          View
                        </button> */}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      </section>
    </main>
  );
}
