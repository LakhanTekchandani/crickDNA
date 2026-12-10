"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { profiles } from "@/lib/sampleProfiles";
import { Counter } from "@/components/training/Counter";
import { TrainingPage } from "@/components/training/TrainingPage";
import styles from "@/components/training/Training.module.css";
export default function Dashboard() {
  const [role, setRole] = useState("batter");
  const [match, setMatch] = useState(5);
  const player = profiles[role];
  const unit = role === "bowler" ? "wickets" : "runs";
  return (
    <TrainingPage title="Player dashboard" section="Dashboard">
      <p className="mb-6">Preview with sample players and match data.</p>
      <div className={styles.flow}>
        <aside>
          <Image
            alt=""
            src={`/player-${Object.keys(profiles).indexOf(role)}.webp`}
            width={120}
            height={120}
            className="rounded-full"
          />
          <label className="grid gap-2">
            Sample player
            <select
              className="bg-white text-stone-900 p-3 rounded"
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                setMatch(5);
              }}
            >
              {Object.entries(profiles).map(([id, p]) => (
                <option key={id} value={id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <p>{player.role}</p>
          <Link href="/coach" className="underline">
            Try the coach preview ↗
          </Link>
        </aside>
        <section className={styles.sheet}>
          <h2>Last six matches</h2>
          <p aria-live="polite" className="my-4">
            Match {match + 1} ·{" "}
            <strong>
              {player.form[match]} {unit}
            </strong>
          </p>
          <div
            className={styles.chart}
            role="group"
            aria-label="Select a match"
          >
            {player.form.map((score, i) => (
              <button
                key={i}
                aria-pressed={match === i}
                aria-label={`Match ${i + 1}, ${score} ${unit}`}
                onClick={() => setMatch(i)}
              >
                {score}
                <span
                  style={{
                    height: (75 * score) / Math.max(...player.form) + "%",
                  }}
                />
                {i + 1}
              </button>
            ))}
          </div>
          <dl className={styles.profile + " mt-6"} key={role}>
            {player.stats.map((stat) => (
              <div key={stat.label}>
                <dt>{stat.label}</dt>
                <dd className="text-2xl font-bold">
                  <Counter value={stat.value} />
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </TrainingPage>
  );
}
