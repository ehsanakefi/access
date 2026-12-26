"use client";

import { useEffect, useState } from "react";
import { Icon } from "./Icon";
import { RecordItem } from "./DataTable";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  editData?: RecordItem | null;
};

export default function AddEditModal({
  isOpen,
  onClose,
  onSuccess,
  editData,
}: Props) {
  const [formData, setFormData] = useState({
    name: "",
    unit: "",
    post: "",
    system: "",
    role: "",
    owner: "",
    access: "",
    active: true,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (editData) {
      setFormData({
        name: editData.name || "",
        unit: editData.unit || "",
        post: editData.post || "",
        system: editData.system || "",
        role: editData.role || "",
        owner: editData.owner || "",
        access: editData.access || "",
        active: editData.active ?? true,
      });
    } else {
      setFormData({
        name: "",
        unit: "",
        post: "",
        system: "",
        role: "",
        owner: "",
        access: "",
        active: true,
      });
    }
  }, [editData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);

      const url = "/api/records";
      const method = editData ? "PUT" : "POST";
      const body = editData ? { id: editData.id, ...formData } : formData;

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "خطا در ذخیره‌سازی اطلاعات");
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || "خطای غیرمنتظره رخ داد");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="rtl fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <div className="grid size-9 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
              <Icon name="plus" className="size-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800">
                {editData ? "ویرایش دسترسی کاربر" : "تعریف دسترسی جدید"}
              </h3>
              <p className="text-xs text-slate-500">
                اطلاعات نقش و پرسنل را مدیریت کنید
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

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div className="rounded-lg bg-rose-50 p-2.5 text-xs font-semibold text-rose-600">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label">نام و نام خانوادگی *</label>
              <input
                required
                className="field"
                placeholder="مثال: علیرضا محمدی"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
              />
            </div>
            <div>
              <label className="field-label">واحد سازمانی *</label>
              <input
                required
                className="field"
                placeholder="مثال: فناوری اطلاعات"
                value={formData.unit}
                onChange={(e) =>
                  setFormData({ ...formData, unit: e.target.value })
                }
              />
            </div>
            <div>
              <label className="field-label">پست سازمانی</label>
              <input
                className="field"
                placeholder="مثال: کارشناس ارشد سیستم‌ها"
                value={formData.post}
                onChange={(e) =>
                  setFormData({ ...formData, post: e.target.value })
                }
              />
            </div>
            <div>
              <label className="field-label">سامانه *</label>
              <input
                required
                className="field"
                placeholder="مثال: سامانه جامع منابع انسانی"
                value={formData.system}
                onChange={(e) =>
                  setFormData({ ...formData, system: e.target.value })
                }
              />
            </div>
            <div>
              <label className="field-label">نقش سامانه *</label>
              <input
                required
                className="field"
                placeholder="مثال: مدیر سیستم / راهبر"
                value={formData.role}
                onChange={(e) =>
                  setFormData({ ...formData, role: e.target.value })
                }
              />
            </div>
            <div>
              <label className="field-label">مالک داده (تأییدکننده)</label>
              <input
                className="field"
                placeholder="مثال: حراست / فناوری اطلاعات"
                value={formData.owner}
                onChange={(e) =>
                  setFormData({ ...formData, owner: e.target.value })
                }
              />
            </div>
          </div>

          <div>
            <label className="field-label">سطح دسترسی (شرح و منوها)</label>
            <textarea
              rows={3}
              className="field resize-none"
              placeholder="مثال: دسترسی کامل به منوهای تنظیمات و گزارشات"
              value={formData.access}
              onChange={(e) =>
                setFormData({ ...formData, access: e.target.value })
              }
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="activeCheckbox"
              className="size-4 rounded text-indigo-600 focus:ring-indigo-500"
              checked={formData.active}
              onChange={(e) =>
                setFormData({ ...formData, active: e.target.checked })
              }
            />
            <label
              htmlFor="activeCheckbox"
              className="text-sm font-semibold text-slate-700 cursor-pointer"
            >
              کاربر فعال است
            </label>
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
            <button type="submit" className="primary-btn" disabled={loading}>
              {loading
                ? "در حال ذخیره‌سازی..."
                : editData
                  ? "ویرایش اطلاعات"
                  : "ثبت دسترسی"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
