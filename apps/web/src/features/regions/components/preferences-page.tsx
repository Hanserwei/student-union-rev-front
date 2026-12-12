import { Button } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  ChevronRight,
  CircleHelp,
  ExternalLink,
  Headphones,
  MapPin,
  Moon,
  Sun,
} from "lucide-react";
import type { ReactElement } from "react";
import { useCityCode } from "../../../lib/city";
import { safeHttps } from "../../../lib/links";
import { useTheme } from "../../../lib/theme";
import { AccountPanel, LogoutButton } from "../../identity";
import { MemberAssetCard } from "../../incentives";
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
  const row =
    "relative flex min-h-14 items-center justify-between gap-2 px-4 py-1.5 text-[15px] font-medium after:absolute after:inset-x-4 after:bottom-0 after:left-15 after:h-px after:bg-border/75 last:after:hidden focus-visible:-outline-offset-2";
  return (
    <div className="mx-auto grid max-w-2xl grid-cols-1 gap-5">
      <h1 className="text-xl font-semibold tracking-tight md:text-2xl">我的</h1>
      <AccountPanel>
        <MemberAssetCard />
      </AccountPanel>
      <section aria-label="浏览偏好与帮助" className="grid gap-2">
        <h2 className="px-2 text-sm font-semibold text-muted-foreground">浏览偏好与帮助</h2>
        <div className="overflow-hidden rounded-2xl bg-surface-subtle">
          <div className={row}>
            <span className="flex items-center gap-3">
              <MapPin
                aria-hidden
                className="size-8 rounded-full bg-primary-soft p-[7.5px] text-primary-soft-foreground"
              />
              当前城市
            </span>
            <CityPicker />
          </div>
          <div className={row}>
            <span className="flex items-center gap-3">
              <span
                aria-hidden
                className="grid size-8 place-items-center rounded-full bg-warning-soft text-warning-soft-foreground"
              >
                {dark ? <Moon size={17} /> : <Sun size={17} />}
              </span>
              外观
            </span>
            <Button
              variant="ghost"
              className="rounded-full px-2 text-muted-foreground"
              onClick={toggleTheme}
            >
              {dark ? "暗色 · 切换为亮色" : "亮色 · 切换为暗色"}
            </Button>
          </div>
          <Link to="/discover" search={{ tab: "faqs" }} className={`${row} active:bg-accent`}>
            <span className="flex items-center gap-3">
              <CircleHelp
                aria-hidden
                className="size-8 rounded-full bg-success-soft p-[7.5px] text-success-soft-foreground"
              />
              帮助与常见问答
            </span>
            <ChevronRight size={16} aria-hidden className="text-muted-foreground" />
          </Link>
          {support && (
            <a
              href={support}
              target="_blank"
              rel="noopener noreferrer"
              className={`${row} active:bg-accent`}
            >
              <span className="flex items-center gap-3">
                <Headphones
                  aria-hidden
                  className="size-8 rounded-full bg-primary-soft p-[7.5px] text-primary-soft-foreground"
                />
                联系本站客服
              </span>
              <ExternalLink size={16} aria-hidden className="text-muted-foreground" />
            </a>
          )}
        </div>
      </section>
      <LogoutButton />
    </div>
  );
}
