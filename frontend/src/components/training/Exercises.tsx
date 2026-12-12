"use client";

import { useState } from "react";
import { useTrainingData } from "./useTrainingData";
import styles from "./Training.module.css";

const categories = ["All", "Warm-up", "Main workout", "Cool-down"] as const;
const difficulties = ["All", "Easy", "Medium", "Hard"] as const;
type Exercise = { id: string; name: string; category: string; difficulty: string };
type Program = { goal: string; description: string; focus: string; outcomes: string; exerciseCount: number };

export function ProgramDetails({ slug }: { slug: string }) {
  const details = useTrainingData<{ program: Program }>(`/api/programs/${slug}`);
  if (details.error) return <p role="alert">Could not load this program. <button className={styles.link} onClick={details.retry}>Retry</button></p>;
  if (!details.data) return <p role="status">Loading program details…</p>;

  const { program } = details.data;
  return (
    <>
      <h2 id="overview">{program.goal}</h2>
      <p>{program.description}</p>
      <h3 id="focus">Training focus</h3>
      <p>{program.focus}</p>
      <h3>What you’ll work on</h3>
      <p>{program.outcomes}</p>
      <h3 id="exercises">Exercise library</h3>
      <p>{program.exerciseCount} exercises</p>
      <Exercises slug={slug} />
    </>
  );
}

function Exercises({ slug }: { slug: string }) {
  const [category, setCategory] = useState("All");
  const [difficulty, setDifficulty] = useState("All");
  const [active, setActive] = useState("Warm-up");
  const filters = new URLSearchParams();
  if (category !== "All") filters.set("category", category);
  if (difficulty !== "All") filters.set("difficulty", difficulty);
  const query = filters.toString();
  const result = useTrainingData<{ exercises: Exercise[] }>(`/api/programs/${slug}/exercises${query ? "?" + query : ""}`);

  const exercises = result.data?.exercises;

  return (
    <>
      <div className="my-5 grid gap-4 sm:grid-cols-2">
        <label className="grid gap-2 font-semibold">
          Category
          <select value={category} onChange={event => {
            setCategory(event.target.value);
            setActive(event.target.value === "All" ? "Warm-up" : event.target.value);
          }} className="min-h-11 rounded border border-stone-400 bg-white p-2 text-stone-900">
            {categories.map(value => <option key={value}>{value}</option>)}
          </select>
        </label>
        <label className="grid gap-2 font-semibold">
          Difficulty
          <select value={difficulty} onChange={event => setDifficulty(event.target.value)} className="min-h-11 rounded border border-stone-400 bg-white p-2 text-stone-900">
            {difficulties.map(value => <option key={value}>{value}</option>)}
          </select>
        </label>
      </div>
      {result.error ? (
        <p role="alert">Could not load exercises. <button className={styles.link} onClick={result.retry}>Retry</button></p>
      ) : !exercises ? (
        <p role="status">Loading exercises…</p>
      ) : !exercises.length ? (
        <p role="status">No exercises match these filters.</p>
      ) : (
        <div className={styles.exercises}>
          {categories.slice(1).map((name, index) => {
            const entries = exercises.filter(exercise => exercise.category === name);
            if (!entries.length) return null;
            const expanded = name === active;
            return (
              <div key={name}>
                <button aria-expanded={expanded} aria-controls={`exercise-group-${index}`} onClick={() => setActive(expanded ? "" : name)}>
                  {name} ({entries.length}) <span aria-hidden>{expanded ? "−" : "+"}</span>
                </button>
                <ul id={`exercise-group-${index}`} hidden={!expanded}>
                  {entries.map(exercise => <li key={exercise.id}>{exercise.name} · {exercise.difficulty}</li>)}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
