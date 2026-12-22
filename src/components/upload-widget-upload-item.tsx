import * as Progress from "@radix-ui/react-progress";
import { MouseEvent, useEffect, useState } from "react";

import { Check, Download, ImageUp, Link2, RefreshCcw, X } from "lucide-react";
import { Button } from "./ui/button";
import { motion } from "motion/react";
import { getUploadPercentage, Upload, useUploads } from "../store/uploads";
import { downloadFile } from "../utils/download-file";
import { formatBytes } from "../utils/format-bytes";

interface UploadWidgetUploadItemProps {
  upload: Upload;
  uploadId: string;
}

export function UploadWidgetUploadItem({
  upload,
  uploadId,
}: UploadWidgetUploadItemProps) {
  const cancelUpload = useUploads((store) => store.cancelUpload);
  const retryUpload = useUploads((store) => store.retryUpload);

  const [hasCopied, setHasCopied] = useState(false);

  useEffect(() => {
    if (!hasCopied) {
      return;
    }

    const timeout = setTimeout(() => setHasCopied(false), 2000);

    return () => clearTimeout(timeout);
  }, [hasCopied]);

  const progressPercentage = getUploadPercentage(upload);

  const compressionPercentage = upload.compressedSizeInBytes
    ? Math.round(
        ((upload.originalSizeInBytes - upload.compressedSizeInBytes) * 100) /
          upload.originalSizeInBytes
      )
    : 0;

  function downloadCompressedImage(event: MouseEvent) {
    event.preventDefault();

    if (upload.compressedFile) {
      downloadFile(upload.compressedFile);
    }
  }

  async function copyRemoteUrl() {
    if (upload.remoteUrl) {
      await navigator.clipboard.writeText(upload.remoteUrl);
      setHasCopied(true);
    }
  }

  const isProcessing =
    upload.status === "progress" && progressPercentage === 100;

  return (
    <motion.div
      className="p-3 rounded-lg flex flex-col gap-3 shadow-shape-content bg-white/2 relative overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{
        opacity: 1,
      }}
      transition={{ duration: 0.4 }}
    >
      <div className="flex flex-col gap-1">
        <span className="text-xs font-medium flex items-center gap-1">
          <ImageUp className="size-3 text-zinc-300" strokeWidth={1.5} />
          <span className="max-w-44 truncate" title={upload.name}>
            {upload.name}
          </span>
        </span>

        <span className="text-xxs text-zinc-400 flex gap-1.5 items-center">
          <span className="line-through">
            {formatBytes(upload.originalSizeInBytes)}
          </span>
          <div className="size-1 rounded-full bg-zinc-700" />
          <span>
            {upload.compressedSizeInBytes
              ? formatBytes(upload.compressedSizeInBytes)
              : upload.status === "progress"
                ? "Compressing..."
                : "Not compressed"}
            {compressionPercentage > 0 && (
              <span className="text-green-400 ml-1">
                -{compressionPercentage}%
              </span>
            )}
          </span>
          <div className="size-1 rounded-full bg-zinc-700" />

          {upload.status === "success" && <span>100%</span>}
          {upload.status === "progress" && (
            <span className="tabular-nums">
              {isProcessing ? "Processing..." : `${progressPercentage}%`}
            </span>
          )}
          {upload.status === "error" && (
            <span className="text-red-400">
              {upload.errorMessage ?? "Error"}
            </span>
          )}
          {upload.status === "canceled" && (
            <span className="text-yellow-400">Canceled</span>
          )}
        </span>
      </div>

      <Progress.Root
        data-status={upload.status}
        data-processing={isProcessing}
        className="bg-zinc-800 rounded-full h-1 overflow-hidden group"
      >
        <Progress.Indicator
          className="bg-indigo-500 h-1 transition-all duration-500 ease-out group-data-[processing=true]:animate-pulse group-data-[status=success]:bg-green-400 group-data-[status=error]:bg-red-400 group-data-[status=canceled]:bg-yellow-400"
          style={{
            width:
              upload.status === "progress" ? `${progressPercentage}%` : "100%",
          }}
        />
      </Progress.Root>

      <div className="absolute top-2.5 right-2.5 flex items-center gap-1">
        <Button size="icon-sm" aria-disabled={!upload.remoteUrl} asChild>
          <a href={upload.remoteUrl} onClick={downloadCompressedImage}>
            <Download className="size-4" strokeWidth={1.5} />
            <span className="sr-only">Download compressed image</span>
          </a>
        </Button>

        <Button
          size="icon-sm"
          disabled={!upload.remoteUrl}
          title="Copy link"
          onClick={copyRemoteUrl}
        >
          {hasCopied ? (
            <Check className="size-4 text-green-400" strokeWidth={1.5} />
          ) : (
            <Link2 className="size-4" strokeWidth={1.5} />
          )}
          <span className="sr-only">
            {hasCopied ? "Link copied" : "Copy remote URL"}
          </span>
        </Button>

        <Button
          disabled={!["canceled", "error"].includes(upload.status)}
          size="icon-sm"
          onClick={() => retryUpload(uploadId)}
        >
          <RefreshCcw className="size-4" strokeWidth={1.5} />
          <span className="sr-only">Retry upload</span>
        </Button>

        <Button
          disabled={upload.status !== "progress"}
          size="icon-sm"
          onClick={() => cancelUpload(uploadId)}
        >
          <X className="size-4" strokeWidth={1.5} />
          <span className="sr-only">Cancel upload</span>
        </Button>
      </div>
    </motion.div>
  );
}
