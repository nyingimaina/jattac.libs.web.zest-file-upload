export interface CompressionOptions {
  maxWidth: number;
  maxHeight: number;
  quality: number;
  mimeType: string;
}

export type CameraView = "none" | "loading" | "preview" | "captured" | "crop";

export interface CropArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type FileUploadStatus = "idle" | "uploading" | "complete" | "error";

export interface FileUploadLabels {
  browseFiles: string;
  takePhoto: string;
  uploadComplete: string;
  uploadFailed: string;
  uploading: string;
  noFileSelected: string;
  invalidFileType: string;
  cameraError: string;
  retake: string;
  usePhoto: string;
  cancel: string;
  switchCamera: string;
  toggleFlash: string;
  cropTitle: string;
  cropSave: string;
  cropCancel: string;
}

export interface FileUploadRef {
  clearFile: () => void;
  clearAll: () => void;
}

export type FileEntryId = string;
export type FileEntryStatus = "pending" | "uploading" | "complete" | "error";

export interface FileEntry {
  id: FileEntryId;
  file: File;
  status: FileEntryStatus;
  error: string | null;
}

export interface MultiFileUploadLabels {
  addMoreFiles: string;
  removeFile: string;
  filesQueued: string;
  clearAll: string;
  pending: string;
  retryFile: string;
}

export interface FileUploadIcons {
  camera: React.ReactNode;
  browse: React.ReactNode;
  close: React.ReactNode;
  flashOn: React.ReactNode;
  flashOff: React.ReactNode;
  switchCamera: React.ReactNode;
  retake: React.ReactNode;
  confirm: React.ReactNode;
}

export interface FileUploadProps {
  label: string;
  onFileSelect: (file: File | null) => Promise<void>;
  progressPercentage?: number;
  disabled?: boolean;
  accept?: string;
  capture?: "user" | "environment";
  hideCompletionMessage?: boolean;
  onError?: (error: string) => void;
  maxFileSize?: number;
  labels?: Partial<FileUploadLabels>;
  errorBoundary?: boolean;
  successTimeout?: number;
  icons?: Partial<FileUploadIcons>;
  multiple?: boolean;
  onFilesSelect?: (files: File[]) => Promise<void>;
  filesProgress?: Record<FileEntryId, number>;
  maxFiles?: number;
  multiLabels?: Partial<MultiFileUploadLabels>;
}
