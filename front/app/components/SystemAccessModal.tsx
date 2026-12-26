"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Icon } from "./Icon";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
};

export default function SystemAccessModal({
  isOpen,
  onClose,
  onSuccess,
}: Props) {
  const [system, setSystem] = useState("");
  const [role, setRole] = useState("");
  const [access, setAccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSystem("");
      setRole("");
      setAccess("");
      setError(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/system-access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ system, role, access }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "خطا در ذخیره‌سازی اطلاعات");
      }

      onSuccess();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطای غیرمنتظره رخ داد");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg rounded-lg bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <h3 className="text-base font-bold text-slate-800">
            افزودن دسترسی سامانه
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="icon-btn text-slate-400 hover:bg-slate-100"
            aria-label="بستن"
          >
            <Icon name="close" className="size-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div className="rounded-lg bg-rose-50 p-2.5 text-xs text-rose-600">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="system-name" className="field-label">
              سامانه *
            </label>
            <input
              id="system-name"
              required
              className="field"
              value={system}
              onChange={(e) => setSystem(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="system-role" className="field-label">
              نقش سامانه *
            </label>
            <input
              id="system-role"
              required
              className="field"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="access-level" className="field-label">
              سطح دسترسی *
            </label>
            <textarea
              id="access-level"
              required
              rows={3}
              className="field resize-none"
              value={access}
              onChange={(e) => setAccess(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="secondary-btn"
              disabled={loading}
            >
              انصراف
            </button>
            <button type="submit" className="primary-btn" disabled={loading}>
              {loading ? "در حال ذخیره‌سازی..." : "ثبت دسترسی سامانه"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
