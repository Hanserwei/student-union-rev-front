import type { ReactElement } from "react";
import { ContactsSection } from "./contacts-section";
import { OffersSection } from "./offers-section";
import { PublicMediaSection } from "./public-media-section";
import type { ListingForm } from "./use-listing-form";

export function RelatedFields({ form }: { form: ListingForm }): ReactElement {
  return (
    <>
      <OffersSection form={form} />
      <ContactsSection form={form} />
      <PublicMediaSection form={form} />
    </>
  );
}
