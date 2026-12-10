"use client";

import { motion, animate, useInView, useReducedMotion } from "framer-motion";
import Image from "next/image";
import React, { useState, useRef, useEffect } from "react";
import styles from "./Editorial.module.css";

interface PlayerProfile {
  name: string;
  role: string;
  avatar: string;
  stats: {
    label: string;
    value: string;
    sub: string;
  }[];
  form: number[];
  recentMatches: { opponent: string; performance: string; result: string }[];
}

const profiles: Record<string, PlayerProfile> = {
  batter: {
    name: "Arya Sharma",
    role: "Top-Order Aggressor",
    avatar: "AS",
    stats: [
      { label: "Strike Rate", value: "158.4", sub: "+12% vs Pace" },
      { label: "Batting Avg", value: "48.2", sub: "Last 10 Innings" },
      { label: "Control Index", value: "89%", sub: "Minimal Edge %" },
      { label: "Max Bat Speed", value: "144 km/h", sub: "99th Percentile" },
    ],
    form: [68, 42, 104, 18, 85, 74],
    recentMatches: [
      {
        opponent: "Vs Sydney Strikers",
        performance: "104 (52b)",
        result: "MOTM",
      },
      { opponent: "Vs London Knights", performance: "85 (41b)", result: "WON" },
      { opponent: "Vs Mumbai Titans", performance: "74 (38b)", result: "WON" },
    ],
  },
  bowler: {
    name: "Vikram Malhotra",
    role: "Express Seam Specialist",
    avatar: "VM",
    stats: [
      { label: "Avg Velocity", value: "146.2 km/h", sub: "Peak 151.8 km/h" },
      { label: "Economy Rate", value: "6.42", sub: "Death Overs 7.1" },
      { label: "Wickets / Match", value: "2.8", sub: "Strike Rate 14.2" },
      { label: "Seam Deviation", value: "3.4°", sub: "Both Directions" },
    ],
    form: [3, 2, 4, 1, 3, 2],
    recentMatches: [
      {
        opponent: "Vs Melbourne Stars",
        performance: "4/22 (4.0 ov)",
        result: "MOTM",
      },
      {
        opponent: "Vs Delhi Capitals",
        performance: "3/18 (4.0 ov)",
        result: "WON",
      },
      {
        opponent: "Vs Perth Scorchers",
        performance: "2/29 (4.0 ov)",
        result: "WON",
      },
    ],
  },
  allrounder: {
    name: "Karan Verma",
    role: "Pace All-Rounder",
    avatar: "KV",
    stats: [
      { label: "Impact Rating", value: "94.8", sub: "Top 1% Impact" },
      { label: "Runs / Innings", value: "38.6", sub: "SR 148.2" },
      { label: "Wickets Total", value: "34", sub: "Econ 7.2" },
      { label: "Fielding Efficiency", value: "96.2%", sub: "14 Direct Hits" },
    ],
    form: [54, 32, 71, 45, 88, 62],
    recentMatches: [
      {
        opponent: "Vs Brisbane Heat",
        performance: "71* (32b) & 2/24",
        result: "MOTM",
      },
      {
        opponent: "Vs Gujarat Kings",
        performance: "45 (22b) & 1/19",
        result: "WON",
      },
      {
        opponent: "Vs Auckland Aces",
        performance: "88 (44b) & 3/31",
        result: "MOTM",
      },
    ],
  },
};

function Counter({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const visible = useInView(ref, { once: true });
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!visible || reduced) return;
    const number = parseFloat(value);
    const digits = String(number).split(".")[1]?.length ?? 0;
    const suffix = value.slice(String(number).length);
    const animation = animate(0, number, {
      duration: 0.8,
      onUpdate: (n) => {
        if (ref.current) ref.current.textContent = n.toFixed(digits) + suffix;
      },
    });
    return () => animation.stop();
  }, [visible, reduced, value]);
  return <span ref={ref}>{value}</span>;
}

const roles = ["batter", "bowler", "allrounder"] as const;
export const PlayerPerformance: React.FC = () => {
  const [activeTab, setActiveTab] = useState<
    "batter" | "bowler" | "allrounder"
  >("batter");
  const profile = profiles[activeTab];

  return (
    <section id="performance" className={styles.scorebook}>
      <p className={styles.caption}>Sample player profiles</p>
      <h2 data-reveal="rise">The scorebook</h2>
      <div className={styles.tabs} aria-label="Choose a player profile">
        {roles.map((role, i) => (
          <button
            key={role}
            aria-pressed={role === activeTab}
            onClick={() => setActiveTab(role)}
          >
            {["Top-order batter", "Express pacer", "Pace all-rounder"][i]}
          </button>
        ))}
      </div>
      <div className={styles.spread}>
        <div className={styles.stack}>
          <motion.div
            key={activeTab}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.28}
            onDragEnd={(_, info) => {
              if (Math.abs(info.offset.x) > 40)
                setActiveTab(
                  roles[
                    (roles.indexOf(activeTab) + (info.offset.x < 0 ? 1 : 2)) % 3
                  ],
                );
            }}
          >
            <Image
              draggable={false}
              src={`/player-${roles.indexOf(activeTab)}.webp`}
              fill
              sizes="(max-width:760px) 80vw,36vw"
              alt=""
            />
          </motion.div>
        </div>
        <article key={activeTab} className={styles.record} aria-live="polite">
          <h3>{profile.name}</h3>
          <p>{profile.role}</p>
          <dl className={styles.figures}>
            {profile.stats.map((stat) => (
              <div key={stat.label}>
                <dt>{stat.label}</dt>
                <dd>
                  <Counter value={stat.value} />
                </dd>
                <small>{stat.sub}</small>
              </div>
            ))}
          </dl>
          <p>
            Last six matches · {activeTab === "bowler" ? "wickets" : "runs"}:{" "}
            {profile.form.join(" / ")}
          </p>
          <table className={styles.table}>
            <caption>Recent matches</caption>
            <thead>
              <tr>
                <th>Opponent</th>
                <th>Figures</th>
                <th>Result</th>
              </tr>
            </thead>
            <tbody>
              {profile.recentMatches.map((match) => (
                <tr key={match.opponent}>
                  <td>{match.opponent.replace(/^Vs /, "")}</td>
                  <td>{match.performance}</td>
                  <td>{match.result}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </article>
      </div>
    </section>
  );
};
