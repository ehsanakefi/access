"use client";

import { useEffect, useState, useMemo } from "react";
import { Icon } from "@/components/Icon";

interface SystemPermissionItem {
  id: number;
  title: string;
}

interface SystemRoleItem {
  id: number;
  name: string;
  accessLevel?: string;
}

interface SystemItem {
  id: number;
  name: string;
  dataOwner?: string;
  roles: SystemRoleItem[];
  permissions?: SystemPermissionItem[];
}

interface UserItem {
  id: number;
  fullName: string;
  unit: string;
  post: string;
}

interface SystemAccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

type Step = 1 | 2 | 3;

export default function SystemAccessModal({
  isOpen,
  onClose,
  onSuccess,
}: SystemAccessModalProps) {
  const [systems, setSystems] = useState<SystemItem[]>([]);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // گام فعال در منوبار (۱: سامانه، ۲: نقش سامانه، ۳: دسترسی و کاربر)
  const [activeStep, setActiveStep] = useState<Step>(1);

  // جستجو در لیست‌ها
  const [systemSearch, setSystemSearch] = useState("");
  const [roleSearch, setRoleSearch] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [permissionSearch, setPermissionSearch] = useState("");

  // انتخاب‌ها
  const [selectedSystem, setSelectedSystem] = useState<SystemItem | null>(null);
  const [selectedRole, setSelectedRole] = useState<SystemRoleItem | null>(null);
  const [isCreatingNewRole, setIsCreatingNewRole] = useState(false);
  const [newRoleInput, setNewRoleInput] = useState("");

  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);

  // متن دسترسی (تکست آزاد + انتخاب از لیست)
  const [accessLevel, setAccessLevel] = useState("");

  // بازنشانی و دریافت اطلاعات
  useEffect(() => {
    if (!isOpen) return;

    setErrorMsg(null);
    setActiveStep(1);
    setSelectedSystem(null);
    setSelectedRole(null);
    setIsCreatingNewRole(false);
    setNewRoleInput("");
    setSelectedUserId(null);
    setAccessLevel("");
    setSystemSearch("");
    setRoleSearch("");
    setUserSearch("");
    setPermissionSearch("");

    async function fetchData() {
      try {
        setLoadingData(true);
        const res = await fetch("/api/system-roles");
        const json = await res.json();
        if (json.success) {
          setSystems(json.data.systems || []);
          setUsers(json.data.users || []);
        } else {
          setErrorMsg(json.error || "خطا در واکشی داده‌ها");
        }
      } catch (err) {
        console.error(err);
        setErrorMsg("خطا در برقراری ارتباط با سرور");
      } finally {
        setLoadingData(false);
      }
    }

    void fetchData();
  }, [isOpen]);

  if (!isOpen) return null;

  // فیلترها
  const filteredSystems = systems.filter((s) =>
    (s.name + " " + (s.dataOwner || ""))
      .toLowerCase()
      .includes(systemSearch.trim().toLowerCase()),
  );

  const filteredRoles = (selectedSystem?.roles || []).filter((r) =>
    r.name.toLowerCase().includes(roleSearch.trim().toLowerCase()),
  );

  const filteredUsers = users.filter((u) =>
    (u.fullName + " " + (u.unit || "") + " " + (u.post || ""))
      .toLowerCase()
      .includes(userSearch.trim().toLowerCase()),
  );

  // دسترسی‌های تعریف‌شده برای سامانه جاری
  const systemPermissions = selectedSystem?.permissions || [];
  const filteredPermissions = systemPermissions.filter((p) =>
    p.title.toLowerCase().includes(permissionSearch.trim().toLowerCase()),
  );

  const finalRoleName = isCreatingNewRole
    ? newRoleInput.trim()
    : selectedRole?.name || "";

  // ارسال نهایی فرم
  const handleSubmit = async () => {
    setErrorMsg(null);

    if (!selectedSystem) {
      setErrorMsg("لطفاً سامانه را انتخاب کنید.");
      setActiveStep(1);
      return;
    }

    if (!finalRoleName) {
      setErrorMsg("لطفاً نقش را مشخص کنید.");
      setActiveStep(2);
      return;
    }

    if (!accessLevel.trim()) {
      setErrorMsg("لطفاً متن دسترسی را تایپ کرده یا از لیست انتخاب کنید.");
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch("/api/system-roles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemId: selectedSystem.id,
          roleId: selectedRole?.id || null,
          roleName: finalRoleName,
          userId: selectedUserId,
          accessLevel: accessLevel.trim(),
        }),
      });

      const resData = await res.json();

      if (!res.ok || !resData.success) {
        throw new Error(resData.error || "خطا در ثبت اطلاعات");
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || "خطایی رخ داد.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-3 sm:p-6">
      <div
        dir="rtl"
        className="flex flex-col w-full max-w-4xl max-h-[92vh] rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
      >
        {/* هدر مدال */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-lg bg-indigo-50 text-indigo-600">
              <Icon name="shield" className="size-4" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                مدیریت نقش سامانه و انتساب دسترسی
              </h2>
              <p className="text-xs text-slate-500">
                تعریف متن دسترسی برای نقش سامانه و اعطای اختیاری آن به پرسنل
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition"
          >
            ✕
          </button>
        </div>

        {/* منوبار ۳ مرحله‌ای */}
        <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-100/60 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveStep(1)}
            className={`flex items-center justify-center gap-2 py-3 px-2 border-b-2 transition ${
              activeStep === 1
                ? "border-indigo-600 bg-white text-indigo-600"
                : "border-transparent text-slate-600 hover:bg-white/50"
            }`}
          >
            <span className="grid size-5 place-items-center rounded-full bg-slate-200 text-[11px] text-slate-700">
              ۱
            </span>
            <span className="truncate">
              {selectedSystem ? selectedSystem.name : "۱. انتخاب سامانه"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => selectedSystem && setActiveStep(2)}
            disabled={!selectedSystem}
            className={`flex items-center justify-center gap-2 py-3 px-2 border-b-2 transition disabled:opacity-40 disabled:cursor-not-allowed ${
              activeStep === 2
                ? "border-indigo-600 bg-white text-indigo-600"
                : "border-transparent text-slate-600 hover:bg-white/50"
            }`}
          >
            <span className="grid size-5 place-items-center rounded-full bg-slate-200 text-[11px] text-slate-700">
              ۲
            </span>
            <span className="truncate">
              {finalRoleName ? finalRoleName : "۲. نقش سامانه"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => selectedSystem && finalRoleName && setActiveStep(3)}
            disabled={!selectedSystem || !finalRoleName}
            className={`flex items-center justify-center gap-2 py-3 px-2 border-b-2 transition disabled:opacity-40 disabled:cursor-not-allowed ${
              activeStep === 3
                ? "border-indigo-600 bg-white text-indigo-600"
                : "border-transparent text-slate-600 hover:bg-white/50"
            }`}
          >
            <span className="grid size-5 place-items-center rounded-full bg-slate-200 text-[11px] text-slate-700">
              ۳
            </span>
            <span className="truncate">۳. متن دسترسی و کاربر</span>
          </button>
        </div>

        {errorMsg && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-medium">
            {errorMsg}
          </div>
        )}

        {/* محتوای مراحل */}
        <div className="p-6 flex-1 overflow-y-auto">
          {loadingData ? (
            <div className="py-20 text-center text-sm text-slate-400">
              در حال دریافت داده‌ها...
            </div>
          ) : (
            <>
              {/* مرحله ۱: انتخاب سامانه */}
              {activeStep === 1 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-800">
                      سامانه مورد نظر را انتخاب کنید:
                    </span>
                    <span className="text-xs text-slate-400">
                      {filteredSystems.length} سامانه فعال
                    </span>
                  </div>

                  <input
                    type="search"
                    placeholder="جستجو در نام سامانه یا متولی اطلاعات..."
                    value={systemSearch}
                    onChange={(e) => setSystemSearch(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 focus:bg-white"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-[360px] overflow-y-auto p-1">
                    {filteredSystems.map((sys) => {
                      const isSelected = selectedSystem?.id === sys.id;
                      return (
                        <div
                          key={sys.id}
                          onClick={() => {
                            setSelectedSystem(sys);
                            setSelectedRole(null);
                            setIsCreatingNewRole(false);
                            setActiveStep(2);
                          }}
                          className={`cursor-pointer rounded-xl border p-3.5 transition flex flex-col justify-between hover:shadow-xs ${
                            isSelected
                              ? "border-indigo-600 bg-indigo-50/60 ring-2 ring-indigo-500/20"
                              : "border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50"
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between">
                              <h3 className="text-sm font-semibold text-slate-800">
                                {sys.name}
                              </h3>
                              <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">
                                {sys.roles?.length || 0} نقش
                              </span>
                            </div>
                            {sys.dataOwner && (
                              <p className="mt-1.5 text-xs text-slate-500 line-clamp-1">
                                متولی: {sys.dataOwner}
                              </p>
                            )}
                            {sys.permissions && sys.permissions.length > 0 && (
                              <p className="mt-1 text-[11px] text-indigo-600 font-medium">
                                {sys.permissions.length} دسترسی مشخص
                              </p>
                            )}
                          </div>
                          <div className="mt-3 text-left">
                            <span className="text-xs font-semibold text-indigo-600 inline-flex items-center gap-1">
                              انتخاب سامانه &larr;
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* مرحله ۲: انتخاب یا تعریف نقش سامانه */}
              {activeStep === 2 && selectedSystem && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs text-slate-400">
                        سامانه انتخاب‌شده:
                      </span>
                      <h3 className="text-sm font-bold text-indigo-700">
                        {selectedSystem.name}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveStep(1)}
                      className="text-xs text-slate-500 hover:text-indigo-600 underline"
                    >
                      تغییر سامانه
                    </button>
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="search"
                      placeholder="جستجو در نقش‌های این سامانه..."
                      value={roleSearch}
                      onChange={(e) => setRoleSearch(e.target.value)}
                      className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 focus:bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setIsCreatingNewRole(true);
                        setSelectedRole(null);
                        setAccessLevel("");
                      }}
                      className={`px-3 py-2 text-xs font-semibold rounded-xl border transition ${
                        isCreatingNewRole
                          ? "bg-indigo-600 text-white border-indigo-600"
                          : "bg-white text-indigo-600 border-indigo-200 hover:bg-indigo-50"
                      }`}
                    >
                      + تعریف نقش جدید
                    </button>
                  </div>

                  {isCreatingNewRole && (
                    <div className="p-3.5 rounded-xl border border-indigo-100 bg-indigo-50/50 space-y-2">
                      <label className="block text-xs font-semibold text-indigo-900">
                        عنوان نقش جدید برای سامانه {selectedSystem.name}:
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          autoFocus
                          placeholder="مثلاً: کارشناس وصول، بازرس منطقه..."
                          value={newRoleInput}
                          onChange={(e) => setNewRoleInput(e.target.value)}
                          className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm outline-none focus:border-indigo-500"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (newRoleInput.trim()) {
                              setActiveStep(3);
                            } else {
                              setErrorMsg("عنوان نقش نمی‌تواند خالی باشد.");
                            }
                          }}
                          className="px-4 py-1.5 rounded-lg bg-indigo-600 text-xs font-semibold text-white hover:bg-indigo-700"
                        >
                          ادامه &larr;
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2 max-h-[300px] overflow-y-auto">
                    <span className="block text-xs font-medium text-slate-500">
                      نقش‌های موجود در این سامانه:
                    </span>

                    {filteredRoles.length === 0 ? (
                      <div className="py-8 text-center text-xs text-slate-400 bg-slate-50 rounded-xl">
                        هیچ نقشی برای این سامانه یافت نشد. می‌توانید نقش جدید
                        تعریف کنید.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {filteredRoles.map((role) => {
                          const isSelected =
                            !isCreatingNewRole && selectedRole?.id === role.id;
                          return (
                            <div
                              key={role.id}
                              onClick={() => {
                                setIsCreatingNewRole(false);
                                setSelectedRole(role);
                                if (role.accessLevel) {
                                  setAccessLevel(role.accessLevel);
                                }
                                setActiveStep(3);
                              }}
                              className={`cursor-pointer rounded-xl border p-3 flex items-center justify-between transition ${
                                isSelected
                                  ? "border-indigo-600 bg-indigo-50 text-indigo-800 font-semibold shadow-xs"
                                  : "border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-700"
                              }`}
                            >
                              <div className="flex flex-col min-w-0 pr-1">
                                <span className="text-sm font-medium truncate">
                                  {role.name}
                                </span>
                                {role.accessLevel && (
                                  <span className="text-[11px] text-slate-400 truncate max-w-[220px]">
                                    دسترسی پیش‌فرض: {role.accessLevel}
                                  </span>
                                )}
                              </div>
                              <span className="text-xs text-indigo-600 font-semibold shrink-0">
                                انتخاب &larr;
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* مرحله ۳: تعیین متن دسترسی و کاربر */}
              {activeStep === 3 && (
                <div className="space-y-5">
                  {/* باکس مشخصات انتخاب‌شده */}
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex flex-wrap items-center justify-between text-xs gap-2">
                    <div>
                      <span className="text-slate-400">سامانه: </span>
                      <strong className="text-slate-700">
                        {selectedSystem?.name}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-400">نقش سامانه: </span>
                      <strong className="text-indigo-700">
                        {finalRoleName}
                      </strong>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveStep(2)}
                      className="text-indigo-600 underline text-xs"
                    >
                      تغییر نقش
                    </button>
                  </div>

                  {/* بخش دسترسی‌ها: کادر متنی + لیست انتخاب سریع از سامانه */}
                  <div className="rounded-xl border border-slate-200 p-4 bg-white space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-800">
                        متن تفکیک دسترسی (مجوزها) برای سامانه «
                        {selectedSystem?.name}»:
                      </label>
                      {selectedRole?.accessLevel && (
                        <span className="text-[10px] text-slate-400">
                          (دسترسی ذخیره‌شده قبلی لود شد)
                        </span>
                      )}
                    </div>

                    {/* کادر ورودی متن آزاد اپراتور */}
                    <textarea
                      rows={3}
                      value={accessLevel}
                      onChange={(e) => setAccessLevel(e.target.value)}
                      placeholder="متن دسترسی را بنویسید یا از لیست پایین انتخاب کنید (مثلاً: گروه بندي فرمها ◄ وارده ◄ چاپ مدرک اسکن شده)..."
                      className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none leading-relaxed"
                    />

                    {/* لیست دسترسی‌های موجود در این سامانه */}
                    {systemPermissions.length > 0 && (
                      <div className="mt-2 space-y-2 pt-2 border-t border-slate-100">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-slate-600">
                            انتخاب از دسترسی‌های موجود در سامانه «
                            {selectedSystem?.name}»:
                          </span>
                          {systemPermissions.length > 5 && (
                            <input
                              type="text"
                              placeholder="فیلتر در دسترسی‌ها..."
                              value={permissionSearch}
                              onChange={(e) =>
                                setPermissionSearch(e.target.value)
                              }
                              className="text-[10px] px-2 py-1 rounded-md border border-slate-200 bg-slate-50 w-36 outline-none"
                            />
                          )}
                        </div>

                        <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-1 bg-slate-50 rounded-lg border border-slate-100">
                          {filteredPermissions.map((perm) => {
                            const isMatch =
                              accessLevel.trim() === perm.title.trim();
                            return (
                              <button
                                key={perm.id}
                                type="button"
                                onClick={() => {
                                  // اگر کادر خالی بود یا دقیقاً برابر قبلی بود، جایگزین می‌کند
                                  // اگر دکمه را دوباره زد به انتهای متن اضافه می‌کند
                                  if (!accessLevel.trim() || isMatch) {
                                    setAccessLevel(perm.title);
                                  } else {
                                    setAccessLevel(
                                      (prev) => `${prev} \n ${perm.title}`,
                                    );
                                  }
                                }}
                                className={`text-[11px] text-right px-2.5 py-1.5 rounded-lg border transition-all ${
                                  isMatch
                                    ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                                    : "bg-white text-slate-700 border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/50"
                                }`}
                              >
                                {perm.title}
                              </button>
                            );
                          })}
                        </div>
                        <p className="text-[10px] text-slate-400">
                          با کلیک روی هر مورد، متن آن در کادر بالا می‌نشیند.
                          همچنین می‌توانید آن را به صورت دستی ویرایش کنید.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* انتساب اختیاری به پرسنل */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-700">
                        تخصیص به پرسنل خاص (اختیاری):
                      </label>
                      {selectedUserId && (
                        <button
                          type="button"
                          onClick={() => setSelectedUserId(null)}
                          className="text-xs text-rose-600 hover:underline"
                        >
                          صرفاً ثبت در نقش (بدون کاربر)
                        </button>
                      )}
                    </div>

                    <input
                      type="search"
                      placeholder="جستجوی نام یا واحد پرسنل..."
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                    />

                    <div className="max-h-[160px] overflow-y-auto space-y-1.5 p-1 border border-slate-100 rounded-xl bg-slate-50/50">
                      {filteredUsers.map((u) => {
                        const isUserSelected = selectedUserId === u.id;
                        return (
                          <div
                            key={u.id}
                            onClick={() => setSelectedUserId(u.id)}
                            className={`cursor-pointer rounded-lg p-2.5 flex items-center justify-between text-xs transition ${
                              isUserSelected
                                ? "bg-indigo-600 text-white font-medium shadow-xs"
                                : "bg-white hover:bg-slate-100 text-slate-700 border border-slate-200/60"
                            }`}
                          >
                            <span>
                              {u.fullName}{" "}
                              <span
                                className={`text-[11px] ${
                                  isUserSelected
                                    ? "text-indigo-100"
                                    : "text-slate-400"
                                }`}
                              >
                                ({u.unit || "بدون واحد"} -{" "}
                                {u.post || "بدون سمت"})
                              </span>
                            </span>
                            {isUserSelected && <span>✓ انتخاب‌شده</span>}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* فوتر دکمه‌ها */}
        <div className="flex items-center justify-between border-t border-slate-100 px-6 py-4 bg-slate-50/60">
          <div>
            {activeStep > 1 && (
              <button
                type="button"
                onClick={() =>
                  setActiveStep((s) => (s > 1 ? ((s - 1) as Step) : s))
                }
                className="text-xs font-semibold text-slate-600 hover:text-slate-900 px-3 py-1.5 rounded-lg border border-slate-200 bg-white"
              >
                &rarr; منوی قبل
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition"
            >
              انصراف
            </button>

            {activeStep < 3 ? (
              <button
                type="button"
                disabled={
                  (activeStep === 1 && !selectedSystem) ||
                  (activeStep === 2 && !finalRoleName)
                }
                onClick={() =>
                  setActiveStep((s) => (s < 3 ? ((s + 1) as Step) : s))
                }
                className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-40 transition"
              >
                منوی بعد &larr;
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting || !accessLevel.trim()}
                onClick={handleSubmit}
                className="rounded-xl bg-emerald-600 px-6 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50 transition"
              >
                {submitting ? "در حال ثبت..." : "ثبت و نهایی‌سازی"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
