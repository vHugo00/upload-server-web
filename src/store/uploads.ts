import { isAxiosError, isCancel } from "axios";
import { create } from "zustand";
import { enableMapSet } from "immer";
import { immer } from "zustand/middleware/immer";
import { useShallow } from "zustand/shallow";
import { uploadFileToStorage } from "../http/upload-file-to-storage";
import { compressImage } from "../utils/compress-image";

export type Upload = {
  name: string;
  file: File;
  abortController: AbortController;
  status: "progress" | "success" | "error" | "canceled";
  errorMessage?: string;
  originalSizeInBytes: number;
  compressedSizeInBytes?: number;
  uploadSizeInBytes: number;
  remoteUrl?: string;
};

type UploadState = {
  uploads: Map<string, Upload>;
  addUploads: (files: File[]) => void;
  cancelUpload: (uploadId: string) => void;
  retryUpload: (uploadId: string) => void;
};

enableMapSet();

export const useUploads = create<UploadState, [["zustand/immer", never]]>(
  immer((set, get) => {
    function updateUpload(uploadId: string, data: Partial<Upload>) {
      set((state) => {
        const upload = state.uploads.get(uploadId);

        if (upload) {
          Object.assign(upload, data);
        }
      });
    }

    async function processUpload(uploadId: string) {
      const upload = get().uploads.get(uploadId);

      if (!upload) {
        return;
      }

      try {
        const compressedFile = await compressImage({ file: upload.file });

        updateUpload(uploadId, { compressedSizeInBytes: compressedFile.size });

        const { url } = await uploadFileToStorage(
          {
            file: compressedFile,
            onProgress: (sizeInBytes) => {
              updateUpload(uploadId, { uploadSizeInBytes: sizeInBytes });
            },
          },
          { signal: upload.abortController.signal }
        );

        updateUpload(uploadId, { status: "success", remoteUrl: url });
      } catch (error) {
        // O cancelUpload já marcou o upload como "canceled". O signal cobre um
        // erro de compressão que aconteça depois do cancelamento.
        if (isCancel(error) || upload.abortController.signal.aborted) {
          return;
        }

        updateUpload(uploadId, {
          status: "error",
          errorMessage: isAxiosError<{ message?: string }>(error)
            ? error.response?.data?.message ?? error.message
            : error instanceof Error
              ? error.message
              : undefined,
        });
      }
    }

    function cancelUpload(uploadId: string) {
      const upload = get().uploads.get(uploadId);

      if (!upload) {
        return;
      }

      upload.abortController.abort();

      updateUpload(uploadId, { status: "canceled" });
    }

    function retryUpload(uploadId: string) {
      const upload = get().uploads.get(uploadId);

      if (!upload || !["canceled", "error"].includes(upload.status)) {
        return;
      }

      // Um AbortController abortado não pode ser reaproveitado.
      updateUpload(uploadId, {
        abortController: new AbortController(),
        status: "progress",
        errorMessage: undefined,
        compressedSizeInBytes: undefined,
        uploadSizeInBytes: 0,
      });

      processUpload(uploadId);
    }

    function addUploads(files: File[]) {
      for (const file of files) {
        const uploadId = crypto.randomUUID();
        const abortController = new AbortController();

        const upload: Upload = {
          name: file.name,
          file,
          abortController,
          status: "progress",
          originalSizeInBytes: file.size,
          uploadSizeInBytes: 0,
        };

        set((state) => {
          state.uploads.set(uploadId, upload);
        });

        processUpload(uploadId);
      }
    }

    return {
      uploads: new Map(),
      addUploads,
      cancelUpload,
      retryUpload,
    };
  })
);

export function getUploadPercentage(upload: Upload) {
  // Antes da compressão terminar ainda não sabemos o tamanho que será enviado.
  if (!upload.compressedSizeInBytes) {
    return 0;
  }

  // O multipart envia alguns bytes além do arquivo, por isso o teto de 100.
  return Math.min(
    Math.round((upload.uploadSizeInBytes * 100) / upload.compressedSizeInBytes),
    100
  );
}

export function usePendingUploads() {
  // Só valores primitivos e arredondados + useShallow: o componente renderiza
  // apenas quando a quantidade ou a porcentagem exibida muda.
  return useUploads(
    useShallow((store) => {
      const { pendingUploadsCount, total, uploaded } = Array.from(
        store.uploads.values()
      ).reduce(
        (acc, upload) => {
          if (upload.status === "error" || upload.status === "canceled") {
            return acc;
          }

          const size =
            upload.compressedSizeInBytes ?? upload.originalSizeInBytes;

          acc.total += size;
          acc.uploaded += Math.min(upload.uploadSizeInBytes, size);

          if (upload.status === "progress") {
            acc.pendingUploadsCount++;
          }

          return acc;
        },
        { pendingUploadsCount: 0, total: 0, uploaded: 0 }
      );

      const isThereAnyPendingUpload = pendingUploadsCount > 0;

      return {
        isThereAnyPendingUpload,
        pendingUploadsCount,
        globalPercentage:
          isThereAnyPendingUpload && total > 0
            ? Math.round((uploaded * 100) / total)
            : 100,
      };
    })
  );
}
