import { ExpandOutlined, PlayCircleOutlined, RotateRightOutlined } from "@ant-design/icons";
import { ApiProblemError } from "@student-union/api-client";
import { Alert, Button, Card, Skeleton, Space } from "antd";
import { type ReactElement, useEffect, useState } from "react";
import Lightbox from "yet-another-react-lightbox";
import Video from "yet-another-react-lightbox/plugins/video";
import Zoom from "yet-another-react-lightbox/plugins/zoom";
import "yet-another-react-lightbox/styles.css";
import { ProblemNotice } from "./problem-notice";
import { type ProtectedSource, readProtectedMedia } from "./protected-media-request";

interface PreviewProps {
  city: string;
  source: ProtectedSource;
  title: string;
  cityPath?: boolean;
}

interface Material {
  url: string;
  type: string;
}

export function ProtectedMediaPreview({
  city,
  source,
  title,
  cityPath = false,
}: PreviewProps): ReactElement {
  const owner = source.kind === "shot" ? source.listingId : source.reportId;
  const asset = source.kind === "shot" ? source.mediaId : source.assetId;
  const variant = source.kind === "shot" ? source.variant : "evidence";
  return (
    <MaterialView
      key={JSON.stringify([city, owner, asset, variant, cityPath])}
      {...{ city, owner, asset, variant, title, cityPath }}
    />
  );
}

interface MaterialViewProps {
  city: string;
  owner: string;
  asset: string;
  variant: "thumbnail" | "original" | "evidence";
  title: string;
  cityPath: boolean;
}

function MaterialView({
  city,
  owner,
  asset,
  variant,
  title,
  cityPath,
}: MaterialViewProps): ReactElement {
  const [material, setMaterial] = useState<Material>(),
    [error, setError] = useState<unknown>();
  const [attempt, setAttempt] = useState(0),
    [rotation, setRotation] = useState(0),
    [expanded, setExpanded] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    let url: string | undefined;
    setError(undefined);
    setMaterial(undefined);
    const source: ProtectedSource =
      variant === "evidence"
        ? { kind: "evidence", reportId: owner, assetId: asset }
        : { kind: "shot", listingId: owner, mediaId: asset, variant };
    void readProtectedMedia(city, source, cityPath, controller.signal)
      .then((blob) => {
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(blob);
        setMaterial({ url, type: blob.type });
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause);
      });
    return () => {
      controller.abort();
      // 切换对象、重试或离开工作台时，同时停止传输与销毁只能在当前视图使用的 Blob URL。
      if (url) URL.revokeObjectURL(url);
    };
  }, [city, owner, asset, variant, cityPath, attempt]);

  if (error) {
    const missing =
      variant === "evidence" &&
      error instanceof ApiProblemError &&
      (error.status === 404 || error.status === 410);
    return (
      <Space orientation="vertical" size="small" className="w-full">
        {missing && (
          <Alert type="warning" showIcon title="凭证已销毁、已过保留期或不在当前城市范围内。" />
        )}
        <ProblemNotice error={error} onRetry={() => setAttempt(attempt + 1)} />
      </Space>
    );
  }
  if (!material) {
    return (
      <div role="status" aria-label={`正在加载${title}`}>
        <Skeleton.Node active className="h-56! w-full!" />
      </div>
    );
  }
  const video = material.type.startsWith("video/");
  return (
    <Card size="small">
      <Space orientation="vertical" size="small" className="w-full">
        <div className="grid h-64 place-items-center overflow-hidden rounded-md border border-[var(--ant-color-border-secondary)] bg-[var(--ant-color-fill-tertiary)]">
          {video ? (
            <video
              controls
              preload="metadata"
              className="max-h-64 max-w-full"
              aria-label={title}
              src={material.url}
            >
              <track kind="captions" />
            </video>
          ) : (
            <img
              className="max-h-64 max-w-full object-contain"
              style={{ transform: `rotate(${rotation}deg)` }}
              src={material.url}
              alt={title}
            />
          )}
        </div>
        <Space wrap size="small">
          {!video && (
            <Button
              size="small"
              icon={<RotateRightOutlined aria-hidden="true" />}
              onClick={() => setRotation((rotation + 90) % 360)}
            >
              旋转 90°
            </Button>
          )}
          <Button
            size="small"
            icon={
              video ? (
                <PlayCircleOutlined aria-hidden="true" />
              ) : (
                <ExpandOutlined aria-hidden="true" />
              )
            }
            onClick={() => setExpanded(true)}
          >
            {video ? "全屏播放" : "放大查看"}
          </Button>
        </Space>
        {expanded && (
          <Lightbox
            open
            close={() => setExpanded(false)}
            plugins={[Zoom, Video]}
            carousel={{ finite: true }}
            render={{ buttonPrev: () => null, buttonNext: () => null }}
            labels={{ Close: "关闭", "Zoom in": "放大", "Zoom out": "缩小" }}
            slides={[
              video
                ? { type: "video", sources: [{ src: material.url, type: material.type }] }
                : { src: material.url, alt: title },
            ]}
          />
        )}
      </Space>
    </Card>
  );
}
