import { roleLabels } from "@student-union/domain";
import { Button, Card, Col, Row, Space, Typography } from "antd";
import type { ReactElement } from "react";
import { CatalogCityField } from "../../../lib/catalog-city-field";
import { selectOptions } from "../../../lib/catalog-select";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { statusLabels, type UserSearch, userSearch } from "../schemas/search";

export function UserFilters({
  search,
  onChange,
}: {
  search: UserSearch;
  onChange: (next: UserSearch) => void;
}): ReactElement {
  const form = useEditorForm({
    defaultValues: {
      q: search.q ?? "",
      status: String(search.status ?? ""),
      role: String(search.role ?? ""),
      telegramBound: String(search.telegramBound ?? ""),
      reviewCityCode: search.reviewCityCode ?? "",
    },
    onSubmit: ({ value }) => onChange(userSearch.parse({ ...value, size: search.size, page: 0 })),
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
          <Col xs={24} sm={12} lg={4}>
            <form.AppField name="q">
              {(f) => <f.TextControl label="搜索会员" placeholder="用户名 / 昵称 / ID" />}
            </form.AppField>
          </Col>
          <Col xs={24} sm={12} lg={4}>
            <form.AppField name="status">
              {(f) => (
                <f.SelectControl
                  label="账号状态"
                  options={selectOptions(statusLabels, "全部状态")}
                />
              )}
            </form.AppField>
          </Col>
          <Col xs={24} sm={12} lg={4}>
            <form.AppField name="role">
              {(f) => (
                <f.SelectControl label="角色" options={selectOptions(roleLabels, "全部角色")} />
              )}
            </form.AppField>
          </Col>
          <Col xs={24} sm={12} lg={4}>
            <form.AppField name="telegramBound">
              {(f) => (
                <f.SelectControl
                  label="Telegram 绑定"
                  options={selectOptions({ true: "已绑定", false: "未绑定" }, "全部")}
                />
              )}
            </form.AppField>
          </Col>
          <Col xs={24} sm={12} lg={4}>
            <form.Field name="reviewCityCode">
              {(f) => (
                <div className="grid gap-1">
                  <CatalogCityField filter value={f.state.value} onChange={f.handleChange} />
                  <Typography.Text type="secondary" className="text-xs">
                    审核员分城
                  </Typography.Text>
                </div>
              )}
            </form.Field>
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
                  form.reset({
                    q: "",
                    status: "",
                    role: "",
                    telegramBound: "",
                    reviewCityCode: "",
                  });
                  onChange(userSearch.parse({}));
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
