import styles from "./Editorial.module.css";

export function MatchIntelligence() {
  return (
    <section id="match" className={styles.paper}>
      <div className={styles.notes}>
        <h2>Read the over.</h2>
        <p>In this practice example a batter starts with three dot balls, then finds a single. Revisit those first three deliveries. Was there a gap for a quick run?</p>
      </div>
      <div className={styles.match}>
        <strong aria-label="Six runs in the over">6 runs</strong>
        <p aria-label="Dot, dot, dot, one, four, one">0　0　0　1　4　1</p>
        <span>Example over · batting review</span>
      </div>
    </section>
  );
}
