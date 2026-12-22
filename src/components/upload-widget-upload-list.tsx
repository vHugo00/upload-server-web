import * as ScrollArea from "@radix-ui/react-scroll-area";

import { useUploads } from "../store/uploads";
import { UploadWidgetUploadItem } from "./upload-widget-upload-item";

export function UploadWidgetUploadList() {
  const uploads = useUploads((store) => store.uploads);

  const isUploadListEmpty = uploads.size === 0;

  return (
    <div className="px-3 flex flex-col gap-3">
      <span className="text-xs font-medium">
        Uploaded files <span className="text-zinc-400">({uploads.size})</span>
      </span>

      {isUploadListEmpty ? (
        <span className="text-xs text-zinc-400">No uploads added</span>
      ) : (
        <ScrollArea.Root type="scroll" className="overflow-hidden">
          <ScrollArea.Viewport className="max-h-[calc(100dvh-24rem)]">
            <div className="flex flex-col gap-2 p-px">
              {Array.from(uploads).map(([uploadId, upload]) => {
                return (
                  <UploadWidgetUploadItem
                    key={uploadId}
                    upload={upload}
                    uploadId={uploadId}
                  />
                );
              })}
            </div>
          </ScrollArea.Viewport>

          <ScrollArea.Scrollbar
            orientation="vertical"
            className="flex w-2 touch-none select-none p-0.5"
          >
            <ScrollArea.Thumb className="relative flex-1 rounded-full bg-zinc-600" />
          </ScrollArea.Scrollbar>
        </ScrollArea.Root>
      )}
    </div>
  );
}
