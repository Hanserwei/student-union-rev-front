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
import { Gavel, Wallet, X } from "lucide-react";
import { type ReactElement, useState } from "react";
import type { AuctionScope } from "../hooks/use-auction-scope";
import { BidForm } from "./bid-form";
import { BidStanding } from "./bid-standing";

export function BidAction({
  eligibility,
  session,
  scope,
  auctionId,
}: {
  eligibility: components["schemas"]["BidEligibility"];
  session: components["schemas"]["AuctionCard"];
  scope: AuctionScope;
  auctionId: string;
}): ReactElement {
  const [open, setOpen] = useState(false);
  const { availablePoints, myFrozenPoints, myHighestBid, minNextBidAmount } = eligibility;
  return (
    <section
      aria-label="我的出价资格"
      className="grid min-w-0 gap-4 rounded-2xl bg-surface-subtle p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-semibold">
          <Wallet aria-hidden size={17} className="text-primary" />
          我的参拍资产
        </h2>
        <BidStanding session={session} amount={myHighestBid} />
      </div>
      <dl className="grid grid-cols-3 gap-2 tabular-nums">
        {[
          ["可用积分", availablePoints],
          ["本场已冻结", myFrozenPoints],
          ["我的最高出价", myHighestBid ?? "尚未出价"],
        ].map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-1 text-base font-semibold wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>
      {eligibility.canBid && minNextBidAmount != null ? (
        <div className="fixed inset-x-0 bottom-0 z-40 bg-glass pb-[env(safe-area-inset-bottom)] shadow-nav ring-1 ring-inset ring-highlight backdrop-blur-2xl backdrop-saturate-150">
          <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-3.5 py-3 sm:px-6">
            <div className="min-w-0 text-xs text-muted-foreground">
              最低出价
              <p className="text-xl font-semibold text-foreground tabular-nums wrap-anywhere">
                {minNextBidAmount} 分
              </p>
            </div>
            <Drawer open={open} onOpenChange={setOpen}>
              <DrawerTrigger
                render={
                  <Button className="min-h-12 min-w-36 rounded-full px-6 text-base font-semibold sm:min-w-48" />
                }
              >
                <Gavel aria-hidden size={17} />
                我要出价
              </DrawerTrigger>
              <DrawerContent className="mx-auto max-w-2xl">
                <div className="mx-auto grid w-full max-w-lg gap-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <DrawerTitle className="text-lg font-semibold">确认竞拍出价</DrawerTitle>
                      <DrawerDescription className="mt-1 text-sm text-muted-foreground tabular-nums wrap-anywhere">
                        可用 {availablePoints} 分
                        {myFrozenPoints > 0 && `，本场已冻结的 ${myFrozenPoints} 分可抵扣`}。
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
                      step={session.minBidIncrement}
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
          <p className="rounded-xl bg-warning-soft p-3 text-sm text-warning-soft-foreground wrap-anywhere">
            {eligibility.ineligibleReason || "当前暂不可出价。"}
          </p>
          {!eligibility.telegramBound && (
            <Link
              to="/me/security"
              className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground active:brightness-90"
            >
              前往绑定 Telegram
            </Link>
          )}
        </>
      )}
    </section>
  );
}
