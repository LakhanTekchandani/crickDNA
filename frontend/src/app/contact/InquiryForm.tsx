"use client";

import { useState } from "react";
import styles from "@/components/training/Training.module.css";

export function InquiryForm() {
  const [checked, setChecked] = useState(false);
  return (
    <form
      className={styles.inquiry}
      onInput={() => setChecked(false)}
      onSubmit={(event) => {
        event.preventDefault();
        setChecked(true);
      }}
    >
      <label className="sm:col-span-2">
        Topic
        <select className="p-3 font-normal" defaultValue="Training">
          <option>Training</option>
          <option>Club inquiry</option>
          <option>Account support</option>
        </select>
      </label>
      <label>
        Full name
        <input type="text" autoComplete="name" pattern=".*\S.*" required />
      </label>
      <label>
        Email address
        <input type="email" autoComplete="email" required />
      </label>
      <label className="sm:col-span-2">
        Message
        <textarea
          rows={4}
          required
          onInput={(event) => {
            const field = event.currentTarget;
            field.setCustomValidity(
              field.value.trim() ? "" : "Enter a message.",
            );
          }}
        />
      </label>
      <div className="sm:col-span-2">
        <button className={styles.primary} type="submit">
          Check inquiry ↗
        </button>
        <p role="status" className="empty:hidden mt-3">
          {checked &&
            "Your inquiry passed the form checks. It has not been sent."}
        </p>
      </div>
    </form>
  );
}
