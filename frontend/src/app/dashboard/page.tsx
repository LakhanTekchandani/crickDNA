"use client";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { profiles } from "@/lib/sampleProfiles";
import { Counter } from "@/components/training/Counter";
import { PlayerProfile } from "@/components/training/PlayerProfile";
import { PlayerHistory } from "@/components/player/PlayerHistory";
import { LatestAssessment } from "@/components/player/LatestAssessment";
import { TrainingPage } from "@/components/training/TrainingPage";
import styles from "@/components/training/Training.module.css";
export default function Dashboard() {
  const [role, setRole] = useState("batter");
  const [match, setMatch] = useState(5);
  const player = profiles[role];
  const unit = role === "bowler" ? "wickets" : "runs";
  const peak = Math.max(1, ...player.form);
  const points = player.form.map((value, i) => [
    50 + i * 100,
    180 - (155 * value) / peak,
  ]);
  const path = "M" + points.map((point) => point.join(",")).join(" L");
  return (
    <TrainingPage title="Player dashboard" section="Dashboard">
      <PlayerProfile />
      <LatestAssessment />
      <PlayerHistory />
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
          <Link href="/training#training-access" className="underline">
            Continue to training{" "}
            <ArrowUpRight size={17} className="inline" aria-hidden />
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
            <svg aria-hidden viewBox="0 0 600 200" preserveAspectRatio="none">
              <defs>
                <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
                  <stop stopColor="#266c51" stopOpacity=".5" />
                  <stop offset="1" stopColor="#266c51" stopOpacity=".04" />
                </linearGradient>
              </defs>
              {[40, 90, 140, 190].map((y) => (
                <path
                  key={y}
                  d={"M0 " + y + "h600"}
                  stroke="#ccc"
                  strokeDasharray="5 6"
                />
              ))}
              <path fill="url(#fill)" d={path + " L550 200 H50 Z"} />
              <path d={path} stroke="#174735" strokeWidth="4" fill="none" />
              <path
                d={"M" + points[match][0] + " 0v200"}
                stroke="#982d2c"
                strokeDasharray="4 4"
              />
              {points.map(([x, y], i) => (
                <circle
                  key={x}
                  cx={x}
                  cy={y}
                  r={i === match ? 10 : 6}
                  fill={i === match ? "#a92b28" : "#164c3a"}
                  stroke="white"
                  strokeWidth="3"
                />
              ))}
            </svg>
            {player.form.map((score, i) => (
              <button
                key={i}
                aria-pressed={match === i}
                aria-label={`Match ${i + 1}, ${score} ${unit}`}
                onMouseEnter={() => setMatch(i)}
                onFocus={() => setMatch(i)}
                onClick={() => setMatch(i)}
              >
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
