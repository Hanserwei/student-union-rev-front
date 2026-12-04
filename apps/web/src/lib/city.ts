import { create } from "zustand";
import { persist } from "zustand/middleware";

interface CityState {
  cityCode: string | undefined;
}

const useCity = create<CityState>()(
  persist<CityState>(() => ({ cityCode: undefined }), { name: "su.web.city" }),
);

/** 空覆写交由服务端依据域名解析，城市投影本身保留在 Query 缓存中。 */
export function useCityCode(): string | undefined {
  return useCity((state) => state.cityCode);
}

export function setCityCode(cityCode: string | undefined): void {
  useCity.setState({ cityCode });
}

/** 会话守卫在 React 渲染前运行，读取与组件一致的城市覆写。 */
export function currentCityCode(): string | undefined {
  return useCity.getState().cityCode;
}
