import React, { useState, useRef } from "react";
import Cropper from "react-cropper";
import type { ReactCropperElement } from "react-cropper";
import "cropperjs/dist/cropper.css";
import type { CameraView, CropArea, FileUploadLabels } from "../Types/types";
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
  onApplyCrop: (cropArea: CropArea) => void;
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
}) => {
  const [showFlash, setShowFlash] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(0.5);
  const cropperRef = useRef<ReactCropperElement>(null);

  const handleCapture = () => {
    setShowFlash(true);
    setTimeout(() => setShowFlash(false), 300);
    onCapture();
  };

  const handleApplyCrop = () => {
    const cropper = cropperRef.current?.cropper;
    if (!cropper) return;
    const { x, y, width, height } = cropper.getData(true);
    onApplyCrop({ x, y, width, height });
  };

  const handleZoomChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = parseFloat(e.target.value);
    setZoomLevel(v);
    cropperRef.current?.cropper.zoomTo(1 + v * 2);
  };

  if (cameraView === "none") return null;

  if (cameraView === "crop" && capturedImage) {
    return (
      <div className={styles.cropWrapper}>
        <label className={styles.label}>{labels.cropTitle}</label>
        <div className={styles.cropContainer}>
          <Cropper
            ref={cropperRef}
            src={capturedImage}
            style={{ height: 420, width: "100%" }}
            viewMode={1}
            dragMode="move"
            autoCropArea={0.85}
            guides={true}
            cropBoxMovable={true}
            cropBoxResizable={true}
            zoomable={true}
            zoomOnTouch={true}
            zoomOnWheel={true}
            wheelZoomRatio={0.1}
            toggleDragModeOnDblclick={false}
            background={false}
          />
        </div>
        <div className={styles.zoomSlider}>
          <button
            type="button"
            className={styles.zoomBtn}
            onClick={() => cropperRef.current?.cropper.zoom(-0.1)}
            aria-label="Zoom out"
          >
            −
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={zoomLevel}
            onChange={handleZoomChange}
            className={styles.zoomRange}
            aria-label="Zoom level"
          />
          <button
            type="button"
            className={styles.zoomBtn}
            onClick={() => cropperRef.current?.cropper.zoom(0.1)}
            aria-label="Zoom in"
          >
            +
          </button>
        </div>
        <div className={styles.cropActionsBar}>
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
            onClick={handleApplyCrop}
          >
            {icons.confirm}
            <span>{labels.cropSave}</span>
          </button>
        </div>
        {cameraError && (
          <div className={styles.cameraError}>{cameraError}</div>
        )}
      </div>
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
