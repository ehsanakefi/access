"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { DataTable, RecordItem } from "@/components/DataTable";
import AddEditModal from "@/components/AddEditModal";
import ExcelUploadModal from "@/components/ExcelUploadModal";
import { AccessDetailsModal } from "@/components/AccessDetailsModal";
import ManageRoles from "./components/ManageRoles";

interface SystemPermissionItem {
  id: number;
  title: string;
}

interface SystemRoleItem {
  id: number;
  name: string;
  accessLevel?: string | null;
}

interface SystemCatalogItem {
  id: number;
  name: string;
  dataOwner?: string | null;
  roles?: SystemRoleItem[];
  permissions?: SystemPermissionItem[];
}

interface SystemRoleRow {
  id: string;
  systemId: number;
  systemName: string;
  roleName: string;
  access: string;
}

function toPersianDigits(value: number | string) {
  return String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);
}

export default function DashboardPage() {
  // مدیریت تب‌های صفحه: 'matrix' برای ماتریس پرسنل، 'systemRoles' برای جدول سامانه و نقش‌ها
  const [activeTab, setActiveTab] = useState<"matrix" | "systemRoles">(
    "matrix",
  );

  // --- وضعیت‌های تب اول (ماتریس دسترسی پرسنل) ---
  const [records, setRecords] = useState<RecordItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [systemFilter, setSystemFilter] = useState("all");

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalRecords, setTotalRecords] = useState(0);

  // --- وضعیت‌های تب دوم (سامانه، نقش سامانه، دسترسی سامانه) ---
  const [systemCatalog, setSystemCatalog] = useState<SystemCatalogItem[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [catalogSearch, setCatalogSearch] = useState("");
  const [catalogSystemFilter, setCatalogSystemFilter] = useState("all");

  // --- مودال‌ها ---
  const [systemAccessOpen, setSystemAccessOpen] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [selectedAccess, setSelectedAccess] = useState<RecordItem | null>(null);
  const [editingRecord, setEditingRecord] = useState<RecordItem | null>(null);

  const totalPages = Math.ceil(totalRecords / pageSize);
  function formatRoleAccess(accessLevel?: string | null): string {
    if (!accessLevel || !accessLevel.trim()) {
      return "بدون دسترسی ثبت‌شده";
    }

    try {
      const parsed = JSON.parse(accessLevel);
      if (Array.isArray(parsed)) {
        // اگر آرایه‌ای از عناوین دسترسی ذخیره شده باشد
        return parsed.join(" ، ");
      }
      if (typeof parsed === "object" && parsed !== null) {
        return Object.values(parsed).join(" ، ");
      }
    } catch {
      // اگر رشته معمولی بود و JSON نبود
    }

    return accessLevel;
  }

  // واکشی رکوردهای تب اول (پرسنل)
  const fetchRecords = useCallback(
    async (
      page: number,
      size: number,
      query: string,
      selectedSystem: string,
    ) => {
      try {
        setLoading(true);

        const params = new URLSearchParams({
          page: String(page),
          pageSize: String(size),
        });

        if (query.trim()) {
          params.set("search", query.trim());
        }

        if (selectedSystem !== "all") {
          params.set("system", selectedSystem);
        }

        const response = await fetch(`/api/records?${params.toString()}`);
        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.error || "خطا در دریافت رکوردها");
        }

        setRecords(result.data ?? []);
        setTotalRecords(result.pagination?.total ?? 0);
      } catch (error) {
        console.error("خطا در دریافت رکوردها:", error);
        setRecords([]);
        setTotalRecords(0);
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  // واکشی اطلاعات سامانه‌ها و نقش‌ها برای تب دوم
  const fetchSystemCatalog = useCallback(async () => {
    try {
      setLoadingCatalog(true);

      const response = await fetch("/api/system-roles");
      const json = await response.json();

      if (!response.ok || !json.success) {
        throw new Error(json.error || "خطا در دریافت سامانه‌ها");
      }

      const systems = Array.isArray(json.data)
        ? json.data
        : json.data?.systems || [];

      setSystemCatalog(systems);
    } catch (error) {
      console.error("خطا در دریافت اطلاعات سامانه‌ها:", error);
      setSystemCatalog([]);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    void fetchRecords(currentPage, pageSize, search, systemFilter);
  }, [currentPage, pageSize, search, systemFilter, fetchRecords]);

  // لود دیتای تب دوم زمانی که کاربر روی آن کلیک می‌کند
  useEffect(() => {
    void fetchSystemCatalog();
  }, [fetchSystemCatalog]);

  const systemsList = useMemo(() => {
    return systemCatalog.map((s) => s.name).filter(Boolean);
  }, [systemCatalog]);

  // تبدیل کاتالوگ درختی به سطرهای جدولی (سامانه | نقش سامانه | دسترسی سامانه)
  const systemRoleRows = useMemo<SystemRoleRow[]>(() => {
    const rows: SystemRoleRow[] = [];

    for (const system of systemCatalog) {
      const roles = system.roles ?? [];

      if (roles.length === 0) {
        rows.push({
          id: `system-${system.id}-empty`,
          systemId: system.id,
          systemName: system.name,
          roleName: "بدون نقش ثبت‌شده",
          access: "بدون دسترسی ثبت‌شده",
        });
        continue;
      }

      for (const role of roles) {
        // فقط دسترسی‌های متصل به این نقش نمایش داده شوند
        const formattedAccess = formatRoleAccess(role.accessLevel);

        rows.push({
          id: `${system.id}-${role.id}`,
          systemId: system.id,
          systemName: system.name,
          roleName: role.name,
          access: formattedAccess,
        });
      }
    }

    return rows;
  }, [systemCatalog]);

  // فیلتر و جستجوی تب دوم
  const filteredSystemRoleRows = useMemo(() => {
    const query = catalogSearch.trim().toLocaleLowerCase();

    return systemRoleRows.filter((row) => {
      const matchesSystem =
        catalogSystemFilter === "all" ||
        String(row.systemId) === catalogSystemFilter;

      const matchesSearch =
        !query ||
        row.systemName.toLocaleLowerCase().includes(query) ||
        row.roleName.toLocaleLowerCase().includes(query) ||
        row.access.toLocaleLowerCase().includes(query);

      return matchesSystem && matchesSearch;
    });
  }, [systemRoleRows, catalogSearch, catalogSystemFilter]);

  const handleDelete = async (id: number) => {
    try {
      const response = await fetch(`/api/records?id=${id}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        window.alert(result.error || "خطا در حذف رکورد");
        return;
      }

      if (records.length === 1 && currentPage > 1) {
        setCurrentPage((page) => page - 1);
      } else {
        await fetchRecords(currentPage, pageSize, search, systemFilter);
      }
    } catch (error) {
      console.error("خطا در حذف رکورد:", error);
      window.alert("در حذف رکورد خطایی رخ داد.");
    }
  };

  const refreshAll = () => {
    void fetchRecords(currentPage, pageSize, search, systemFilter);
    void fetchSystemCatalog();
  };

  return (
    <div dir="rtl" className="min-h-screen bg-slate-50 text-slate-800">
      {/* سربرگ سامانه */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white shadow-xs">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-100">
              <Icon name="shield" className="size-6" />
            </div>

            <div>
              <h1 className="text-lg font-bold text-slate-900">
                سامانه مدیریت ماتریس نقش‌ها و دسترسی‌ها
              </h1>
              <p className="text-xs text-slate-500">
                پایش و کنترل مجوزهای پرسنل و تعاریف نقش‌های سازمانی
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setIsUploadOpen(true)}
              className="secondary-btn border-emerald-200 text-emerald-700 hover:bg-emerald-50"
            >
              <Icon name="upload" className="size-4" />
              <span>بارگذاری فایل اکسل</span>
            </button>

            <button
              type="button"
              className="primary-btn"
              onClick={() => setSystemAccessOpen(true)}
            >
              افزودن دسترسی سامانه
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingRecord(null);
                setIsAddOpen(true);
              }}
              className="primary-btn"
            >
              <Icon name="plus" className="size-4" />
              <span>افزودن دسترسی جدید</span>
            </button>
          </div>
        </div>

        {/* نوار انتخاب تب‌ها */}
        <div className="mx-auto flex max-w-7xl gap-6 border-t border-slate-100 px-6">
          <button
            type="button"
            onClick={() => setActiveTab("matrix")}
            className={`flex items-center gap-2 border-b-2 py-3.5 text-sm font-bold transition ${
              activeTab === "matrix"
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <span>ماتریس دسترسی پرسنل</span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-normal text-slate-600">
              {toPersianDigits(totalRecords)}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("systemRoles")}
            className={`flex items-center gap-2 border-b-2 py-3.5 text-sm font-bold transition ${
              activeTab === "systemRoles"
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <span>سامانه، نقش سامانه و دسترسی سامانه</span>
            {systemRoleRows.length > 0 && (
              <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-normal text-indigo-600">
                {toPersianDigits(systemRoleRows.length)}
              </span>
            )}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8">
        {/* ======================= تب اول: ماتریس پرسنل ======================= */}
        {activeTab === "matrix" && (
          <div>
            <section className="mb-6 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <Icon
                  name="search"
                  className="absolute right-3.5 top-3 size-4 text-slate-400"
                />

                <input
                  type="search"
                  placeholder="جستجو در رکوردهای همین صفحه..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-10 pl-4 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
                />
              </div>

              <div className="flex items-center gap-3">
                <select
                  value={systemFilter}
                  onChange={(event) => setSystemFilter(event.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-indigo-400"
                  aria-label="فیلتر بر اساس سامانه"
                >
                  <option value="all">همه سامانه‌های این صفحه</option>
                  {systemsList.map((system) => (
                    <option key={system} value={system}>
                      {system}
                    </option>
                  ))}
                </select>
              </div>
            </section>

            {loading ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-20 text-slate-400">
                <div className="mb-3 size-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
                <span className="text-sm">
                  در حال بارگذاری اطلاعات از پایگاه داده...
                </span>
              </div>
            ) : (
              <>
                <DataTable
                  records={records}
                  rowOffset={(currentPage - 1) * pageSize}
                  onViewDetail={setSelectedAccess}
                  onEdit={(record) => {
                    setEditingRecord(record);
                    setIsAddOpen(true);
                  }}
                  onDelete={handleDelete}
                />

                {totalRecords > 0 && (
                  <section className="mt-4 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
                      <span>
                        صفحه {toPersianDigits(currentPage)}
                        {" از "}
                        {toPersianDigits(totalPages)}
                        {" — "}
                        {toPersianDigits(totalRecords)} رکورد
                      </span>

                      <label className="flex items-center gap-2">
                        <span>تعداد در صفحه:</span>
                        <select
                          value={pageSize}
                          onChange={(event) => {
                            setPageSize(Number(event.target.value));
                            setCurrentPage(1);
                          }}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-sm outline-none focus:border-indigo-400"
                        >
                          <option value={10}>۱۰</option>
                          <option value={25}>۲۵</option>
                          <option value={50}>۵۰</option>
                          <option value={100}>۱۰۰</option>
                        </select>
                      </label>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setCurrentPage((page) => Math.max(1, page - 1))
                        }
                        disabled={currentPage <= 1 || loading}
                        className="rounded-lg border border-slate-200 px-3 py-2 text-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        قبلی
                      </button>

                      <span className="min-w-20 text-center text-sm text-slate-600">
                        صفحه {toPersianDigits(currentPage)}
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          setCurrentPage((page) =>
                            Math.min(totalPages, page + 1),
                          )
                        }
                        disabled={currentPage >= totalPages || loading}
                        className="rounded-lg border border-slate-200 px-3 py-2 text-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        بعدی
                      </button>
                    </div>
                  </section>
                )}
              </>
            )}
          </div>
        )}

        {/* ======================= تب دوم: جدول سامانه، نقش سامانه و دسترسی سامانه ======================= */}
        {activeTab === "systemRoles" && (
          <div>
            <section className="mb-6 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <Icon
                  name="search"
                  className="absolute right-3.5 top-3 size-4 text-slate-400"
                />

                <input
                  type="search"
                  value={catalogSearch}
                  onChange={(event) => setCatalogSearch(event.target.value)}
                  placeholder="جستجو در سامانه، نقش سامانه یا دسترسی..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-10 pl-4 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
                />
              </div>

              <div className="flex items-center gap-3">
                <select
                  value={catalogSystemFilter}
                  onChange={(event) =>
                    setCatalogSystemFilter(event.target.value)
                  }
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-indigo-400"
                  aria-label="فیلتر بر اساس سامانه"
                >
                  <option value="all">
                    همه سامانه‌ها ({systemCatalog.length})
                  </option>
                  {systemCatalog.map((system) => (
                    <option key={system.id} value={String(system.id)}>
                      {system.name}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => void fetchSystemCatalog()}
                  className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 transition hover:bg-slate-50"
                  title="به‌روزرسانی"
                >
                  <Icon name="refresh" className="size-4" />
                  <span>بروزرسانی</span>
                </button>
              </div>
            </section>

            {loadingCatalog ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-20 text-slate-400">
                <div className="mb-3 size-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
                <span className="text-sm">
                  در حال بارگذاری سامانه‌ها و نقش‌ها...
                </span>
              </div>
            ) : (
              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/60 px-5 py-4">
                  <div>
                    <h2 className="font-bold text-slate-800">
                      سامانه، نقش سامانه و دسترسی سامانه
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      تعداد ردیف‌ها:{" "}
                      {toPersianDigits(filteredSystemRoleRows.length)}
                    </p>
                  </div>
                </div>

                {filteredSystemRoleRows.length === 0 ? (
                  <div className="p-12 text-center text-sm text-slate-400">
                    موردی برای نمایش یافت نشد.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[700px] text-right text-sm">
                      <thead className="bg-slate-50 text-xs font-bold text-slate-600">
                        <tr>
                          <th className="w-16 border-b border-slate-200 px-5 py-4 text-center">
                            ردیف
                          </th>
                          <th className="w-56 border-b border-slate-200 px-5 py-4">
                            سامانه
                          </th>
                          <th className="w-64 border-b border-slate-200 px-5 py-4">
                            نقش سامانه
                          </th>
                          <th className="border-b border-slate-200 px-5 py-4">
                            دسترسی سامانه
                          </th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100">
                        {filteredSystemRoleRows.map((row, index) => (
                          <tr
                            key={row.id}
                            className="transition hover:bg-indigo-50/40"
                          >
                            <td className="px-5 py-4 text-center text-xs text-slate-400">
                              {toPersianDigits(index + 1)}
                            </td>

                            <td className="px-5 py-4 font-bold text-indigo-700">
                              <span className="inline-block rounded-lg bg-indigo-50 px-2.5 py-1 text-xs">
                                {row.systemName}
                              </span>
                            </td>

                            <td className="px-5 py-4 font-semibold text-slate-800">
                              {row.roleName}
                            </td>

                            <td className="px-5 py-4 leading-relaxed text-slate-600">
                              {row.access}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}
          </div>
        )}
      </main>

      {/* مودال‌ها */}
      <AddEditModal
        isOpen={isAddOpen}
        onClose={() => {
          setIsAddOpen(false);
          setEditingRecord(null);
        }}
        onSuccess={refreshAll}
        editData={editingRecord}
      />

      <ManageRoles
        isOpen={systemAccessOpen}
        onClose={() => setSystemAccessOpen(false)}
        onSuccess={refreshAll}
      />

      <ExcelUploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onSuccess={refreshAll}
      />

      <AccessDetailsModal
        record={selectedAccess}
        onClose={() => setSelectedAccess(null)}
      />
    </div>
  );
}
