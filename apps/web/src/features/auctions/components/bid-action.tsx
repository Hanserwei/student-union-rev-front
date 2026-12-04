import type { components } from "@student-union/api-client";
import {
  Button,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
  DrawerTrigger,
} from "@student-union/ui";
import { Link } from "@tanstack/react-router";
import { X } from "lucide-react";
import { type ReactElement, useState } from "react";
import type { AuctionScope } from "../hooks/use-auction-scope";
import { BidForm } from "./bid-form";

export function BidAction({
  eligibility,
  step,
  scope,
  auctionId,
}: {
  eligibility: components["schemas"]["BidEligibility"];
  step: number;
  scope: AuctionScope;
  auctionId: string;
}): ReactElement {
  const [open, setOpen] = useState(false);
  const { availablePoints, myFrozenPoints, myHighestBid, minNextBidAmount } = eligibility;
  return (
    <section
      aria-label="我的出价资格"
      className="grid gap-3 rounded-xl border border-border bg-card p-4"
    >
      <h2 className="font-semibold">我的参拍资产</h2>
      <dl className="grid grid-cols-3 gap-2 text-sm tabular-nums">
        {[
          ["可用积分", availablePoints],
          ["本场已冻结", myFrozenPoints],
          ["我的最高出价", myHighestBid ?? "尚未出价"],
        ].map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-1 font-semibold wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>
      {eligibility.canBid && minNextBidAmount != null ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
          <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-3.5 py-2 sm:px-6">
            <div className="min-w-0 text-xs text-muted-foreground">
              最低出价
              <p className="text-base font-semibold text-foreground tabular-nums wrap-anywhere">
                {minNextBidAmount} 分
              </p>
            </div>
            <Drawer open={open} onOpenChange={setOpen}>
              <DrawerTrigger render={<Button className="min-h-11 px-8" />}>我要出价</DrawerTrigger>
              <DrawerContent>
                <div className="mx-auto grid w-full max-w-lg gap-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <DrawerTitle className="text-lg font-semibold">确认竞拍出价</DrawerTitle>
                      <DrawerDescription className="text-sm text-muted-foreground">
                        本场已冻结的积分可抵扣本次出价。
                      </DrawerDescription>
                    </div>
                    <DrawerClose
                      aria-label="关闭出价"
                      render={<Button size="icon" variant="ghost" />}
                    >
                      <X size={18} />
                    </DrawerClose>
                  </div>
                  {open && (
                    <BidForm
                      scope={scope}
                      auctionId={auctionId}
                      minimum={minNextBidAmount}
                      step={step}
                      available={availablePoints}
                      frozen={myFrozenPoints}
                      onAccepted={() => setOpen(false)}
                    />
                  )}
                </div>
              </DrawerContent>
            </Drawer>
          </div>
        </div>
      ) : (
        <>
          <p className="rounded-lg bg-muted p-3 text-sm wrap-anywhere">
            {eligibility.ineligibleReason || "当前暂不可出价。"}
          </p>
          {!eligibility.telegramBound && (
            <Link
              to="/me/security"
              className="inline-flex min-h-11 w-fit items-center rounded-lg px-3 text-sm font-medium text-primary active:bg-muted"
            >
              前往绑定 Telegram
            </Link>
          )}
        </>
      )}
    </section>
  );
}
