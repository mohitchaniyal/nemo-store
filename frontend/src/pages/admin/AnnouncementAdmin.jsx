import { useEffect, useState } from "react";
import { siteSettingsApi } from "../../services/adminService";

const DEFAULT_TEXT = "Inauguration Sale – 40% Off on All Products";

export default function AnnouncementAdmin() {
  const [text, setText] = useState(DEFAULT_TEXT);
  const [enabled, setEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await siteSettingsApi.get();
      setText(data.announcement_text || DEFAULT_TEXT);
      setEnabled(Boolean(data.announcement_enabled));
    } catch (err) {
      setError(err.message || "Failed to load announcement");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const data = await siteSettingsApi.update({
        announcement_text: text.trim(),
        announcement_enabled: enabled,
      });
      setText(data.announcement_text || DEFAULT_TEXT);
      setEnabled(Boolean(data.announcement_enabled));
      setSuccess("Announcement saved. Store header will show the updated text.");
    } catch (err) {
      setError(err.message || "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="text-gray-500 py-12 text-center">Loading…</div>;
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Announcement</h1>
        <p className="text-gray-500 text-sm mt-1">
          Update the header promo strip for seasons, festivals, and sales.
        </p>
      </div>

      {error && (
        <div className="mb-4 bg-red-50 text-red-700 text-sm px-4 py-3 rounded-lg border border-red-100">
          {error}
        </div>
      )}
      {success && (
        <div className="mb-4 bg-green-50 text-green-700 text-sm px-4 py-3 rounded-lg border border-green-100">
          {success}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl border border-gray-200 p-6 max-w-xl space-y-5"
      >
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => {
              setEnabled(e.target.checked);
              setSuccess("");
            }}
            className="h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
          />
          <span className="text-sm font-medium text-gray-800">
            Show announcement bar on storefront
          </span>
        </label>

        <div>
          <label
            htmlFor="announcement_text"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Announcement text
          </label>
          <input
            id="announcement_text"
            type="text"
            maxLength={200}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setSuccess("");
            }}
            className="w-full px-3 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
            placeholder="e.g. Diwali Sale – Extra 20% Off"
          />
          <p className="text-xs text-gray-400 mt-1">{text.length}/200</p>
        </div>

        <div className="rounded-lg overflow-hidden border border-gray-100">
          <p className="text-xs text-gray-500 px-3 py-2 bg-gray-50 border-b border-gray-100">
            Preview
          </p>
          {enabled && text.trim() ? (
            <div className="bg-brand-500 text-white text-xs text-center py-2 font-medium tracking-wide">
              {text.trim()}
            </div>
          ) : (
            <div className="text-xs text-gray-400 text-center py-3">
              Banner hidden
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-brand-500 hover:bg-brand-600 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
        >
          {saving ? "Saving…" : "Save announcement"}
        </button>
      </form>
    </div>
  );
}
