"use client";
import type { ButtonHTMLAttributes, ReactNode } from "react";

/**
 * The publish / save / archive choice is written into a hidden "intent" field right when a button is clicked,
 * so it reaches the server whatever the browser does with a submit button's own name/value.
 */
function setIntent(form: HTMLFormElement | null, intent: string) {
  if (!form) return;
  let el = form.querySelector<HTMLInputElement>('input[type="hidden"][data-intent]');
  if (!el) { el = document.createElement("input"); el.type = "hidden"; el.name = "intent"; el.setAttribute("data-intent", "1"); form.appendChild(el); }
  el.value = intent;
}

export function IntentButton({ intent, onClick, ...rest }: { intent: string } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="submit" {...rest} onClick={(e) => { setIntent(e.currentTarget.form, intent); onClick?.(e); }} />;
}

/** Header checkbox that ticks / unticks every row checkbox named `ids` in the same form. */
export function SelectAll() {
  return (
    <input type="checkbox" aria-label="Select all" className="h-4 w-4 accent-[rgb(var(--brand))]"
      onChange={(e) => {
        const form = e.currentTarget.form;
        form?.querySelectorAll<HTMLInputElement>('input[name="ids"]').forEach((c) => { c.checked = e.currentTarget.checked; });
      }} />
  );
}

/** Submit button that asks for confirmation first. */
export function ConfirmButton({ children, message, value, className }: { children: ReactNode; message: string; name?: string; value: string; className?: string }) {
  return <button type="submit" className={className} onClick={(e) => { if (!confirm(message)) e.preventDefault(); else setIntent(e.currentTarget.form, value); }}>{children}</button>;
}
