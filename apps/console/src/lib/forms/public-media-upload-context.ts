import { createContext, useRef, useState } from "react";

interface UploadScope {
  begin: () => () => void;
  disabled?: boolean;
}

interface PublicMediaUploads {
  begin: UploadScope["begin"];
  pending: boolean;
  isPending: () => boolean;
}

export const PublicMediaUploadContext = createContext<UploadScope | null>(null);

/** 保存前须等待当前表单的上传回填，同时允许不同字段并行上传。 */
export function usePublicMediaUploads(): PublicMediaUploads {
  const count = useRef(0);
  const [pending, setPending] = useState(false);

  return {
    pending,
    isPending: () => count.current > 0,
    begin: () => {
      count.current += 1;
      setPending(true);
      return () => {
        count.current -= 1;
        if (count.current === 0) setPending(false);
      };
    },
  };
}
