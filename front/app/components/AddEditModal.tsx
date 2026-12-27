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

interface SystemPermissionItem {
  id: number;
  title: string;
}

interface SystemRoleItem {
  id: number;
  name: string;
  accessLevel?: string;
}

interface SystemOption {
  id: number;
  name: string;
  dataOwner?: string | null;
  roles: SystemRoleItem[];
  permissions?: SystemPermissionItem[];
}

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

  const [systems, setSystems] = useState<SystemOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchingSystems, setFetchingSystems] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // وضعیت برای زمانی که کاربر می‌خواهد سامانه یا نقش جدید تایپ کند
  const [isCustomSystem, setIsCustomSystem] = useState(false);
  const [isCustomRole, setIsCustomRole] = useState(false);

  // واکشی لیست سامانه‌ها از بک‌اند
  useEffect(() => {
    if (!isOpen) return;

    const fetchSystemData = async () => {
      try {
        setFetchingSystems(true);
        const res = await fetch("/api/system-roles");
        const json = await res.json();

        // اصلاح این بخش مطابق ساختار API شما:
        if (json.success && json.data) {
          const list = Array.isArray(json.data)
            ? json.data
            : json.data.systems || [];
          setSystems(list);
        }
      } catch (err) {
        console.error("خطا در واکشی اطلاعات سامانه‌ها:", err);
      } finally {
        setFetchingSystems(false);
      }
    };

    fetchSystemData();
  }, [isOpen]);

  // مقداردهی اولیه در باز شدن مودال یا حالت ادیت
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
      // اگر سامانه‌ای در دیتابیس فعلی نبود، حالت سفارشی فعال شود
      setIsCustomSystem(false);
      setIsCustomRole(false);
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
      setIsCustomSystem(false);
      setIsCustomRole(false);
    }
    setError(null);
  }, [editData, isOpen]);

  if (!isOpen) return null;

  // سامانه انتخاب‌شده فعلی و نقش‌ها و مجوزهای آن
  const currentSystem = systems.find((s) => s.name === formData.system);
  const availableRoles = currentSystem?.roles || [];
  const availablePermissions = currentSystem?.permissions || [];

  // مدیریت انتخاب از دراپ‌داون سامانه
  const handleSelectSystem = (val: string) => {
    if (val === "__NEW__") {
      setIsCustomSystem(true);
      setFormData((prev) => ({ ...prev, system: "", role: "" }));
      return;
    }

    setIsCustomSystem(false);
    const matched = systems.find((s) => s.name === val);
    setFormData((prev) => ({
      ...prev,
      system: val,
      owner: matched?.dataOwner || prev.owner,
      role: "", // ریست کردن نقش هنگام تغییر سامانه
    }));
  };

  // مدیریت انتخاب از دراپ‌داون نقش
  const handleSelectRole = (val: string) => {
    if (val === "__NEW__") {
      setIsCustomRole(true);
      setFormData((prev) => ({ ...prev, role: "" }));
      return;
    }

    setIsCustomRole(false);
    const matchedRole = availableRoles.find((r) => r.name === val);
    setFormData((prev) => ({
      ...prev,
      role: val,
      // اگر نقش دسترسی پیش‌فرضی دارد و کادر دسترسی خالی است، پر شود
      access: prev.access || matchedRole?.accessLevel || "",
    }));
  };

  // افزودن متن مجوز به textarea
  const handleAddPermissionText = (permTitle: string) => {
    setFormData((prev) => {
      if (!prev.access.trim()) return { ...prev, access: permTitle };
      if (prev.access.includes(permTitle)) return prev;
      return { ...prev, access: `${prev.access}\n${permTitle}` };
    });
  };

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
      <div className="w-full max-w-2xl max-h-[92vh] flex flex-col rounded-2xl bg-white p-6 shadow-xl">
        {/* هدر */}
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
                اطلاعات نقش و پرسنل را از میان سامانه‌های موجود مدیریت کنید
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

        {/* بدنه فرم */}
        <form
          onSubmit={handleSubmit}
          className="mt-4 space-y-4 overflow-y-auto pl-1"
        >
          {error && (
            <div className="rounded-lg bg-rose-50 p-2.5 text-xs font-semibold text-rose-600">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* نام کاربر */}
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

            {/* واحد سازمانی */}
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

            {/* پست سازمانی */}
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

            {/* منوی بازشوی سامانه */}
            <div>
              <div className="flex items-center justify-between">
                <label className="field-label">سامانه *</label>
                {isCustomSystem && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsCustomSystem(false);
                      setFormData((p) => ({ ...p, system: "" }));
                    }}
                    className="text-[11px] text-indigo-600 hover:underline"
                  >
                    بازگشت به لیست منو
                  </button>
                )}
              </div>

              {!isCustomSystem ? (
                <select
                  required
                  className="field cursor-pointer bg-white"
                  value={formData.system}
                  onChange={(e) => handleSelectSystem(e.target.value)}
                  disabled={fetchingSystems}
                >
                  <option value="">
                    {fetchingSystems
                      ? "در حال دریافت لیست..."
                      : "-- انتخاب سامانه --"}
                  </option>
                  {systems.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                  <option value="__NEW__" className="font-bold text-indigo-600">
                    ➕ سامانه جدید (تایپ دستی)...
                  </option>
                </select>
              ) : (
                <input
                  required
                  autoFocus
                  className="field border-indigo-400 focus:ring-indigo-400"
                  placeholder="نام سامانه جدید را تایپ کنید..."
                  value={formData.system}
                  onChange={(e) =>
                    setFormData({ ...formData, system: e.target.value })
                  }
                />
              )}
            </div>

            {/* منوی بازشوی نقش */}
            <div>
              <div className="flex items-center justify-between">
                <label className="field-label">نقش سامانه *</label>
                {isCustomRole && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsCustomRole(false);
                      setFormData((p) => ({ ...p, role: "" }));
                    }}
                    className="text-[11px] text-indigo-600 hover:underline"
                  >
                    بازگشت به لیست نقش‌ها
                  </button>
                )}
              </div>

              {!isCustomRole && !isCustomSystem ? (
                <select
                  required
                  className="field cursor-pointer bg-white"
                  value={formData.role}
                  onChange={(e) => handleSelectRole(e.target.value)}
                  disabled={!formData.system}
                >
                  <option value="">
                    {!formData.system
                      ? "ابتدا سامانه را انتخاب کنید"
                      : "-- انتخاب نقش سامانه --"}
                  </option>
                  {availableRoles.map((r) => (
                    <option key={r.id} value={r.name}>
                      {r.name}
                    </option>
                  ))}
                  <option value="__NEW__" className="font-bold text-indigo-600">
                    ➕ نقش جدید (تایپ دستی)...
                  </option>
                </select>
              ) : (
                <input
                  required
                  autoFocus={isCustomRole}
                  className="field border-indigo-400 focus:ring-indigo-400"
                  placeholder="نام نقش را تایپ کنید..."
                  value={formData.role}
                  onChange={(e) =>
                    setFormData({ ...formData, role: e.target.value })
                  }
                />
              )}
            </div>

            {/* متولی داده */}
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

          {/* فیلد سطح دسترسی با پیشنهادهای کلیکی */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="field-label mb-0">
                سطح دسترسی (شرح و منوها)
              </label>
              <span className="text-[11px] text-slate-400">
                می‌توانید تایپ کنید یا از برچسب‌های زیر اضافه نمایید
              </span>
            </div>

            {/* نمایش برچسب‌های دسترسی‌های سامانه انتخابی */}
            {availablePermissions.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-dashed border-indigo-100 bg-indigo-50/50 p-2.5">
                <span className="text-[11px] font-semibold text-indigo-800">
                  دسترسی‌های تعریف‌شده این سامانه:
                </span>
                {availablePermissions.map((perm) => (
                  <button
                    key={perm.id}
                    type="button"
                    onClick={() => handleAddPermissionText(perm.title)}
                    className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-white px-2 py-1 text-xs text-indigo-800 transition hover:bg-indigo-600 hover:text-white shadow-xs"
                    title="کلیک برای درج در متن"
                  >
                    <span>+</span>
                    <span className="max-w-[280px] truncate">{perm.title}</span>
                  </button>
                ))}
              </div>
            )}

            <textarea
              rows={3}
              className="field resize-none leading-relaxed"
              placeholder="مثال: گروه بندی فرمها ◄ وارده ◄ چاپ مدرک اسکن شده"
              value={formData.access}
              onChange={(e) =>
                setFormData({ ...formData, access: e.target.value })
              }
            />
          </div>

          {/* چک‌باکس فعال بودن */}
          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="activeCheckbox"
              className="size-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
              checked={formData.active}
              onChange={(e) =>
                setFormData({ ...formData, active: e.target.checked })
              }
            />
            <label
              htmlFor="activeCheckbox"
              className="text-sm font-semibold text-slate-700 cursor-pointer select-none"
            >
              کاربر فعال است
            </label>
          </div>

          {/* دکمه‌ها */}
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
