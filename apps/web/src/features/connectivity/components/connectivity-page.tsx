import { Button } from "@student-union/ui";
import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { RefreshCw } from "lucide-react";
import type { ReactElement } from "react";
import { HealthProbe } from "./health-probe";
import { RegionsProbe } from "./regions-probe";

export function ConnectivityPage(): ReactElement {
  const { city } = useSearch({ from: "/" });
  const navigate = useNavigate({ from: "/" });
  const queryClient = useQueryClient();
  const checking = useIsFetching({ queryKey: ["probe"] }) > 0;
  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-5 sm:mb-10">
        <div>
          <p className="mb-3 text-sm text-muted-foreground">公开接口</p>
          <h1 className="page-heading">连接概览</h1>
        </div>
        <Button
          variant="outline"
          disabled={checking}
          onClick={() => void queryClient.invalidateQueries({ queryKey: ["probe"] })}
        >
          <RefreshCw aria-hidden="true" size={16} />
          重新检测
        </Button>
      </div>
      <div className="grid items-start gap-5 md:grid-cols-2">
        <HealthProbe city={city} />
        <RegionsProbe
          city={city}
          onCityChange={(value) => void navigate({ search: value ? { city: value } : {} })}
        />
      </div>
    </>
  );
}
