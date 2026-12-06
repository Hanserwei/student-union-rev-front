import { Button, Card, Col, Row, Space } from "antd";
import type { ReactElement } from "react";
import { z } from "zod";
import { selectOptions } from "../../../lib/catalog-select";
import { useEditorForm } from "../../../lib/forms/editor-form";
import {
  type ReferralSearch,
  referralIdField,
  referralLabels,
  referralSearch,
} from "../schemas/search";

export function ReferralFilters({
  search,
  onChange,
}: {
  search: ReferralSearch;
  onChange: (v: ReferralSearch) => void;
}): ReactElement {
  const form = useEditorForm({
    defaultValues: {
      q: search.q ?? "",
      inviterUserId: search.inviterUserId ?? "",
      inviteeUserId: search.inviteeUserId ?? "",
      status: String(search.status ?? ""),
    },
    validators: {
      onSubmit: z.object({
        q: z.string(),
        inviterUserId: referralIdField,
        inviteeUserId: referralIdField,
        status: z.string(),
      }),
    },
    onSubmit: ({ value }) =>
      onChange(referralSearch.parse({ ...value, page: 0, size: search.size })),
  });

  return (
    <Card size="small">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void form.handleSubmit();
        }}
      >
        <Row gutter={[12, 12]} align="bottom">
          <Col xs={24} sm={12} lg={6}>
            <form.AppField name="q">
              {(f) => <f.TextControl label="关键词" placeholder="用户名、昵称或邀请码" />}
            </form.AppField>
          </Col>
          <Col xs={24} sm={12} lg={5}>
            <form.AppField name="inviterUserId">
              {(f) => <f.TextControl label="邀请人 ID" />}
            </form.AppField>
          </Col>
          <Col xs={24} sm={12} lg={5}>
            <form.AppField name="inviteeUserId">
              {(f) => <f.TextControl label="受邀人 ID" />}
            </form.AppField>
          </Col>
          <Col xs={24} sm={12} lg={4}>
            <form.AppField name="status">
              {(f) => (
                <f.SelectControl
                  label="邀请状态"
                  options={selectOptions(referralLabels, "全部状态")}
                />
              )}
            </form.AppField>
          </Col>
          <Col xs={24} sm={12} lg={4}>
            <Space size="small">
              <Button type="primary" htmlType="submit" autoInsertSpace={false}>
                筛选
              </Button>
              <Button
                type="text"
                htmlType="button"
                autoInsertSpace={false}
                onClick={() => {
                  form.reset({ q: "", inviterUserId: "", inviteeUserId: "", status: "" });
                  onChange(referralSearch.parse({}));
                }}
              >
                清空筛选
              </Button>
            </Space>
          </Col>
        </Row>
      </form>
    </Card>
  );
}
