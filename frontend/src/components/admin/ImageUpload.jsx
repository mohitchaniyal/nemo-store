import { useRef, useState } from "react";
import { getImageUrl, uploadImage } from "../../utills/apiClient";

/**
 * Image upload control for admin forms.
 * Stores the public path (/static/<kind>/...) in `value`.
 */
export default function ImageUpload({
  value,
  onChange,
  label = "Image",
  required = false,
  kind = "products",
}) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setUploading(true);
    try {
      const result = await uploadImage(file, kind);
      onChange(result.path);
    } catch (err) {
      setError(err.message || "Upload failed");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const preview = value ? getImageUrl(value) : "";

  return (
    <div className="space-y-2">
      {label && (
        <label className="block text-sm font-medium text-gray-700">{label}</label>
      )}
      {preview && (
        <div className="w-full max-w-[200px] aspect-square rounded-lg overflow-hidden bg-gray-100 border border-gray-200">
          <img src={preview} alt="" className="w-full h-full object-cover" />
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="px-3 py-2 rounded-lg bg-brand-500 hover:bg-brand-600 disabled:opacity-60 text-white text-sm font-medium"
        >
          {uploading ? "Uploading..." : value ? "Replace image" : "Upload image"}
        </button>
        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="text-xs text-red-500 hover:underline"
          >
            Clear
          </button>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFile}
          required={required && !value}
        />
      </div>
      {value && (
        <p className="text-xs text-gray-400 truncate" title={value}>
          {value}
        </p>
      )}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
