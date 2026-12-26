"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
};

export default function ExcelUploadModal({
  isOpen,
  onClose,
  onSuccess,
}: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleUpload = async () => {
    if (!file) {
      setError("لطفاً ابتدا یک فایل اکسل انتخاب کنید.");
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/import-excel", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "خطا در بارگذاری فایل");
      }

      setFile(null);
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || "خطای غیرمنتظره رخ داده است");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <div className="grid size-9 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
              <Icon name="upload" className="size-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800">
                بارگذاری فایل اکسل ماتریس دسترسی
              </h3>
              <p className="text-xs text-slate-500">
                فایل اکسل با ستون‌های استاندارد انتخاب کنید
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="icon-btn text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <Icon name="close" className="size-5" />
          </button>
        </div>

        <div className="my-6">
          <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50 p-6 text-center transition hover:border-indigo-400 hover:bg-indigo-50/20 cursor-pointer">
            <Icon name="file" className="mb-2 size-10 text-slate-400" />
            <span className="text-sm font-semibold text-slate-700">
              {file ? file.name : "کلیک کنید یا فایل را به اینجا بکشید"}
            </span>
            <span className="mt-1 text-xs text-slate-400">
              فرمت‌های مجاز: xlsx, xls
            </span>
            <input
              type="file"
              accept=".xlsx, .xls"
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.[0]) {
                  setFile(e.target.files[0]);
                  setError(null);
                }
              }}
            />
          </label>

          {error && (
            <p className="mt-3 rounded-lg bg-rose-50 p-2.5 text-center text-xs font-medium text-rose-600">
              {error}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="secondary-btn"
            disabled={loading}
          >
            انصراف
          </button>
          <button
            type="button"
            onClick={handleUpload}
            className="primary-btn bg-emerald-600 hover:bg-emerald-700"
            disabled={loading}
          >
            {loading ? "در حال پردازش و ثبت..." : "آپلود و ذخیره در سیستم"}
          </button>
        </div>
      </div>
    </div>
  );
}
