import type { programs } from "./programs.js";

type ProgramSlug = typeof programs[number]["slug"];
type FigureReference = {
  exerciseId: string;
  chapter: number;
  figure: string;
  bookPage: number;
  previewPage: number;
};

export const trainerReference = {
  isbn: "9780203852286",
  title: "Strength and Conditioning for Sports Performance",
  editors: ["Ian Jeffreys", "Jeremy Moody"],
  publisher: "Routledge",
  year: 2016,
  editionAvailable: "preview",
  evidence: "index-only",
  chapters: {
    strengthAndPower: { chapter: 11, bookPages: "230–260" },
    weightlifting: { chapter: 12, bookPages: "261–303" },
    plyometrics: { chapter: 13, bookPages: "304–340" },
    speedAndAgility: { chapter: 14, bookPages: "341–371" },
    cricket: { chapter: 24, bookPages: "564–579" },
  },
} as const;

export const trainerExerciseReferences = {
  "batsman-strength": [
    { exerciseId: "batsman-strength-side-plank", chapter: 10, figure: "10.5", bookPage: 226, previewPage: 18 },
    { exerciseId: "batsman-strength-back-squat", chapter: 12, figure: "12.1", bookPage: 262, previewPage: 19 },
    { exerciseId: "batsman-strength-front-squat", chapter: 12, figure: "12.7", bookPage: 272, previewPage: 19 },
    { exerciseId: "batsman-strength-overhead-squat", chapter: 12, figure: "12.8", bookPage: 273, previewPage: 19 },
  ],
  "batsman-speed-agility": [
    { exerciseId: "batsman-speed-agility-depth-jump", chapter: 13, figure: "13.10", bookPage: 324, previewPage: 20 },
    { exerciseId: "batsman-speed-agility-tuck-jump", chapter: 13, figure: "13.12", bookPage: 325, previewPage: 20 },
  ],
} as const satisfies Record<ProgramSlug, readonly FigureReference[]>;

export function trainerSourceContext(slug: ProgramSlug) {
  return {
    isbn: trainerReference.isbn,
    evidence: trainerReference.evidence,
    indexedExercises: trainerExerciseReferences[slug].length,
    workoutInstructionsAvailable: false,
  };
}
