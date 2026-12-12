import type { components } from "@student-union/api-client";
import { Button } from "@student-union/ui";
import { Link } from "@tanstack/react-router";
import { MessageCircle, PenLine } from "lucide-react";
import type { ReactElement, RefObject } from "react";
import { AvailabilityBadge } from "../cards/availability-badge";
import { startingPrice } from "../cards/starting-price";

interface ListingActionBarProps {
  displayCode: string;
  listing: components["schemas"]["ListingDetailResponse"];
  contactHeading: RefObject<HTMLHeadingElement | null> | null;
}

const actionClass = "min-h-12 flex-1 rounded-full px-3 font-semibold sm:max-w-60 md:min-h-12";

export function ListingActionBar({
  displayCode,
  listing,
  contactHeading,
}: ListingActionBarProps): ReactElement {
  function showContacts(): void {
    const heading = contactHeading?.current;
    if (!heading) return;
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({
      block: "start",
      behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }

  return (
    <aside
      aria-label="档案操作"
      className="fixed inset-x-0 bottom-0 z-30 mx-auto bg-glass px-3.5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-float ring-1 ring-inset ring-highlight backdrop-blur-2xl backdrop-saturate-150 sm:px-6 md:bottom-4 md:max-w-[39rem] md:rounded-3xl"
    >
      <div className="mx-auto flex max-w-[39rem] items-center justify-between gap-4">
        <div className="flex min-w-28 flex-col items-start gap-1">
          <strong className="text-lg leading-6 font-semibold tabular-nums text-primary">
            {startingPrice(listing.minPriceAmount)}
          </strong>
          <AvailabilityBadge surface="summary" status={listing.availabilityStatus} />
        </div>
        {contactHeading ? (
          <Button className={actionClass} aria-controls="contacts-heading" onClick={showContacts}>
            <MessageCircle size={17} aria-hidden />
            查看联系方式
          </Button>
        ) : (
          <Link
            to="/listings/$displayCode/report/new"
            params={{ displayCode }}
            className={`inline-flex items-center justify-center gap-1.5 bg-primary text-sm whitespace-nowrap text-primary-foreground shadow-xs hover:brightness-95 active:brightness-90 motion-safe:transition-[scale,filter] motion-safe:active:scale-[0.98] ${actionClass}`}
          >
            <PenLine size={17} aria-hidden />
            写体验报告
          </Link>
        )}
      </div>
    </aside>
  );
}
