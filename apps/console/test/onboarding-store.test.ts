import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  getVisibleTopicTours,
  isDraftSensitivePath,
  isTourCompleted,
  matchPageTour,
  ONBOARDING_STORAGE_KEY,
  ONBOARDING_VERSION,
  resolveAccountKey,
  resolveTourTarget,
  sanitizePersistedOnboarding,
  TOUR_IDS,
  useOnboarding,
} from "../src/features/onboarding";
import type { ConsoleAccount } from "../src/lib/session";

function resetOnboardingStore(): void {
  window.localStorage.clear();
  useOnboarding.setState(useOnboarding.getInitialState(), true);
}

beforeEach(() => {
  resetOnboardingStore();
});

afterEach(() => {
  resetOnboardingStore();
  document.body.innerHTML = "";
});

describe("新手引导状态存储与账号隔离", () => {
  it("按 userId 优先、username 回退派生账号隔离键，不同账号完成状态互不干扰", () => {
    const adminKey = resolveAccountKey({ userId: "u-admin", username: "admin" });
    const reviewerKey = resolveAccountKey({ username: "reviewer-1" });

    useOnboarding.getState().markCompleted(adminKey, TOUR_IDS.adminIntro);

    const { completed } = useOnboarding.getState();
    expect(isTourCompleted(completed, adminKey, TOUR_IDS.adminIntro)).toBe(true);
    expect(isTourCompleted(completed, reviewerKey, TOUR_IDS.adminIntro)).toBe(false);
    expect(isTourCompleted(completed, reviewerKey, TOUR_IDS.reviewerIntro)).toBe(false);
  });

  it("引导版本号升级后，历史版本完成记录视为未完成并可重新触发", () => {
    const accountKey = "u-admin";
    useOnboarding.getState().markCompleted(accountKey, TOUR_IDS.adminIntro);

    const { completed } = useOnboarding.getState();
    expect(isTourCompleted(completed, accountKey, TOUR_IDS.adminIntro, ONBOARDING_VERSION)).toBe(
      true,
    );
    expect(
      isTourCompleted(completed, accountKey, TOUR_IDS.adminIntro, ONBOARDING_VERSION + 1),
    ).toBe(false);
  });

  it("仅持久化版本号与完成标记，不将运行时打开态或步骤写入 localStorage", () => {
    const store = useOnboarding.getState();
    store.startTour(TOUR_IDS.adminIntro);
    store.setCurrentStep(2);
    expect(window.localStorage.length).toBe(0);

    store.closeTour("u-admin");
    useOnboarding.setState({ completed: {} });

    expect(window.localStorage.length).toBe(1);
    expect(store.hasCompleted("u-admin", TOUR_IDS.adminIntro)).toBe(true);
    expect(store.hasCompleted("u-admin", TOUR_IDS.reviewerIntro)).toBe(false);
  });

  it("升级后仍能读取之前已完成的入门引导", () => {
    window.localStorage.setItem(
      ONBOARDING_STORAGE_KEY,
      JSON.stringify({
        state: { version: 1, completed: { previous: { "admin-intro": ONBOARDING_VERSION } } },
        version: 1,
      }),
    );

    expect(useOnboarding.getState().hasCompleted("previous", TOUR_IDS.adminIntro)).toBe(true);
  });

  it("遇到损坏的 JSON 或异常结构时安全回退为空完成记录", () => {
    expect(sanitizePersistedOnboarding(null)).toEqual({
      version: ONBOARDING_VERSION,
      completed: {},
    });
    expect(
      sanitizePersistedOnboarding({
        version: -3,
        completed: {
          "u-1": { "admin-intro": 1, "unknown-tour": 1, "reviewer-intro": "bad" },
          "u-2": ["invalid"],
        },
      }),
    ).toEqual({
      version: ONBOARDING_VERSION,
      completed: {
        "u-1": { "admin-intro": 1 },
      },
    });

    window.localStorage.setItem(ONBOARDING_STORAGE_KEY, "{broken-json");
    expect(useOnboarding.getState().hasCompleted("u-1", TOUR_IDS.adminIntro)).toBe(false);
  });
});

describe("角色过滤、路由匹配与目标节点可见性解析", () => {
  it("纯审核员仅可见审核专题，不能看到管理员专属业务专题", () => {
    const reviewer: ConsoleAccount = { roles: ["REVIEWER"], favoriteCount: 0 };
    const admin: ConsoleAccount = { roles: ["ADMIN"], favoriteCount: 0 };

    expect(getVisibleTopicTours(reviewer).map((tour) => tour.id)).toEqual([
      TOUR_IDS.reviewWorkflow,
    ]);
    expect(getVisibleTopicTours(admin).map((tour) => tour.id)).toEqual([
      TOUR_IDS.reviewWorkflow,
      TOUR_IDS.coldStartSetup,
      TOUR_IDS.memberGovernance,
      TOUR_IDS.opsAndTimeSafety,
    ]);
    expect(matchPageTour("/admin/regions", reviewer)).toBeNull();
    expect(matchPageTour("/admin/regions", admin)?.id).toBe(TOUR_IDS.coldStartSetup);
  });

  it("准确识别新建表单页、编辑详情页与审核详情页为草稿敏感路径", () => {
    expect(isDraftSensitivePath("/admin/listings/new")).toBe(true);
    expect(isDraftSensitivePath("/review/listings/123")).toBe(true);
    expect(isDraftSensitivePath("/review/reports/456")).toBe(true);
    expect(isDraftSensitivePath("/admin/content/announcements/789")).toBe(true);
    expect(isDraftSensitivePath("/admin/content/announcements/789/")).toBe(true);
    expect(isDraftSensitivePath("/admin/listings/new/")).toBe(true);
    expect(isDraftSensitivePath("/admin/dashboard")).toBe(false);
    expect(isDraftSensitivePath("/admin/auctions/qualifications")).toBe(false);
    expect(isDraftSensitivePath("/admin/auctions/qualifications/")).toBe(false);
    expect(isDraftSensitivePath("/review/listings")).toBe(false);
  });

  it("目标元素缺失、隐藏或零尺寸时返回 null，仅返回具备可见尺寸的锚点元素", () => {
    const hidden = document.createElement("div");
    hidden.setAttribute("data-tour", "slot-a");
    hidden.style.display = "none";
    document.body.appendChild(hidden);

    const zeroSized = document.createElement("div");
    zeroSized.setAttribute("data-tour", "slot-b");
    zeroSized.getBoundingClientRect = () => new DOMRect(0, 0, 0, 0);
    document.body.appendChild(zeroSized);

    const visible = document.createElement("div");
    visible.setAttribute("data-tour", "slot-c");
    visible.getBoundingClientRect = () => new DOMRect(10, 20, 180, 48);
    document.body.appendChild(visible);

    expect(resolveTourTarget(["missing"])).toBeNull();
    expect(resolveTourTarget(["slot-a", "slot-b"])).toBeNull();
    expect(resolveTourTarget(["slot-a", "slot-c"])).toBe(visible);
  });
});
