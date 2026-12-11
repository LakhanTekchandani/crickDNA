"use client";
import Image from "next/image";
import editorial from "../sections/Editorial.module.css";
import { ArrowUpRight } from "lucide-react";
import styles from "./Training.module.css";
import Link from "next/link";
import { programs } from "@/lib/training";

export function ProgramCards() {
  return (
    <div className={editorial.cards}>
      {programs.map((program) => (
        <Link
          onPointerMove={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            e.currentTarget.style.setProperty(
              "--spot",
              e.clientX - box.left + "px " + (e.clientY - box.top) + "px",
            );
          }}
          key={program.slug}
          href={`/training/${program.slug}`}
        >
          <Image
            src={
              program.slug === "batsman-strength"
                ? "/drive.webp"
                : "/player-3.webp"
            }
            alt=""
            fill
            sizes="(max-width:760px) 90vw,50vw"
          />
          <div>
            <h3>{program.name}</h3>
            <p className="my-4">{program.description}</p>
            <strong>Explore program ↗</strong>
          </div>
        </Link>
      ))}
    </div>
  );
}
export function Programs() {
  return (
    <div className={styles.catalog}>
      <ProgramCards />
      <div className="flex flex-wrap gap-6 font-bold underline underline-offset-4">
        <Link href="/dashboard">Sample dashboard ↗</Link>
        <Link href="/coach">Coach preview ↗</Link>
      </div>
      <div data-scroll="panel" className={styles.callout}>
        <div>
          <h3>Which program fits your game?</h3>
          <p>
            Take the free 3-minute assessment. This preview uses preset rules.
          </p>
        </div>
        <Link className={styles.primary} href="/assessment">
          Find my program <ArrowUpRight size={18} aria-hidden />
        </Link>
      </div>
    </div>
  );
}
