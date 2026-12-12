"use client";

import { JsonForm } from "@/components/admin/actions";
import { inputCls } from "@/components/admin/inputs";

/** Gives one user unlimited sessions for a number of days. */
export function GrantPassForm({ userId }: { userId: string }) {
  return (
    <JsonForm
      url={`/api/admin/users/${userId}/pass`}
      submitLabel="grant pass"
      transform={(f) => ({ days: Number(f.days), note: String(f.note ?? "") })}
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="flex flex-col gap-1 text-[12px] text-subtle">
          days
          <input name="days" type="number" min={1} max={366} required defaultValue={7} className={inputCls} />
        </label>
        <label className="flex flex-col gap-1 text-[12px] text-subtle sm:col-span-2">
          note (why)
          <input name="note" type="text" maxLength={200} placeholder="e.g. refund for a failed session" className={inputCls} />
        </label>
      </div>
    </JsonForm>
  );
}
