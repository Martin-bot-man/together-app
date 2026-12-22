export type Pace = "Relaxed" | "Balanced" | "Active";
export type Preference = {
  guestId: string;
  maxBudget: number;
  pace: Pace;
  interests: string[];
};
export type Option = {
  id: string;
  title: string;
  cost: number;
  pace: Pace;
  interests: string[];
};
export type Decision = {
  preferences: Preference[];
  options: Option[];
  selectedId?: string;
};
export const interests = [
  "Food",
  "Nature",
  "Culture",
  "Nightlife",
  "Adventure",
  "Relaxation",
];
export function rankOptions(options: Option[], preferences: Preference[]) {
  return options
    .map((option) => {
      const fits = preferences.filter((p) => p.maxBudget >= option.cost);
      const score = preferences.length
        ? preferences.reduce((sum, p) => {
            const overlap = p.interests.length
              ? p.interests.filter((i) => option.interests.includes(i)).length /
                p.interests.length
              : 1;
            return (
              sum +
              (p.maxBudget >= option.cost ? 60 : 0) +
              (p.pace === option.pace ? 20 : 0) +
              overlap * 20
            );
          }, 0) / preferences.length
        : 0;
      return {
        option,
        fits: fits.length,
        total: preferences.length,
        score: Math.round(score),
      };
    })
    .sort(
      (a, b) =>
        b.fits - a.fits || b.score - a.score || a.option.cost - b.option.cost,
    );
}
