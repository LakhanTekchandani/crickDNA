import type { ReactNode } from "react";
import Link from "next/link";
import { GooeyNav } from "@/components/navigation/GooeyNav";
import { Footer } from "@/components/footer/Footer";
import styles from "./Training.module.css";

export function TrainingPage({
  title,
  children,
  section,
}: {
  title: string;
  children: ReactNode;
  section?: "About" | "Contact" | "Login" | "Signup" | "Dashboard" | "Coach";
}) {
  return (
    <>
      <GooeyNav />
      <main className={styles.page}>
        {section !== "Login" && section !== "Signup" && (
          <header className={styles.masthead}>
            <nav aria-label="Breadcrumb" className={styles.crumb}>
              <Link href="/">Home</Link>
              <span aria-hidden="true">/</span>
              {section || title === "Training programs" ? (
                <span aria-current="page">{section ?? "Training"}</span>
              ) : (
                <Link href="/training">Training</Link>
              )}
            </nav>
            <h1>{title}</h1>
          </header>
        )}
        <div className={styles.body}>{children}</div>
      </main>
      <Footer />
    </>
  );
}
