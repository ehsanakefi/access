import { Icon } from "./Icon";

export interface RecordItem {
  id: number;
  name: string;
  initials?: string;
  unit: string;
  post: string;
  system: string;
  role: string;
  owner: string;
  active: boolean;
  access: string;
}

interface DataTableProps {
  records: RecordItem[];
  rowOffset?: number;
  onViewDetail: (record: RecordItem) => void;
  onEdit: (record: RecordItem) => void;
  onDelete: (id: number) => void;
}

export function DataTable({
  records,
  rowOffset = 0,
  onViewDetail,
  onEdit,
  onDelete,
}: DataTableProps) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
      <table className="w-full min-w-[1180px] text-right text-sm">
        <thead className="bg-slate-50/80 text-xs font-semibold text-slate-500">
          <tr>
            {[
              "ردیف",
              "نام و نام خانوادگی",
              "واحد سازمانی",
              "پست سازمانی",
              "سامانه",
              "نقش سامانه",
              "مالک داده",
              "سطح دسترسی",
              "وضعیت",
              "عملیات",
            ].map((heading) => (
              <th key={heading} className="whitespace-nowrap px-5 py-4">
                {heading}
              </th>
            ))}
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100">
          {records.length === 0 ? (
            <tr>
              <td colSpan={10} className="py-12 text-center text-slate-400">
                هیچ رکوردی یافت نشد.
              </td>
            </tr>
          ) : (
            records.map((record, index) => {
              const initials =
                record.initials ||
                (record.name
                  ? record.name
                      .trim()
                      .split(/\s+/)
                      .map((part) => part[0])
                      .join("")
                      .slice(0, 2)
                  : "کاربر");

              return (
                <tr key={record.id} className="transition hover:bg-slate-50/70">
                  <td className="px-5 py-4 text-slate-400">
                    {String(rowOffset + index + 1).replace(
                      /\d/g,
                      (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)],
                    )}
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <span className="grid size-9 place-items-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-700">
                        {initials}
                      </span>
                      <strong className="whitespace-nowrap font-semibold text-slate-800">
                        {record.name}
                      </strong>
                    </div>
                  </td>

                  <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                    {record.unit}
                  </td>

                  <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                    {record.post}
                  </td>

                  <td className="whitespace-nowrap px-5 py-4 font-medium text-slate-600">
                    {record.system}
                  </td>

                  <td className="px-5 py-4">
                    <span className="whitespace-nowrap rounded-lg bg-violet-50 px-2.5 py-1.5 text-xs font-medium text-violet-700">
                      {record.role}
                    </span>
                  </td>

                  <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                    {record.owner}
                  </td>

                  <td className="px-5 py-4">
                    <button
                      type="button"
                      onClick={() => onViewDetail(record)}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                    >
                      <Icon name="eye" className="size-4" />
                      مشاهده جزئیات
                    </button>
                  </td>

                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${
                        record.active
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      <i
                        className={`size-1.5 rounded-full ${
                          record.active ? "bg-emerald-500" : "bg-slate-400"
                        }`}
                      />
                      {record.active ? "فعال" : "غیرفعال"}
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => onEdit(record)}
                        className="icon-btn text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"
                        aria-label="ویرایش"
                        title="ویرایش"
                      >
                        <Icon name="edit" className="size-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (
                            window.confirm(
                              `آیا از حذف دسترسی ${record.name} اطمینان دارید؟`,
                            )
                          ) {
                            onDelete(record.id);
                          }
                        }}
                        className="icon-btn text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        aria-label="حذف"
                        title="حذف"
                      >
                        <Icon name="trash" className="size-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
