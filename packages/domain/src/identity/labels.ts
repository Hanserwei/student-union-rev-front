/** 会话角色的共享显示文案，仅用于展示。 */
export const roleLabels = {
  GUEST: "游客",
  MEMBER: "会员",
  REVIEWER: "审核员",
  ADMIN: "管理员",
} as const;

/** 可在两端展示角色名称的领域键。 */
export type Role = keyof typeof roleLabels;

/** 审核队列与个人报告共用的审批状态展示文案。 */
export const reportReviewLabels = {
  PENDING_REVIEW: "待审核",
  APPROVED: "已通过",
  REJECTED: "已驳回",
} as const;

/** 报告审批的展示状态键，核验状态另由后端单独维护。 */
export type ReportReviewStatus = keyof typeof reportReviewLabels;
