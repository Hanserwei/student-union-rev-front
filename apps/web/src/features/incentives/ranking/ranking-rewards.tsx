import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
} from "@student-union/ui";
import { ScrollText, X } from "lucide-react";
import { type ReactElement, useSyncExternalStore } from "react";
import { RewardTiers } from "./reward-tiers";

const wideScreen = "(min-width: 768px)";
function subscribe(listener: () => void): () => void {
  const media = globalThis.matchMedia?.(wideScreen);
  media?.addEventListener("change", listener);
  return () => media?.removeEventListener("change", listener);
}
function isDesktop(): boolean {
  return globalThis.matchMedia?.(wideScreen).matches ?? false;
}

export function RankingRewards({ owner }: { owner: string | undefined }): ReactElement {
  const desktop = useSyncExternalStore(subscribe, isDesktop);
  const Root = desktop ? Dialog : Drawer;
  const Trigger = desktop ? DialogTrigger : DrawerTrigger;
  const Content = desktop ? DialogContent : DrawerContent;
  const Title = desktop ? DialogTitle : DrawerTitle;
  const Close = desktop ? DialogClose : DrawerClose;
  return (
    <Root>
      <Trigger
        render={<Button variant="ghost" className="rounded-full bg-surface-subtle text-primary" />}
      >
        <ScrollText size={16} aria-hidden />
        奖励规则
      </Trigger>
      <Content>
        <div className="mx-auto grid w-full max-w-md gap-1">
          <div className="flex items-center justify-between gap-2">
            <Title className="text-base font-semibold">日榜奖励规则</Title>
            <Close render={<Button size="icon" variant="ghost" />} aria-label="关闭奖励规则">
              <X size={18} />
            </Close>
          </div>
          <RewardTiers owner={owner} />
        </div>
      </Content>
    </Root>
  );
}
