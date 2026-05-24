import React, {
  useState,
  forwardRef,
  useImperativeHandle,
  CSSProperties,
  useRef,
  useEffect,
} from "react";
import styles from "../Styles/FileUpload.module.css";
import { MdOutlineFileUpload } from "react-icons/md";
import { MdCameraAlt } from "react-icons/md";
import {
  MdCameraswitch,
  MdFlashOn,
  MdFlashOff,
  MdClose,
  MdCheck,
  MdRefresh,
} from "react-icons/md";
import { useBrowser } from "../Hooks/useBrowser";
import { useFileValidation } from "../Hooks/useFileValidation";
import { useCamera } from "../Hooks/useCamera";
import FileUploadErrorBoundary from "../Errors/FileUploadErrorBoundary";
import type {
  FileUploadProps,
  FileUploadRef,
  FileUploadIcons,
  FileUploadLabels,
  FileEntry,
  FileEntryId,
  FileEntryStatus,
  MultiFileUploadLabels,
} from "../Types/types";

const CameraCapture = React.lazy(() => import("./CameraCapture"));

const DEFAULT_LABELS: FileUploadLabels = {
  browseFiles: "Browse Files",
  takePhoto: "Take Photo",
  uploadComplete: "Upload complete!",
  uploadFailed: "Upload failed. Please try again.",
  uploading: "Uploading...",
  noFileSelected: "No file selected. Click or drag file here to upload",
  invalidFileType: "Invalid file type",
  cameraError: "Could not access camera. Please check permissions.",
  retake: "Retake",
  usePhoto: "Use Photo",
  cancel: "Cancel",
  switchCamera: "Switch Camera",
  toggleFlash: "Toggle Flash",
  cropTitle: "Crop Image",
  cropSave: "Save",
  cropCancel: "Back",
};

const DEFAULT_MULTI_LABELS: MultiFileUploadLabels = {
  addMoreFiles: "Add more files",
  removeFile: "Remove",
  filesQueued: "files queued",
  clearAll: "Clear all",
  pending: "Pending",
  retryFile: "Retry",
};

const DEFAULT_ICONS: FileUploadIcons = {
  camera: <MdCameraAlt />,
  browse: <MdOutlineFileUpload />,
  close: <MdClose />,
  flashOn: <MdFlashOn />,
  flashOff: <MdFlashOff />,
  switchCamera: <MdCameraswitch />,
  retake: <MdRefresh />,
  confirm: <MdCheck />,
};

function generateFileId(): string {
  return typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const FileUpload = forwardRef<FileUploadRef, FileUploadProps>(
  (
    {
      disabled,
      label,
      onFileSelect,
      progressPercentage = 0,
      accept,
      capture,
      hideCompletionMessage,
      onError,
      maxFileSize,
      labels: labelsProp,
      successTimeout = 5000,
      errorBoundary,
      icons: iconsProp,
      multiple = false,
      onFilesSelect,
      filesProgress,
      maxFiles,
      multiLabels: multiLabelsProp,
    },
    ref,
  ) => {
    const labels = { ...DEFAULT_LABELS, ...labelsProp };
    const multiLabels = { ...DEFAULT_MULTI_LABELS, ...multiLabelsProp };
    const icons = { ...DEFAULT_ICONS, ...iconsProp };

    // Single-mode state (unchanged)
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [status, setStatus] = useState<"idle" | "uploading" | "complete" | "error">("idle");
    const [isDragOver, setIsDragOver] = useState<boolean>(false);
    const { isBrowser } = useBrowser();
    const [internalError, setInternalError] = useState<string | null>(null);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const successTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const { validate } = useFileValidation(accept || "", maxFileSize);

    // Multi-mode state (declared unconditionally — Rules of Hooks)
    const [fileQueue, setFileQueue] = useState<FileEntry[]>([]);
    const [multiDragOver, setMultiDragOver] = useState<boolean>(false);

    // Queue mutators — all use functional update form, safe for concurrent calls
    function markEntry(id: FileEntryId, status: FileEntryStatus, error?: string) {
      setFileQueue((prev) =>
        prev.map((e) =>
          e.id === id ? { ...e, status, error: error ?? e.error } : e
        )
      );
    }

    function removeFromQueue(id: FileEntryId) {
      setFileQueue((prev) => prev.filter((e) => e.id !== id));
    }

    async function triggerUpload(entries: FileEntry[]) {
      if (onFilesSelect) {
        entries.forEach((e) => markEntry(e.id, "uploading"));
        try {
          await onFilesSelect(entries.map((e) => e.file));
          entries.forEach((e) => markEntry(e.id, "complete"));
        } catch {
          entries.forEach((e) => markEntry(e.id, "error"));
        }
      } else {
        await Promise.allSettled(
          entries.map(async (entry) => {
            markEntry(entry.id, "uploading");
            try {
              await onFileSelect(entry.file);
              markEntry(entry.id, "complete");
            } catch {
              markEntry(entry.id, "error");
            }
          })
        );
      }
    }

    function addFilesToQueue(rawFiles: File[]) {
      const remaining = maxFiles != null ? maxFiles - fileQueue.length : Infinity;
      const capped = rawFiles.slice(0, remaining);
      const entries: FileEntry[] = capped.map((file) => {
        const { isValid, error } = validate(file);
        return {
          id: generateFileId(),
          file,
          status: isValid ? "pending" : "error",
          error: isValid ? null : (error || labels.invalidFileType),
        };
      });
      setFileQueue((prev) => [...prev, ...entries]);
      const validEntries = entries.filter((e) => e.status === "pending");
      if (validEntries.length > 0) triggerUpload(validEntries);
    }

    function retryEntry(id: FileEntryId) {
      const entry = fileQueue.find((e) => e.id === id);
      if (!entry) return;
      markEntry(id, "pending");
      triggerUpload([{ ...entry, status: "pending" }]);
    }

    const camera = useCamera({
      capture,
      onFileSelect: multiple
        ? async (file) => { if (file) addFilesToQueue([file]); }
        : async (file) => {
            setSelectedFile(file);
            await onFileSelect(file);
          },
      setStatus,
      onError,
      labels,
    });

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
      if (multiple) {
        const files = Array.from(event.target.files ?? []);
        event.target.value = "";
        addFilesToQueue(files);
        return;
      }

      const file = event.target.files ? event.target.files[0] : null;

      if (file) {
        const { isValid, error } = validate(file);
        if (!isValid) {
          const msg = error || labels.invalidFileType;
          setInternalError(msg);
          onError?.(msg);
          return;
        }
      }

      setInternalError(null);
      setSelectedFile(file);
      setStatus("uploading");

      try {
        await onFileSelect(file);
        setStatus("complete");
      } catch {
        setStatus("error");
      }
    };

    const clearFile = () => {
      setSelectedFile(null);
      onFileSelect(null).catch(() => {});
      setStatus("idle");
    };

    const handleRetry = () => {
      setSelectedFile(null);
      setStatus("idle");
      setInternalError(null);
    };

    useImperativeHandle(ref, () => ({
      clearFile,
      clearAll: () => { if (multiple) setFileQueue([]); },
    }));

    const handleContainerClick = () => {
      if (!isBrowser) return;
      fileInputRef.current?.click();
    };

    const handleBrowseClick = (e: React.MouseEvent<HTMLButtonElement>) => {
      if (!isBrowser) return;
      e.stopPropagation();
      fileInputRef.current?.click();
    };

    useEffect(() => {
      if (status === "complete" && successTimeout > 0) {
        successTimeoutRef.current = setTimeout(() => {
          setStatus("idle");
        }, successTimeout);
      }
      return () => {
        if (successTimeoutRef.current) {
          clearTimeout(successTimeoutRef.current);
          successTimeoutRef.current = null;
        }
      };
    }, [status, successTimeout]);

    const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      setIsDragOver(true);
    };

    const handleDragLeave = () => {
      setIsDragOver(false);
    };

    const handleDrop = async (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      setIsDragOver(false);

      if (multiple) {
        const files = Array.from(event.dataTransfer.files);
        setMultiDragOver(false);
        addFilesToQueue(files);
        return;
      }

      const file = event.dataTransfer.files
        ? event.dataTransfer.files[0]
        : null;

      if (file) {
        const { isValid, error } = validate(file);
        if (!isValid) {
          const msg = error || labels.invalidFileType;
          setInternalError(msg);
          onError?.(msg);
          return;
        }
      }

      setInternalError(null);
      setSelectedFile(file);
      setStatus("uploading");

      try {
        await onFileSelect(file);
        setStatus("complete");
      } catch {
        setStatus("error");
      }
    };

    const getStatusMessage = () => {
      switch (status) {
        case "idle":
          return "";
        case "uploading":
          return labels.uploading;
        case "complete":
          return hideCompletionMessage === true ? "" : labels.uploadComplete;
        case "error":
          return labels.uploadFailed;
        default:
          return "";
      }
    };

    const cameraOverlay = isBrowser && camera.cameraView !== "none" && (
      <React.Suspense fallback={null}>
        <CameraCapture
          cameraView={camera.cameraView}
          facingMode={camera.facingMode}
          flashEnabled={camera.flashEnabled}
          capturedImage={camera.capturedImage}
          cameraError={camera.cameraError}
          cameraLoading={camera.cameraLoading}
          videoRef={camera.videoRef}
          canvasRef={camera.canvasRef}
          torchSupported={camera.torchSupported}
          labels={labels}
          icons={{
            close: icons.close,
            flashOn: icons.flashOn,
            flashOff: icons.flashOff,
            switchCamera: icons.switchCamera,
            retake: icons.retake,
            confirm: icons.confirm,
          }}
          onCancel={camera.cancelCamera}
          onToggleCamera={camera.toggleCamera}
          onToggleFlash={camera.toggleFlash}
          onCapture={camera.capturePhoto}
          onRetake={camera.retakePhoto}
          onConfirm={camera.confirmPhoto}
          onCropCancel={camera.cancelCrop}
          onApplyCrop={camera.applyCrop}
          onCropComplete={camera.setCropCompleteArea}
        />
      </React.Suspense>
    );

    const renderSingleMode = () => (
      <div
        className={`${disabled ? styles.disabled : ""} ${
          styles.fileUploadContainer
        }`}
      >
        <label className={styles.label}>{label}</label>
        <div
          className={`${styles.fileInputContainer} ${
            isDragOver ? styles.dragOver : ""
          }`}
          onClick={handleContainerClick}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              handleContainerClick();
            }
          }}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          tabIndex={0}
          role="button"
        >
          <input
            ref={fileInputRef}
            type="file"
            className={styles.fileInput}
            onChange={handleFileChange}
            style={{ cursor: "pointer" }}
            accept={accept}
          />
          <input
            ref={camera.cameraInputRef}
            type="file"
            accept="image/*"
            capture={capture}
            style={{ display: "none" }}
            onChange={handleFileChange}
          />
          <div className={styles.mobileButtons}>
            <button
              type="button"
              className={styles.mobileButton}
              onClick={camera.handleCameraClick}
              disabled={disabled}
            >
              {icons.camera}
              <span>{labels.takePhoto}</span>
            </button>
            <button
              type="button"
              className={styles.mobileButton}
              onClick={handleBrowseClick}
              disabled={disabled}
            >
              {icons.browse}
              <span>{labels.browseFiles}</span>
            </button>
          </div>
          <div className={styles.visibleElements}>
            <MdOutlineFileUpload />
            <div>
              {selectedFile
                ? selectedFile.name
                : labels.noFileSelected}
            </div>
          </div>
        </div>

        {status === "uploading" && (
          <div className={styles.progressDialog} role="status">
            <div className={styles.progressBar}>
              <div
                className={styles.progressFill}
                style={{ width: `${progressPercentage}%` } as CSSProperties}
              />
            </div>
            <span>{`${labels.uploading} ${progressPercentage.toFixed(2)}%`}</span>
          </div>
        )}

        {status !== "idle" && status !== "uploading" && (
          <div
            className={`${styles.statusMessage} ${
              status === "complete"
                ? styles.successAnimation
                : status === "error"
                  ? styles.errorAnimation
                  : ""
            }`}
            aria-live="polite"
          >
            {getStatusMessage()}
            {status === "error" && (
              <button
                type="button"
                className={styles.retryBtn}
                onClick={handleRetry}
                aria-label="Retry upload"
              >
                Retry
              </button>
            )}
          </div>
        )}

        {cameraOverlay}

        {internalError && (
          <div className={styles.errorMessage} role="alert">{internalError}</div>
        )}
      </div>
    );

    const statusLabels: Record<string, string> = {
      pending: multiLabels.pending,
      uploading: labels.uploading,
      complete: labels.uploadComplete,
    };

    const renderMultiMode = () => (
      <div
        className={`${disabled ? styles.disabled : ""} ${
          styles.fileUploadContainer
        }`}
      >
        <label className={styles.label}>{label}</label>
        <div
          className={`${styles.fileInputContainer} ${
            multiDragOver ? styles.dragOver : ""
          } ${fileQueue.length > 0 ? styles.multiDropZoneCompact : ""}`}
          onClick={handleContainerClick}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              handleContainerClick();
            }
          }}
          onDragOver={(e) => { e.preventDefault(); setMultiDragOver(true); }}
          onDragLeave={() => setMultiDragOver(false)}
          onDrop={handleDrop}
          tabIndex={0}
          role="button"
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className={styles.fileInput}
            onChange={handleFileChange}
            style={{ cursor: "pointer" }}
            accept={accept}
          />
          <input
            ref={camera.cameraInputRef}
            type="file"
            accept="image/*"
            capture={capture}
            style={{ display: "none" }}
            onChange={handleFileChange}
          />
          <div className={styles.mobileButtons}>
            <button
              type="button"
              className={styles.mobileButton}
              onClick={camera.handleCameraClick}
              disabled={disabled}
            >
              {icons.camera}
              <span>{labels.takePhoto}</span>
            </button>
            <button
              type="button"
              className={styles.mobileButton}
              onClick={handleBrowseClick}
              disabled={disabled}
            >
              {icons.browse}
              <span>{labels.browseFiles}</span>
            </button>
          </div>
          <div className={styles.visibleElements}>
            <MdOutlineFileUpload />
            <div>
              {fileQueue.length > 0
                ? `${fileQueue.length} ${multiLabels.filesQueued} — drop more or browse`
                : labels.noFileSelected}
            </div>
          </div>
        </div>

        {fileQueue.length > 0 && (
          <ul className={styles.fileList} aria-label="Queued files">
            {fileQueue.map((entry, i) => (
              <li
                key={entry.id}
                className={`${styles.fileRow} ${styles[`fileRow_${entry.status}` as keyof typeof styles]}`}
                style={{ animationDelay: `${i * 40}ms` }}
              >
                <div className={styles.fileRowMeta}>
                  <span className={styles.fileRowFilename}>{entry.file.name}</span>
                  <span className={styles.fileRowSize}>{formatBytes(entry.file.size)}</span>
                </div>

                <span
                  className={`${styles.fileRowBadge} ${styles[`badge_${entry.status}` as keyof typeof styles]}`}
                >
                  {entry.status === "error"
                    ? (entry.error ?? labels.uploadFailed)
                    : statusLabels[entry.status]}
                </span>

                {entry.status === "uploading" && (
                  <div className={styles.fileRowProgress}>
                    {filesProgress?.[entry.id] != null
                      ? (
                        <div
                          className={styles.fileRowProgressFill}
                          style={{ width: `${filesProgress[entry.id]}%` } as CSSProperties}
                        />
                      )
                      : <div className={styles.fileRowProgressIndeterminate} />
                    }
                  </div>
                )}

                <div className={styles.fileRowActions}>
                  {entry.status === "error" && (
                    <button
                      type="button"
                      className={styles.retryFileBtn}
                      onClick={() => retryEntry(entry.id)}
                    >
                      {multiLabels.retryFile}
                    </button>
                  )}
                  {entry.status !== "uploading" && (
                    <button
                      type="button"
                      className={styles.removeFileBtn}
                      onClick={() => removeFromQueue(entry.id)}
                      aria-label={`${multiLabels.removeFile} ${entry.file.name}`}
                    >
                      {icons.close}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        {fileQueue.length > 0 && (
          <button
            type="button"
            className={styles.clearAllBtn}
            onClick={() => setFileQueue([])}
          >
            {multiLabels.clearAll}
          </button>
        )}

        {cameraOverlay}

        {internalError && (
          <div className={styles.errorMessage} role="alert">{internalError}</div>
        )}
      </div>
    );

    const content = multiple ? renderMultiMode() : renderSingleMode();

    if (errorBoundary) {
      return <FileUploadErrorBoundary>{content}</FileUploadErrorBoundary>;
    }

    return content;
  },
);

FileUpload.displayName = "FileUpload";

export default FileUpload;
