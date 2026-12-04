import { Button } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  ChevronRight,
  CircleHelp,
  ExternalLink,
  Headphones,
  LockKeyhole,
  MapPin,
  Moon,
  Sun,
} from "lucide-react";
import type { ReactElement } from "react";
import { useCityCode } from "../../../lib/city";
import { safeHttps } from "../../../lib/links";
import { useTheme } from "../../../lib/theme";
import { regionsOptions } from "../api/regions";
import { CityPicker } from "./city-picker";

export function PreferencesPage(): ReactElement {
  const region = useQuery(regionsOptions(useCityCode()));
  const support = safeHttps(
    region.data?.currentCity?.supportContactUrl ??
      region.data?.cities?.find((city) => city.current)?.supportContactUrl,
  );
  const { theme, toggleTheme } = useTheme();
  const dark = theme === "dark";
  const row = "flex min-h-14 items-center justify-between gap-2 px-4 py-2 text-sm";
  return (
    <div className="mx-auto grid max-w-2xl gap-4">
      <h1 className="text-xl font-semibold tracking-tight md:text-2xl">我的</h1>
      <section className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent text-primary">
          <LockKeyhole size={20} aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-base font-semibold">会员服务</h2>
          <p className="mt-1 text-sm text-muted-foreground">会员账号、收藏与积分功能即将开放</p>
        </div>
      </section>
      <section
        aria-label="浏览偏好与帮助"
        className="divide-y divide-border rounded-xl border border-border bg-card"
      >
        <div className={row}>
          <span className="flex items-center gap-3">
            <MapPin size={17} />
            当前城市
          </span>
          <CityPicker />
        </div>
        <div className={row}>
          <span className="flex items-center gap-3">
            {dark ? <Moon size={17} /> : <Sun size={17} />}外观
          </span>
          <Button variant="ghost" onClick={toggleTheme}>
            {dark ? "暗色 · 切换为亮色" : "亮色 · 切换为暗色"}
          </Button>
        </div>
        <Link to="/discover" search={{ tab: "faqs" }} className={`${row} active:bg-accent`}>
          <span className="flex items-center gap-3">
            <CircleHelp size={17} />
            帮助与常见问答
          </span>
          <ChevronRight size={16} />
        </Link>
        {support && (
          <a
            href={support}
            target="_blank"
            rel="noopener noreferrer"
            className={`${row} active:bg-accent`}
          >
            <span className="flex items-center gap-3">
              <Headphones size={17} />
              联系本站客服
            </span>
            <ExternalLink size={16} />
          </a>
        )}
      </section>
    </div>
  );
}
