import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it, vi } from "vitest";
import { renderRoute } from "./render-route";
import { confirmCompliance, report, reportId, reviewServer } from "./review-fixture";

const server = reviewServer();
it.each([
  ["私有体验凭证核验通过（关联信誉）", true, false],
  ["获准公开实拍素材奖励（独立积分奖励）", false, true],
] as const)(
  "仅勾选%s时应独立提交对应结论",
  async (label, evidenceVerified, authorizedMediaBonus) => {
    const received = vi.fn();
    server.use(
      http.post("*/api/v1/review/reports/:id/approve", async ({ request }) => {
        received(await request.json());
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await renderRoute(`/review/reports/${reportId}`);
    const save = await screen.findByRole("button", { name: "批准报告" });
    expect(save).toHaveProperty("disabled", true);

    confirmCompliance();
    fireEvent.click(screen.getByRole("checkbox", { name: label }));
    fireEvent.click(save);

    await waitFor(() =>
      expect(received).toHaveBeenCalledWith({
        adultVerified: true,
        contentLawful: true,
        publicationAuthorized: true,
        expectedVersion: 7,
        evidenceVerified,
        authorizedMediaBonus,
        publicSignatureAuthorized: false,
        publicVerifierLabel: null,
        verifiedAt: null,
      }),
    );
  },
);

it("驳回报告时空白理由应禁用确认并阻止提交", async () => {
  await renderRoute(`/review/reports/${reportId}`);
  fireEvent.click(await screen.findByRole("button", { name: "驳回报告" }));
  const reason = await screen.findByRole("textbox", { name: "操作理由" });

  fireEvent.change(reason, { target: { value: "    " } });

  expect(screen.getByRole("button", { name: "确认驳回报告" })).toHaveProperty("disabled", true);
});

it.each([
  {
    action: "驳回报告",
    endpoint: "reject",
    detail: { ...report, version: 0 },
    reason: "报告内容与凭证不符",
  },
  {
    action: "撤销报告核验",
    endpoint: "revoke",
    detail: { ...report, status: "APPROVED", complianceStatus: "VERIFIED" },
    reason: "发布授权已撤回",
  },
])("$action 时应提交操作理由和所读版本", async ({ action, endpoint, detail, reason }) => {
  const received = vi.fn();
  const path = `*/api/v1/review/reports/${reportId}`;
  server.use(
    http.get(path, () => HttpResponse.json(detail)),
    http.post(`${path}/${endpoint}`, async ({ request }) => {
      received(await request.json());
      return new HttpResponse(null, { status: 204 });
    }),
  );
  await renderRoute(`/review/reports/${reportId}`);

  fireEvent.click(await screen.findByRole("button", { name: action }));
  fireEvent.change(await screen.findByRole("textbox", { name: "操作理由" }), {
    target: { value: reason },
  });
  fireEvent.click(screen.getByRole("button", { name: `确认${action}` }));

  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(received).toHaveBeenCalledWith({ expectedVersion: detail.version, reason });
});
