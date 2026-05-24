import { useState, useRef, useEffect, useCallback } from "react";
import { useBrowser } from "./useBrowser";
import type { CameraView, CropArea, FileUploadLabels } from "../Types/types";

interface UseCameraOptions {
  capture?: "user" | "environment";
  onFileSelect: (file: File | null) => Promise<void>;
  setStatus: (status: "idle" | "uploading" | "complete" | "error") => void;
  onError?: (error: string) => void;
  labels: FileUploadLabels;
}

const compressImage = async (
  file: File,
  options: { maxWidth: number; maxHeight: number; quality: number; mimeType: string } = {
    maxWidth: 1920,
    maxHeight: 1920,
    quality: 0.85,
    mimeType: "image/jpeg",
  },
): Promise<File> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    if (!ctx) {
      reject(new Error("Could not get canvas context"));
      return;
    }

    img.onload = () => {
      let { width, height } = img;

      if (width > options.maxWidth || height > options.maxHeight) {
        const ratio = Math.min(
          options.maxWidth / width,
          options.maxHeight / height,
        );
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }

      canvas.width = width;
      canvas.height = height;

      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          URL.revokeObjectURL(img.src);
          if (blob) {
            const compressedFile = new File([blob], file.name, {
              type: options.mimeType,
              lastModified: Date.now(),
            });
            resolve(compressedFile);
          } else {
            reject(new Error("Compression failed - could not create blob"));
          }
        },
        options.mimeType,
        options.quality,
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(img.src);
      reject(new Error("Could not load image"));
    };
    img.src = URL.createObjectURL(file);
  });
};

export function useCamera({
  capture,
  onFileSelect,
  setStatus,
  onError,
  labels,
}: UseCameraOptions) {
  const { isBrowser } = useBrowser();
  const [cameraView, setCameraView] = useState<CameraView>("none");
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<"user" | "environment">(
    capture || "environment",
  );
  const [flashEnabled, setFlashEnabled] = useState<boolean>(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [videoReady, setVideoReady] = useState<boolean>(false);
  const [cameraLoading, setCameraLoading] = useState<boolean>(false);

  const [cropCompleteArea, setCropCompleteArea] = useState<CropArea | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const capturedBlobRef = useRef<Blob | null>(null);

  const isCameraSupported = useCallback((): boolean => {
    if (!isBrowser) return false;
    return !!navigator.mediaDevices && !!navigator.mediaDevices.getUserMedia;
  }, [isBrowser]);

  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
    setVideoReady(false);
  }, [stream]);

  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [stream]);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
      setVideoReady(false);

      const video = videoRef.current;
      const onLoadedMetadata = () => {
        setVideoReady(true);
        setCameraView("preview");
      };
      video.addEventListener("loadedmetadata", onLoadedMetadata);

      return () => {
        video.removeEventListener("loadedmetadata", onLoadedMetadata);
      };
    }
  }, [stream]);

  const handleCameraClick = async (
    e: React.MouseEvent<HTMLButtonElement>,
  ) => {
    e.stopPropagation();

    if (!isCameraSupported()) {
      cameraInputRef.current?.click();
      return;
    }

    try {
      setCameraError(null);
      setCameraView("loading");
      setCameraLoading(true);
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: facingMode,
          width: { ideal: 1920 },
          height: { ideal: 1920 },
        },
      });
      setStream(mediaStream);
      setCameraLoading(false);
    } catch (err) {
      console.error("Camera error:", err);
      setCameraError(labels.cameraError);
      setCameraLoading(false);
      cameraInputRef.current?.click();
    }
  };

  const cancelCamera = () => {
    stopCamera();
    setCameraView("none");
    setCapturedImage(null);
    setCameraLoading(false);
  };

  const toggleCamera = async () => {
    const newFacingMode =
      facingMode === "environment" ? "user" : "environment";
    setFacingMode(newFacingMode);

    if (stream) {
      stopCamera();
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: newFacingMode },
        });
        setStream(mediaStream);
      } catch (err) {
        setCameraError("Could not switch camera");
        setCameraView("none");
      }
    }
  };

  const toggleFlash = async () => {
    if (stream) {
      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack && "getCapabilities" in videoTrack) {
        const capabilities = videoTrack.getCapabilities();
        if (capabilities && "torch" in capabilities) {
          try {
            await videoTrack.applyConstraints({
              advanced: [
                { torch: !flashEnabled } as unknown as MediaTrackConstraintSet,
              ],
            });
            setFlashEnabled(!flashEnabled);
          } catch (err) {
            console.error("Torch toggle failed:", err);
          }
        }
      }
    }
  };

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;

    const width = video.videoWidth || 1920;
    const height = video.videoHeight || 1080;
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (facingMode === "user") {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }

    ctx.drawImage(video, 0, 0);

    const imageData = canvas.toDataURL("image/jpeg", 0.9);
    setCapturedImage(imageData);

    canvas.toBlob(
      (blob) => {
        capturedBlobRef.current = blob;
      },
      "image/jpeg",
      0.9,
    );

    setCameraView("captured");
    stopCamera();
  };

  const retakePhoto = async () => {
    setCapturedImage(null);
    capturedBlobRef.current = null;
    setVideoReady(false);
    setCameraLoading(true);

    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode },
      });
      setStream(mediaStream);
      setCameraLoading(false);
    } catch (err) {
      setCameraError("Could not restart camera");
      setCameraLoading(false);
    }
  };

  const confirmPhoto = () => {
    if (!capturedImage) return;
    setCameraView("crop");
  };

  const cancelCrop = () => {
    setCameraView("captured");
    setCropCompleteArea(null);
  };

  const applyCrop = async () => {
    if (!capturedImage || !cropCompleteArea) return;

    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error("Could not load image for crop"));
        image.src = capturedImage;
      });

      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not get canvas context");

      const { x, y, width, height } = cropCompleteArea;
      canvas.width = width;
      canvas.height = height;
      ctx.drawImage(img, x, y, width, height, 0, 0, width, height);

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((b) => {
          if (b) resolve(b);
          else reject(new Error("Could not create cropped blob"));
        }, "image/jpeg", 0.9);
      });

      const file = new File([blob], `photo_${Date.now()}.jpg`, {
        type: "image/jpeg",
      });

      const compressedFile = await compressImage(file, {
        maxWidth: 1920,
        maxHeight: 1920,
        quality: 0.85,
        mimeType: "image/jpeg",
      });

      setCameraView("none");
      setCapturedImage(null);
      capturedBlobRef.current = null;
      setCropCompleteArea(null);

      setStatus("uploading");
      await onFileSelect(compressedFile);
      setStatus("complete");
    } catch (err) {
      console.error("Crop processing error:", err);
      setStatus("error");
    }
  };

  const videoTrack = stream?.getVideoTracks()[0];
  const torchSupported = videoTrack
    ? !!(
        videoTrack.getCapabilities?.() as { torch?: boolean }
      )?.torch
    : false;

  return {
    stream,
    cameraView,
    facingMode,
    flashEnabled,
    capturedImage,
    cameraError,
    videoReady,
    cameraLoading,
    videoRef,
    canvasRef,
    cameraInputRef,
    torchSupported,
    cropCompleteArea,
    handleCameraClick,
    cancelCamera,
    toggleCamera,
    toggleFlash,
    capturePhoto,
    retakePhoto,
    confirmPhoto,
    cancelCrop,
    applyCrop,
    setCropCompleteArea,
  };
}
