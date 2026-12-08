"use client";
import type { SelectHTMLAttributes } from "react";

/** A <select> that submits its form as soon as the choice changes. */
export default function AutoSelect(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} onChange={(e) => e.currentTarget.form?.requestSubmit()} />;
}
