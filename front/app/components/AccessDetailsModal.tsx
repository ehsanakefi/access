"use client";

import { Icon } from "./Icon";
import { RecordItem } from "./DataTable";

interface AccessDetailsModalProps {
  record: RecordItem | null;
  onClose: () => void;
}

export function AccessDetailsModal({
  record,
  onClose,
}: AccessDetailsModalProps) {
  if (!record) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl animate-in fade-in zoom-in-95 duration-200">
        {/* هدر مودال */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
              <Icon name="shield" className="size-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                جزئیات دسترسی پرسنل
              </h3>
              <p className="text-xs text-slate-500">{record.name}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="icon-btn text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="بستن"
          >
            <Icon name="close" className="size-5" />
          </button>
        </div>

        {/* محتوای جزئیات */}
        <div className="mt-5 space-y-4 text-sm">
          <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-xs">
            <div>
              <span className="text-slate-400 block mb-1">واحد سازمانی:</span>
              <strong className="text-slate-700">{record.unit}</strong>
            </div>
            <div>
              <span className="text-slate-400 block mb-1">پست سازمانی:</span>
              <strong className="text-slate-700">
                {record.post || "تعریف‌نشده"}
              </strong>
            </div>
            <div>
              <span className="text-slate-400 block mb-1">سامانه:</span>
              <strong className="text-indigo-600">{record.system}</strong>
            </div>
            <div>
              <span className="text-slate-400 block mb-1">مالک داده:</span>
              <strong className="text-slate-700">{record.owner}</strong>
            </div>
          </div>

          <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-4">
            <div className="mb-2 flex items-center gap-2">
              <span className="font-semibold text-indigo-900 text-xs">
                نقش در سامانه:
              </span>
              <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-xs font-bold text-indigo-700">
                {record.role}
              </span>
            </div>
            <div className="mt-3">
              <span className="block text-xs font-semibold text-slate-500 mb-1">
                شرح سطح دسترسی:
              </span>
              <p className="leading-6 text-slate-700 whitespace-pre-wrap text-xs">
                {record.access || "سطح دسترسی خاصی ثبت نشده است."}
              </p>
            </div>
          </div>
        </div>

        {/* دکمه پایین */}
        <div className="mt-6 flex justify-end border-t border-slate-100 pt-4">
          <button onClick={onClose} className="primary-btn px-6 text-xs">
            متوجه شدم
          </button>
        </div>
      </div>
    </div>
  );
}
