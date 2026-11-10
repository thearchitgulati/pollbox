"use client";
import { useState } from "react";
import { FULL_SCOPE, GRANULAR_SCOPES } from "@/lib/scopes";

/** Choose "full access" or individual permissions. Emits a hidden input (`name`) holding the space-separated scopes. */
export function ScopePicker({ name, initial, onChange }: { name?: string; initial?: string[]; onChange?: (scopes: string[]) => void }) {
  const startFull = !initial?.length || initial.includes(FULL_SCOPE);
  const [full, setFull] = useState(startFull);
  const [picked, setPicked] = useState<string[]>(startFull ? GRANULAR_SCOPES.map((s) => s.id) : initial!);

  const scopes = full ? [FULL_SCOPE] : picked;
  const update = (nextFull: boolean, nextPicked: string[]) => {
    setFull(nextFull);
    setPicked(nextPicked);
    onChange?.(nextFull ? [FULL_SCOPE] : nextPicked);
  };

  return (
    <fieldset className="space-y-2 text-sm">
      {name && <input type="hidden" name={name} value={scopes.join(" ")} />}
      <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${full ? "border-brand bg-brand-soft" : "border-line"}`}>
        <input type="radio" className="mt-1 accent-[#4f46e5]" checked={full} onChange={() => update(true, picked)} />
        <span><span className="font-medium">Full access</span><span className="block text-xs text-muted">Every feature, including ones added later (<code>{FULL_SCOPE}</code>)</span></span>
      </label>
      <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${!full ? "border-brand bg-brand-soft" : "border-line"}`}>
        <input type="radio" className="mt-1 accent-[#4f46e5]" checked={!full} onChange={() => update(false, picked)} />
        <span className="flex-1">
          <span className="font-medium">Choose permissions</span>
          {!full && (
            <span className="mt-2 block space-y-1.5">
              {GRANULAR_SCOPES.map((s) => (
                <span key={s.id} className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    className="mt-0.5 accent-[#4f46e5]"
                    checked={picked.includes(s.id)}
                    onChange={(e) => update(false, e.target.checked ? [...picked, s.id] : picked.filter((x) => x !== s.id))}
                  />
                  <span>{s.label}<span className="block text-xs text-muted">{s.tools}</span></span>
                </span>
              ))}
            </span>
          )}
        </span>
      </label>
      {!full && picked.length === 0 && <p className="text-xs text-rose-600">Select at least one permission.</p>}
    </fieldset>
  );
}
