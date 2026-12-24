export type SortCase = [text: string, answer: string, why: string]

/** Whether every case has been put in the right place. */
export const sorted = (cases: SortCase[], answers: Record<number, string>) => cases.every(([, right], i) => answers[i] === right)
