import { createContext, useContext } from "react";
export const CityContext = createContext<string | null>(null);
export function useReviewCity(): string {
  const city = useContext(CityContext);
  if (!city) throw new Error("审核工作台缺少城市上下文。");
  return city;
}
