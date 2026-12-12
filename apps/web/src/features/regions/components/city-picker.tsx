import {
  Button,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
  DrawerTrigger,
  Skeleton,
} from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { Check, ChevronDown, MapPin, X } from "lucide-react";
import { type ReactElement, useState } from "react";
import { setCityCode, useCityCode } from "../../../lib/city";
import { QueryError } from "../../../lib/query-error";
import { regionsOptions } from "../api/regions";

export function CityPicker(): ReactElement {
  const city = useCityCode();
  const regions = useQuery(regionsOptions(city));
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const name =
    regions.data?.currentCity?.name ??
    regions.data?.cities?.find((item) => item.current)?.name ??
    city ??
    "选择城市";
  async function choose(next: string | undefined): Promise<void> {
    if (next !== city) {
      if (location.pathname === "/") {
        // 行政区 ID 属于当前城市，先从 URL 移除，再以新城市快照发起请求。
        await navigate({
          to: "/",
          search: (previous) => ({ ...previous, districtId: undefined, page: 0 }),
          replace: true,
        });
      }
      setCityCode(next);
    }
    setOpen(false);
  }
  const choices = [
    { cityCode: undefined, name: "跟随默认域名" },
    ...(regions.data?.cities ?? []).filter((item) => item.cityCode && item.name),
  ];
  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger
        render={
          <Button
            variant="ghost"
            className="max-w-[34vw] justify-self-start gap-1 rounded-full bg-surface-subtle px-2.5 font-semibold md:max-w-40 md:px-3.5"
          />
        }
        aria-label={`切换城市，当前${name}`}
      >
        <MapPin size={16} className="shrink-0 text-primary" aria-hidden="true" />
        <span className="min-w-0 truncate">{name}</span>
        <ChevronDown size={14} className="shrink-0 text-muted-foreground" aria-hidden />
      </DrawerTrigger>
      <DrawerContent className="mx-auto max-w-2xl">
        <div className="mx-auto grid w-full max-w-xl grid-cols-1 gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <DrawerTitle className="text-lg font-semibold">切换城市</DrawerTitle>
              <DrawerDescription className="mt-1 text-sm text-muted-foreground">
                按城市浏览档案、专区与动态。
              </DrawerDescription>
            </div>
            <DrawerClose aria-label="关闭城市选择" render={<Button variant="ghost" size="icon" />}>
              <X size={18} aria-hidden />
            </DrawerClose>
          </div>
          {regions.isPending && <Skeleton className="h-11 w-full" />}
          {regions.isError && (
            <QueryError error={regions.error} retry={() => void regions.refetch()} />
          )}
          <div className="grid grid-cols-1 gap-2 rounded-2xl bg-surface-subtle p-1.5">
            {choices.map((item) => (
              <button
                key={item.cityCode ?? "domain"}
                type="button"
                aria-pressed={city === item.cityCode}
                className="flex min-h-11 min-w-11 items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-muted active:bg-accent aria-pressed:bg-primary-soft aria-pressed:font-semibold aria-pressed:text-primary-soft-foreground motion-safe:transition-[background-color,scale] motion-safe:active:scale-[0.98]"
                onClick={() => void choose(item.cityCode)}
              >
                <span className="wrap-anywhere">{item.name}</span>
                {city === item.cityCode && <Check size={18} className="shrink-0" aria-hidden />}
              </button>
            ))}
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
