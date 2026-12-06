import {
  CompassOutlined,
  PlayCircleOutlined,
  ReloadOutlined,
  RightOutlined,
} from "@ant-design/icons";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import {
  theme as antdTheme,
  Button,
  Dropdown,
  type MenuProps,
  Modal,
  Tooltip,
  Typography,
} from "antd";
import { type ReactElement, useRef, useState } from "react";
import type { ConsoleAccount } from "../../../lib/session";
import { useOnboarding } from "../store";
import {
  CONSOLE_TOURS,
  getIntroTourId,
  getVisibleTopicTours,
  isDraftSensitivePath,
  matchPageTour,
  type TourDefinition,
} from "../tours";

/**
 * 控制台顶部栏「新手引导」入口按钮与场景化专题菜单。
 *
 * 按当前登录角色动态过滤可见专题：纯审核员仅展示审核相关指引，不暴露管理员模块。
 * 在表单编辑页或审核详情页触发需切换路由的专题时，先弹出确认对话框，防止意外丢失草稿或勾选状态。
 */
export function GuideMenuButton({ session }: { session: ConsoleAccount }): ReactElement | null {
  const { token } = antdTheme.useToken();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const startTour = useOnboarding((state) => state.startTour);
  const queueTour = useOnboarding((state) => state.queueTour);
  const [confirmTour, setConfirmTour] = useState<TourDefinition | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const introTourId = getIntroTourId(session);
  if (!introTourId) return null;

  const introTour = CONSOLE_TOURS[introTourId];
  const currentPageTour = matchPageTour(pathname, session);
  const topicTours = getVisibleTopicTours(session);

  function navigateAndLaunch(tour: TourDefinition): void {
    queueTour(tour.id, tour.entryPath);
    void navigate({ to: tour.entryPath });
  }

  function launchTour(tour: TourDefinition): void {
    triggerRef.current?.focus();
    if (tour.matchPath(pathname)) {
      startTour(tour.id);
      return;
    }

    // Why：在新建/编辑表单页或审核详情页直接切路由可能丢失未保存输入或已人工勾选的合规确认项，
    // 因此跨路由引导前需征得用户确认。
    if (isDraftSensitivePath(pathname)) {
      setConfirmTour(tour);
      return;
    }

    navigateAndLaunch(tour);
  }

  const primaryActionTour = currentPageTour ?? introTour;
  const primaryNeedsNavigation = !primaryActionTour.matchPath(pathname);

  const items: NonNullable<MenuProps["items"]> = [
    {
      key: "current-page",
      icon: <PlayCircleOutlined aria-hidden="true" style={{ color: token.colorPrimary }} />,
      label: (
        <div className="grid min-w-52 max-w-64 gap-0.5 py-0.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium" style={{ color: token.colorPrimary }}>
              {currentPageTour ? `开始当前页引导 · ${currentPageTour.label}` : "重播首页入门引导"}
            </span>
            {primaryNeedsNavigation && (
              <Typography.Text type="secondary" className="shrink-0 text-xs">
                前往并引导
              </Typography.Text>
            )}
          </div>
          <Typography.Text type="secondary" className="text-xs">
            {currentPageTour
              ? currentPageTour.summary
              : "当前页无专属指引，点击返回首页重播入门引导"}
          </Typography.Text>
        </div>
      ),
      onClick: () => launchTour(primaryActionTour),
    },
    ...(currentPageTour?.id !== introTour.id
      ? [
          {
            key: "replay-intro",
            icon: <ReloadOutlined aria-hidden="true" />,
            label: (
              <div className="flex items-center justify-between gap-3">
                <span>重新播放入门引导</span>
                {!introTour.matchPath(pathname) && (
                  <Typography.Text type="secondary" className="shrink-0 text-xs">
                    前往并引导
                  </Typography.Text>
                )}
              </div>
            ),
            onClick: () => launchTour(introTour),
          },
        ]
      : []),
    { type: "divider" },
    {
      type: "group",
      key: "topics-group",
      label: "业务专题指引",
      children: topicTours.map((topic) => {
        const direct = topic.matchPath(pathname);
        return {
          key: topic.id,
          label: (
            <div className="grid min-w-52 max-w-64 gap-0.5 py-0.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium">{topic.label}</span>
                {direct ? (
                  <Typography.Text type="secondary" className="shrink-0 text-xs">
                    当前页
                  </Typography.Text>
                ) : (
                  <Typography.Text
                    type="secondary"
                    className="inline-flex shrink-0 items-center gap-0.5 text-xs"
                  >
                    前往并引导
                    <RightOutlined aria-hidden="true" className="text-[10px]" />
                  </Typography.Text>
                )}
              </div>
              <Typography.Text type="secondary" className="text-xs">
                {topic.summary}
              </Typography.Text>
            </div>
          ),
          onClick: () => launchTour(topic),
        };
      }),
    },
  ];

  return (
    <>
      <Dropdown menu={{ items }} trigger={["click"]} placement="bottomRight">
        <Tooltip title="新手引导">
          <Button
            ref={triggerRef}
            type="text"
            data-tour="header-guide-trigger"
            aria-label="新手引导"
            icon={<CompassOutlined aria-hidden="true" />}
          />
        </Tooltip>
      </Dropdown>
      {confirmTour && (
        <Modal
          open
          title="离开当前页面并启动指引？"
          okText="继续前往"
          cancelText="留在当前页"
          destroyOnHidden
          onCancel={() => setConfirmTour(null)}
          onOk={() => {
            const next = confirmTour;
            setConfirmTour(null);
            navigateAndLaunch(next);
          }}
        >
          <Typography.Paragraph className="mb-0!">
            当前页面可能包含未保存的编辑内容或审核勾选。前往「{confirmTour.label}
            」对应页面后将离开当前视图，是否继续？
          </Typography.Paragraph>
        </Modal>
      )}
    </>
  );
}
