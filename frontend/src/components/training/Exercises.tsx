"use client";
import { useState } from "react";
import styles from "./Training.module.css";
export function Exercises({ groups }: { groups: string[][] }) {
  const [active, setActive] = useState(0);
  return (
    <div className={styles.exercises}>
      {["Warm-up", "Main workout", "Cool-down"].map((name, index) => (
        <div key={name}>
          <button
            aria-expanded={active === index}
            aria-controls={"exercises-" + index}
            onClick={() => setActive(active === index ? -1 : index)}
          >
            {name}
            <span aria-hidden>{active === index ? "−" : "+"}</span>
          </button>
          <ul id={"exercises-" + index} hidden={active !== index}>
            {groups[index].map((exercise) => (
              <li key={exercise}>{exercise}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
