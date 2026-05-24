import React, { useState, useCallback } from "react";
import Cropper from "react-easy-crop";
import type { CameraView, CropArea, FileUploadLabels } from "../Types/types";
import type { Area } from "react-easy-crop";
import styles from "../Styles/FileUpload.module.css";
import { MdCameraAlt } from "react-icons/md";

interface CameraCaptureProps {
  cameraView: CameraView;
  facingMode: "user" | "environment";
  flashEnabled: boolean;
  capturedImage: string | null;
  cameraError: string | null;
  cameraLoading: boolean;
  videoRef: React.RefObject<HTMLVideoElement>;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  torchSupported: boolean;
  labels: FileUploadLabels;
  icons: {
    close: React.ReactNode;
    flashOn: React.ReactNode;
    flashOff: React.ReactNode;
    switchCamera: React.ReactNode;
    retake: React.ReactNode;
    confirm: React.ReactNode;
  };
  onCancel: () => void;
  onToggleCamera: () => void;
  onToggleFlash: () => void;
  onCapture: () => void;
  onRetake: () => void;
  onConfirm: () => void;
  onCropCancel: () => void;
  onApplyCrop: () => void;
  onCropComplete: (area: CropArea) => void;
}

const CameraCapture: React.FC<CameraCaptureProps> = ({
  cameraView,
  facingMode,
  flashEnabled,
  capturedImage,
  cameraError,
  cameraLoading,
  videoRef,
  canvasRef,
  torchSupported,
  labels,
  icons,
  onCancel,
  onToggleCamera,
  onToggleFlash,
  onCapture,
  onRetake,
  onConfirm,
  onCropCancel,
  onApplyCrop,
  onCropComplete,
}) => {
  const [showFlash, setShowFlash] = useState(false);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom] = useState(1);

  const handleCapture = () => {
    setShowFlash(true);
    setTimeout(() => setShowFlash(false), 300);
    onCapture();
  };

  const handleCropComplete = useCallback(
    (_: Area, croppedAreaPixels: Area) => {
      onCropComplete({
        x: croppedAreaPixels.x,
        y: croppedAreaPixels.y,
        width: croppedAreaPixels.width,
        height: croppedAreaPixels.height,
      });
    },
    [onCropComplete],
  );

  if (cameraView === "none") return null;

  if (cameraView === "crop" && capturedImage) {
    return (
      <>
        <label className={styles.label}>{labels.cropTitle}</label>
        <div className={styles.cropContainer}>
          <Cropper
            image={capturedImage}
            crop={crop}
            zoom={zoom}
            aspect={undefined}
            onCropChange={setCrop}
            onCropComplete={handleCropComplete}
          />
        </div>
        <div className={styles.capturedActions}>
          <button
            type="button"
            className={styles.retakeBtn}
            onClick={onCropCancel}
          >
            {icons.close}
            <span>{labels.cropCancel}</span>
          </button>
          <button
            type="button"
            className={styles.confirmBtn}
            onClick={onApplyCrop}
          >
            {icons.confirm}
            <span>{labels.cropSave}</span>
          </button>
        </div>
        {cameraError && (
          <div className={styles.cameraError}>{cameraError}</div>
        )}
      </>
    );
  }

  if (cameraView === "captured" && capturedImage) {
    return (
      <>
        <div className={styles.capturedPreview}>
          <img
            src={capturedImage}
            alt="Captured"
            className={styles.capturedImage}
          />
          <div className={styles.capturedActions}>
            <button
              type="button"
              className={styles.retakeBtn}
              onClick={onRetake}
            >
              {icons.retake}
              <span>{labels.retake}</span>
            </button>
            <button
              type="button"
              className={styles.confirmBtn}
              onClick={onConfirm}
            >
              {icons.confirm}
              <span>{labels.usePhoto}</span>
            </button>
          </div>
        </div>
        {cameraError && (
          <div className={styles.cameraError}>{cameraError}</div>
        )}
      </>
    );
  }

  return (
    <>
      <div className={styles.cameraPreview}>
        {cameraLoading ? (
          <div className={styles.cameraLoading}>
            <MdCameraAlt />
            <div className={styles.cameraControls}>
              <button
                type="button"
                className={styles.cameraControlBtn}
                onClick={onCancel}
                title={labels.cancel}
              >
                {icons.close}
              </button>
            </div>
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={styles.cameraVideo}
              style={{
                transform:
                  facingMode === "user" ? "scaleX(-1)" : "none",
              }}
            />
            <div className={styles.cameraControls}>
              <button
                type="button"
                className={styles.cameraControlBtn}
                onClick={onCancel}
                title={labels.cancel}
              >
                {icons.close}
              </button>
              <button
                type="button"
                className={styles.cameraControlBtn}
                onClick={onToggleFlash}
                title={labels.toggleFlash}
                disabled={!torchSupported}
                style={{ opacity: torchSupported ? 1 : 0.4 }}
              >
                {flashEnabled ? icons.flashOn : icons.flashOff}
              </button>
              <button
                type="button"
                className={styles.cameraControlBtn}
                onClick={onToggleCamera}
                title={labels.switchCamera}
              >
                {icons.switchCamera}
              </button>
            </div>
            <button
              type="button"
              className={styles.captureBtn}
              onClick={handleCapture}
            >
              <div className={styles.captureBtnInner} />
            </button>
            {showFlash && <div className={styles.screenFlash} />}
          </>
        )}
        <canvas ref={canvasRef} style={{ display: "none" }} />
      </div>
      {cameraError && (
        <div className={styles.cameraError}>{cameraError}</div>
      )}
    </>
  );
};

export default CameraCapture;
