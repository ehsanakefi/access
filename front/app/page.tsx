"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { DataTable, RecordItem } from "@/components/DataTable";
import AddEditModal from "@/components/AddEditModal";
import ExcelUploadModal from "@/components/ExcelUploadModal";
import { AccessDetailsModal } from "@/components/AccessDetailsModal";
import SystemAccessModal from "./components/SystemAccessModal";

interface RecordsApiResponse {
  success: boolean;
  data?: RecordItem[];
  error?: string;
  pagination?: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

function toPersianDigits(value: number | string) {
  return String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);
}

export default function DashboardPage() {
  const [records, setRecords] = useState<RecordItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [systemFilter, setSystemFilter] = useState("all");

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalRecords, setTotalRecords] = useState(0);

  const [systemAccessOpen, setSystemAccessOpen] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [selectedAccess, setSelectedAccess] = useState<RecordItem | null>(null);
  const [editingRecord, setEditingRecord] = useState<RecordItem | null>(null);

  const totalPages = Math.ceil(totalRecords / pageSize);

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

  useEffect(() => {
    void fetchRecords(currentPage, pageSize, search, systemFilter);
  }, [currentPage, pageSize, search, systemFilter, fetchRecords]);

  // این فیلتر فقط روی رکوردهای صفحهٔ دریافت‌شده از سرور اعمال می‌شود.
  const filteredRecords = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase();

    return records.filter((record) => {
      const matchesSearch =
        !normalizedSearch ||
        [
          record.name,
          record.unit,
          record.role,
          record.system,
          record.post,
          record.owner,
          record.access,
        ].some((value) =>
          value?.toLocaleLowerCase().includes(normalizedSearch),
        );

      const matchesSystem =
        systemFilter === "all" || record.system === systemFilter;

      return matchesSearch && matchesSystem;
    });
  }, [records, search, systemFilter]);

  // فهرست سامانه‌ها از داده‌های همین صفحه ساخته می‌شود.
  const systemsList = useMemo(() => {
    return Array.from(
      new Set(records.map((record) => record.system).filter(Boolean)),
    );
  }, [records]);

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

      // اگر آخرین رکورد صفحه حذف شده و صفحه خالی می‌شود،
      // یک صفحه عقب می‌رویم؛ وگرنه همین صفحه دوباره بارگیری می‌شود.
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

  const refreshRecords = () => {
    void fetchRecords(currentPage, pageSize, search, systemFilter);
  };

  return (
    <div dir="rtl" className="min-h-screen bg-slate-50 text-slate-800">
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
                پایش و کنترل مجوزهای پرسنل در سامانه‌های سازمانی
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
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8">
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
                      setCurrentPage((page) => Math.min(totalPages, page + 1))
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
      </main>

      <AddEditModal
        isOpen={isAddOpen}
        onClose={() => {
          setIsAddOpen(false);
          setEditingRecord(null);
        }}
        onSuccess={refreshRecords}
        editData={editingRecord}
      />

      <SystemAccessModal
        isOpen={systemAccessOpen}
        onClose={() => setSystemAccessOpen(false)}
        onSuccess={refreshRecords}
      />

      <ExcelUploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onSuccess={refreshRecords}
      />

      <AccessDetailsModal
        record={selectedAccess}
        onClose={() => setSelectedAccess(null)}
      />
    </div>
  );
}
