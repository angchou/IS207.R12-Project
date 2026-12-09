import { useState } from "react";
import { ImageOff, Upload, Link2, Loader2 } from "lucide-react";
import { uploadAdminImageApi } from "../../api/adminApi";

const INPUT_CLASS =
  "w-full pl-10 pr-3.5 py-2.5 border border-[var(--border-divider)] bg-[var(--bg-main)] text-base sm:text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--btn-primary-default)]";

// Ảnh thu nhỏ dùng chung trong các bảng Admin, tự chuyển sang ô placeholder khi không có ảnh hoặc ảnh lỗi
export function ImageThumbnail({ src, alt, sizeClass = "w-12 h-12" }) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        className={`${sizeClass} shrink-0 bg-[var(--bg-hero)] border border-[var(--border-divider)] text-[var(--text-muted)] flex items-center justify-center`}
      >
        <ImageOff size={18} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setHasError(true)}
      className={`${sizeClass} shrink-0 object-cover border border-[var(--border-divider)] bg-[var(--bg-subtle)]`}
    />
  );
}

// Ô nhập ảnh: dán URL hoặc tải file thật lên Laravel public storage
export default function ImageInputField({
  value = "",
  onChange,
  previewAlt,
  uploadFolder = "catalog",
}) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploading(true);
    setUploadError("");
    try {
      const res = await uploadAdminImageApi(file, uploadFolder);
      if (res?.data?.url) {
        onChange(res.data.url);
      }
    } catch (err) {
      const msg =
        err?.response?.data?.errors?.image?.[0] ||
        err?.response?.data?.message ||
        "Failed to upload image. Please check file format (JPG/PNG/WEBP, max 4MB).";
      setUploadError(msg);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex items-start gap-3">
      <ImageThumbnail
        key={value}
        src={value}
        alt={previewAlt}
        sizeClass="w-16 h-16"
      />
      <div className="flex-1 min-w-0 space-y-2">
        <div className="relative">
          <Link2
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
          />
          <input
            type="text"
            value={value}
            onChange={(e) => {
              setUploadError("");
              onChange(e.target.value);
            }}
            placeholder="https://images.unsplash.com/..."
            className={INPUT_CLASS}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold uppercase text-[var(--text-secondary)] border-2 border-[var(--border-divider)] hover:border-[var(--btn-primary-default)] hover:text-[var(--btn-primary-default)] transition-colors ${
              uploading ? "opacity-60 cursor-wait" : "cursor-pointer"
            }`}
          >
            {uploading ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Upload size={14} />
            )}
            {uploading ? "Uploading..." : "Upload Image"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={uploading}
              onChange={handleImageUpload}
              className="hidden"
            />
          </label>
          {uploadError && (
            <span className="text-[11px] font-bold text-[var(--status-error)]">
              {uploadError}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
