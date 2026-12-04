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
        render={<Button variant="outline" className="max-w-48 rounded-full px-3" />}
        aria-label={`切换城市，当前${name}`}
      >
        <MapPin size={16} className="shrink-0 text-primary" aria-hidden="true" />
        <span className="truncate">{name}</span>
        <ChevronDown size={14} aria-hidden="true" />
      </DrawerTrigger>
      <DrawerContent>
        <div className="mx-auto grid w-full max-w-xl gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <DrawerTitle className="text-lg font-semibold">切换城市</DrawerTitle>
              <DrawerDescription className="text-xs text-muted-foreground">
                按城市浏览档案、专区与动态。
              </DrawerDescription>
            </div>
            <DrawerClose aria-label="关闭城市选择" render={<Button variant="ghost" size="icon" />}>
              <X size={18} />
            </DrawerClose>
          </div>
          {regions.isPending && <Skeleton className="h-11 w-full" />}
          {regions.isError && (
            <QueryError error={regions.error} retry={() => void regions.refetch()} />
          )}
          <div className="grid gap-2">
            {choices.map((item) => (
              <button
                key={item.cityCode ?? "domain"}
                type="button"
                aria-pressed={city === item.cityCode}
                className="flex min-h-11 items-center justify-between rounded-lg border border-border px-3 text-left text-sm aria-pressed:border-primary aria-pressed:bg-accent aria-pressed:text-primary active:bg-muted"
                onClick={() => void choose(item.cityCode)}
              >
                {item.name}
                {city === item.cityCode && <Check size={16} aria-hidden="true" />}
              </button>
            ))}
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
