"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import React, { useState } from "react";
import styles from "./Editorial.module.css";

import {Counter} from "../training/Counter";
import {profiles} from "@/lib/sampleProfiles";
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
