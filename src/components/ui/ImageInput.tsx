"use client";

import { useEffect, useRef, useState } from "react";
import { Modal } from "./Modal";

const MAX_BYTES = 100 * 1024;

interface Props {
  id?: string;
  /** A picked file, or null. */
  value: File | null | undefined;
  /** URL of the image already saved. */
  currentUrl?: string | null;
  onChange: (file: File | null) => void;
  disabled?: boolean;
  captureLabel?: string;
}

function usePreview(file: File | null | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file) {
      queueMicrotask(() => setUrl(null));
      return;
    }
    const next = URL.createObjectURL(file);
    queueMicrotask(() => setUrl(next));
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return file ? url : null;
}

/** Draws a frame to a JPEG under 100 KB, lowering quality and size until it fits. */
async function frameToFile(video: HTMLVideoElement): Promise<File | null> {
  const canvas = document.createElement("canvas");
  let width = Math.min(480, video.videoWidth || 480);
  for (let attempt = 0; attempt < 6; attempt++) {
    const height = Math.round(width * ((video.videoHeight || 360) / (video.videoWidth || 480)));
    canvas.width = width;
    canvas.height = height;
    canvas.getContext("2d")?.drawImage(video, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.8 - attempt * 0.1));
    if (blob && blob.size <= MAX_BYTES) return new File([blob], `capture-${Date.now()}.jpg`, { type: "image/jpeg" });
    width = Math.round(width * 0.8);
  }
  return null;
}

function CameraDialog({ onClose, onCapture }: { onClose: () => void; onCapture: (file: File) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let alive = true;
    navigator.mediaDevices
      ?.getUserMedia({ video: true, audio: false })
      .then((s) => {
        if (!alive) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        if (video.current) {
          video.current.srcObject = s;
          void video.current.play();
        }
      })
      .catch(() => alive && setError("The camera could not be opened. Check the browser's camera permission."));
    if (!navigator.mediaDevices) queueMicrotask(() => setError("This browser cannot use a camera here (it needs https)."));
    return () => {
      alive = false;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const take = async () => {
    if (!video.current) return;
    const file = await frameToFile(video.current);
    if (file) onCapture(file);
    else setError("The picture is larger than 100 KB even at low quality.");
  };

  return (
    <Modal
      title="Capture"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-default btn-sm" onClick={onClose}>
            Close
          </button>
          <button type="button" className="btn btn-primary btn-sm" disabled={!!error} onClick={take}>
            Capture
          </button>
        </>
      }
    >
      {error ? <div className="alert alert-danger">{error}</div> : <video ref={video} style={{ width: "100%", background: "#000" }} muted playsInline />}
    </Modal>
  );
}

/** File picker with preview and an optional webcam capture button; refuses files over 100 KB or not jpeg/png. */
export function ImageInput({ id, value, currentUrl, onChange, disabled, captureLabel }: Props) {
  const preview = usePreview(value);
  const [error, setError] = useState<string | null>(null);
  const [camera, setCamera] = useState(false);
  const shown = preview ?? currentUrl ?? null;

  return (
    <div>
      <input
        id={id}
        type="file"
        accept="image/jpeg,image/png"
        disabled={disabled}
        onChange={(e) => {
          const file = e.target.files?.[0] ?? null;
          e.target.value = "";
          if (!file) return;
          if (!["image/jpeg", "image/png"].includes(file.type)) setError("Only JPEG or PNG images are allowed.");
          else if (file.size > MAX_BYTES) setError(`The image is ${Math.ceil(file.size / 1024)} KB; the limit is 100 KB.`);
          else {
            setError(null);
            onChange(file);
          }
        }}
      />
      {captureLabel && !disabled && (
        <button type="button" className="btn btn-default btn-xs" style={{ marginTop: 6 }} onClick={() => setCamera(true)}>
          {captureLabel}
        </button>
      )}
      {error && <div className="field-error">{error}</div>}
      {shown && (
        // eslint-disable-next-line @next/next/no-img-element -- local preview or API image
        <img src={shown} alt="" style={{ display: "block", marginTop: 8, maxWidth: 140, maxHeight: 140, border: "1px solid #ddd" }} />
      )}
      {camera && (
        <CameraDialog
          onClose={() => setCamera(false)}
          onCapture={(file) => {
            setCamera(false);
            setError(null);
            onChange(file);
          }}
        />
      )}
    </div>
  );
}
