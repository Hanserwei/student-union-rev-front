import { type components, isConflictError } from "@student-union/api-client";
import { Button, FieldError } from "@student-union/ui";
import { useStore } from "@tanstack/react-form";
import { type ReactElement, useState } from "react";
import { CatalogTags } from "../../../lib/catalog-tags";
import { errorText } from "../../../lib/forms/field-errors";
import {
  PublicMediaUploadContext,
  usePublicMediaUploads,
} from "../../../lib/forms/public-media-upload-context";
import { ProblemNotice } from "../../../lib/problem-notice";
import { saveListing } from "../api/update";
import { listingDefaults, listingPayload } from "../schemas/profile";
import { ProfileFields } from "./profile-fields";
import { RelatedFields } from "./related-fields";
import { useListingForm } from "./use-listing-form";

type Schema = components["schemas"];
interface EditorProps {
  cityCode: string;
  detail?: Schema["AdminListingDetail"];
  onSaved: (r: Schema["ListingChangeResult"], cityCode: string) => Promise<void>;
  onRefresh?: () => void;
}
export function ListingEditor({ cityCode, detail, onSaved, onRefresh }: EditorProps): ReactElement {
  // 草稿始终携带打开此表单时读到的版本，后台刷新不能替换写入基线。
  const [snapshot] = useState(() => ({
    initial: listingDefaults(cityCode, detail),
    listing: detail?.id ? { id: detail.id, version: detail.version } : undefined,
  }));
  const { form, error } = useListingForm(snapshot.initial, async (values) => {
    const result = await saveListing(listingPayload(values), snapshot.listing);
    await onSaved(result, values.cityCode);
  });
  const uploads = usePublicMediaUploads();
  const submitting = useStore(form.store, (state) => state.isSubmitting);
  const conflict = Boolean(detail && isConflictError(error));

  return (
    <PublicMediaUploadContext value={{ begin: uploads.begin, disabled: submitting }}>
      <form
        noValidate
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!form.state.isSubmitting && !conflict && !uploads.isPending()) {
            void form.handleSubmit();
          }
        }}
      >
        <ProfileFields form={form} editing={Boolean(detail)} />
        <section className="rounded-xl border border-border bg-card p-4">
          <form.Field name="tagIds">
            {(f) => (
              <>
                <CatalogTags value={f.state.value} onChange={f.handleChange} />
                <FieldError>{errorText(f.state.meta.errors)}</FieldError>
              </>
            )}
          </form.Field>
        </section>
        <RelatedFields form={form} />
        {detail && <p className="text-sm text-warning">修改已审核资料将触发重新核验。</p>}
        {Boolean(error) && (
          <ProblemNotice error={error} {...(onRefresh && { onRetry: onRefresh })} />
        )}
        <Button
          className="justify-self-start"
          type="submit"
          disabled={submitting || conflict || uploads.pending}
        >
          {detail ? "保存档案资料" : "创建档案"}
        </Button>
      </form>
    </PublicMediaUploadContext>
  );
}
