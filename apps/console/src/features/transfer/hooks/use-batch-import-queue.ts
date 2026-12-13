import { isForbiddenError, isUnauthorizedError } from "@student-union/api-client";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { consoleSessionSignal } from "../../../lib/session-requests";
import { submitImportFile } from "../api/submit-import-file";
import { transferKeys } from "../api/transfer";
import type { ImportFormValues } from "../schemas/import-form";
import {
  type ImportTracking,
  importFileKey,
  type UploadState,
  type UploadStates,
} from "../schemas/import-queue";
import type { TransferJob } from "../schemas/transfer";

interface UploadModes {
  preview: UploadStates;
  commit: UploadStates;
}

interface QueueResult {
  complete: boolean;
  errors: unknown[];
}

interface BatchImportQueue {
  uploads: UploadModes;
  tracking: ImportTracking | undefined;
  stopping: boolean;
  stop: () => void;
  retain: (files: readonly File[]) => void;
  submit: (value: ImportFormValues, retryFailed: boolean) => Promise<QueueResult | undefined>;
}

const empty: UploadModes = { preview: new Map(), commit: new Map() };

function retained(states: UploadStates, keys: Set<string>): UploadStates {
  return new Map(Array.from(states).filter(([key]) => keys.has(key)));
}

/** 预检和正式导入独立记录回执，切换开关、继续上传或只重试失败项都不会重复正式写入。 */
export function useBatchImportQueue(onJobCreated?: (job: TransferJob) => void): BatchImportQueue {
  const client = useQueryClient();
  const active = useRef<AbortController | null>(null);
  const [stopping, setStopping] = useState(false);
  const [uploads, setUploads] = useState<UploadModes>(empty);
  const [tracking, setTracking] = useState<ImportTracking>();

  useEffect(
    () => () => {
      active.current?.abort();
      active.current = null;
    },
    [],
  );

  function stop(): void {
    active.current?.abort();
    setStopping(true);
  }

  function retain(files: readonly File[]): void {
    const keys = new Set(files.map(importFileKey));
    setUploads((previous) => ({
      preview: retained(previous.preview, keys),
      commit: retained(previous.commit, keys),
    }));
  }

  async function submit(
    value: ImportFormValues,
    retryFailed: boolean,
  ): Promise<QueueResult | undefined> {
    const { files } = value;
    if (active.current || !files.length) return;
    const preview = value.dataset === "catalog-bundle" && value.dryRun;
    const mode = preview ? "preview" : "commit";
    const states = new Map(uploads[mode]);
    if (
      preview &&
      !retryFailed &&
      files.every((file) => states.get(importFileKey(file))?.status === "queued")
    ) {
      states.clear();
    }
    const controller = new AbortController();
    active.current = controller;
    const session = consoleSessionSignal(client);
    const signal = AbortSignal.any([session, controller.signal]);
    const errors: unknown[] = [];

    function publish(): void {
      const snapshot = new Map(states);
      setUploads((current) => ({ ...current, [mode]: snapshot }));
    }

    try {
      for (const file of files) {
        if (signal.aborted) break;
        const key = importFileKey(file);
        const previous = states.get(key);
        if (retryFailed ? previous?.status !== "failed" : previous !== undefined) continue;

        const update = (state: UploadState): void => {
          states.set(key, state);
          publish();
        };
        let job: TransferJob | undefined;
        try {
          job = await submitImportFile(value, file, session, signal, update);
        } catch (error) {
          if (session.aborted) return;
          update({ status: "failed", error });
          errors.push(error);
          if (isForbiddenError(error) || isUnauthorizedError(error)) break;
          continue;
        }
        if (session.aborted) return;
        if (!job) {
          states.delete(key);
          publish();
          break;
        }

        // 后续大文件上传或等待空位期间，管理员也能在任务中心看到已入队分包。
        void client.invalidateQueries({ queryKey: transferKeys.lists });
        if (!job.id) {
          const error = new Error("未收到导入任务编号，请先在任务中心核对提交结果。");
          update({ status: "failed", error });
          errors.push(error);
          continue;
        }
        update({ status: "queued", jobId: job.id });
        client.setQueryData(transferKeys.job(job.id), job);
        if (!active.current) break;
        onJobCreated?.(job);
        setTracking({
          preview,
          multiple: files.length > 1,
          jobs: files.flatMap((file) => {
            const entry = states.get(importFileKey(file));
            return entry?.status === "queued" ? [{ name: file.name, id: entry.jobId }] : [];
          }),
        });
      }
      if (session.aborted || !active.current) return;
      const complete = files.every((file) => states.get(importFileKey(file))?.status === "queued");
      if (complete && !preview) setUploads(empty);
      return { complete, errors };
    } finally {
      active.current = null;
      setStopping(false);
    }
  }

  return { uploads, tracking, stopping, stop, retain, submit };
}
