"use client";
import { useEffect, useState } from "react";
import { api } from "../../../lib/api";

const STATUSES = ["idea", "draft", "editing", "ready", "scheduled", "published"] as const;
const PLATFORMS = [
  { id: "instagram", label: "Instagram Reels" },
  { id: "youtube", label: "YouTube Shorts" },
  { id: "tiktok", label: "TikTok" },
  { id: "linkedin", label: "LinkedIn" },
  { id: "x", label: "X" },
];

export default function ContentCalendarPage() {
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // New calendar item form
  const [title, setTitle] = useState("");
  const [platform, setPlatform] = useState("instagram");
  const [status, setStatus] = useState("scheduled");
  const [scheduledFor, setScheduledFor] = useState("");
  const [caption, setCaption] = useState("");
  const [saving, setSaving] = useState(false);

  // Platform captions generator
  const [genTitle, setGenTitle] = useState("");
  const [genHook, setGenHook] = useState("");
  const [genTone, setGenTone] = useState("Hinglish");
  const [generated, setGenerated] = useState<any>(null);
  const [generating, setGenerating] = useState(false);
  const [copiedKey, setCopiedKey] = useState("");

  async function loadPosts() {
    setLoading(true);
    try {
      const res = await api.calendar.list();
      setPosts(res.posts || []);
    } catch (err: any) {
      setError(err.message || "Failed to load content calendar.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPosts();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await api.calendar.create({
        title: title.trim(),
        platform,
        status,
        scheduledFor: scheduledFor || undefined,
        caption: caption.trim(),
      });
      setTitle("");
      setCaption("");
      setScheduledFor("");
      setNotice("Added to Content Calendar.");
      await loadPosts();
    } catch (err: any) {
      setError(err.message || "Could not create calendar item.");
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(id: string, nextStatus: string) {
    try {
      await api.calendar.update(id, { status: nextStatus });
      setPosts((prev) => prev.map((p) => (p._id === id ? { ...p, status: nextStatus } : p)));
    } catch (err: any) {
      setError(err.message || "Could not update status.");
    }
  }

  async function handleDelete(id: string) {
    try {
      await api.calendar.remove(id);
      setPosts((prev) => prev.filter((p) => p._id !== id));
    } catch (err: any) {
      setError(err.message || "Could not delete item.");
    }
  }

  async function handleGenerateCaptions(e: React.FormEvent) {
    e.preventDefault();
    if (!genTitle.trim()) return;
    setGenerating(true);
    setError("");
    try {
      const res = await api.workspace.platformCaptions({
        title: genTitle.trim(),
        hook: genHook.trim() || undefined,
        tone: genTone,
      });
      setGenerated(res);
    } catch (err: any) {
      setError(err.message || "Failed to generate platform captions.");
    } finally {
      setGenerating(false);
    }
  }

  async function copyText(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(""), 1800);
    } catch {
      setError("Clipboard copy failed. Please copy manually.");
    }
  }

  const visiblePosts = filterStatus === "all" ? posts : posts.filter((p) => p.status === filterStatus);

  return (
    <main className="p-6 md:p-8 max-w-6xl w-full space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-white">Content Calendar</h1>
        <p className="text-sm text-[#8F98AD] mt-1">
          Plan publishing slots from Idea to Published and generate platform-ready captions.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-300">{error}</div>
      )}
      {notice && (
        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-sm text-emerald-300">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Schedule Post Form */}
        <form onSubmit={handleCreate} className="p-5 rounded-xl bg-[#141821] border border-[#232938] space-y-4">
          <h2 className="text-sm font-medium text-white uppercase tracking-wider">Add Scheduled Item</h2>
          <div>
            <label className="block text-xs text-[#8F98AD] mb-1.5">CLIP / POST TITLE</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. 3 Hooks That Doubled Retention"
              required
              className="w-full px-3 py-2 rounded-md bg-[#0D0F14] border border-[#232938] text-sm text-white focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-[#8F98AD] mb-1.5">PLATFORM</label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-[#0D0F14] border border-[#232938] text-sm text-white"
              >
                {PLATFORMS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-[#8F98AD] mb-1.5">STAGE</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-[#0D0F14] border border-[#232938] text-sm text-white"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s.charAt(0).toUpperCase() + s.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-[#8F98AD] mb-1.5">PUBLISH DATE</label>
              <input
                type="datetime-local"
                value={scheduledFor}
                onChange={(e) => setScheduledFor(e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-[#0D0F14] border border-[#232938] text-sm text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#8F98AD] mb-1.5">CAPTION / NOTES</label>
            <textarea
              rows={3}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Paste caption, hashtags, or posting reminder..."
              className="w-full px-3 py-2 rounded-md bg-[#0D0F14] border border-[#232938] text-sm text-white focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-md bg-[#1D4ED8] hover:bg-[#1E40AF] text-sm font-medium text-white disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save to Calendar"}
          </button>
        </form>

        {/* Platform Captions Generator */}
        <div className="p-5 rounded-xl bg-[#141821] border border-[#232938] space-y-4">
          <h2 className="text-sm font-medium text-white uppercase tracking-wider">Platform Captions Generator</h2>
          <form onSubmit={handleGenerateCaptions} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs text-[#8F98AD] mb-1.5">CLIP TOPIC / TITLE</label>
                <input
                  value={genTitle}
                  onChange={(e) => setGenTitle(e.target.value)}
                  placeholder="e.g. Why Most Creators Quit After 10 Reels"
                  required
                  className="w-full px-3 py-2 rounded-md bg-[#0D0F14] border border-[#232938] text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-[#8F98AD] mb-1.5">TONE</label>
                <select
                  value={genTone}
                  onChange={(e) => setGenTone(e.target.value)}
                  className="w-full px-3 py-2 rounded-md bg-[#0D0F14] border border-[#232938] text-sm text-white"
                >
                  <option value="Hinglish">Hinglish</option>
                  <option value="English">English</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs text-[#8F98AD] mb-1.5">OPENING HOOK (OPTIONAL)</label>
              <input
                value={genHook}
                onChange={(e) => setGenHook(e.target.value)}
                placeholder="First line to grab attention..."
                className="w-full px-3 py-2 rounded-md bg-[#0D0F14] border border-[#232938] text-sm text-white"
              />
            </div>
            <button
              type="submit"
              disabled={generating}
              className="px-4 py-2 rounded-md bg-[#1A202E] hover:bg-[#232938] border border-[#2E3648] text-sm font-medium text-white disabled:opacity-50"
            >
              {generating ? "Generating..." : "Generate IG / YT Shorts / TikTok Captions"}
            </button>
          </form>

          {generated && (
            <div className="space-y-3 pt-2 border-t border-[#232938]">
              {[
                { key: "ig", label: "Instagram Reels", text: generated.instagram },
                {
                  key: "yt",
                  label: "YouTube Shorts",
                  text: `${generated.youtubeShorts?.title || ""}\n\n${generated.youtubeShorts?.description || ""}`,
                },
                { key: "tt", label: "TikTok", text: generated.tiktok },
              ].map((block) => (
                <div key={block.key} className="p-3 rounded-lg bg-[#0D0F14] border border-[#232938] space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#C5CCD9]">{block.label}</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setCaption(block.text)}
                        className="text-xs text-[#8F98AD] hover:text-white"
                      >
                        Use in Calendar
                      </button>
                      <button
                        type="button"
                        onClick={() => copyText(block.key, block.text)}
                        className="text-xs text-[#60A5FA] hover:text-white font-mono"
                      >
                        {copiedKey === block.key ? "Copied" : "Copy"}
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-[#9CA3AF] whitespace-pre-line">{block.text}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Pipeline Filter & List */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-medium text-white uppercase tracking-wider">
            Scheduled Pipeline ({visiblePosts.length})
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {["all", ...STATUSES].map((s) => (
              <button
                key={s}
                onClick={() => setFilterStatus(s)}
                className={`px-2.5 py-1 rounded-md text-xs border transition-colors ${
                  filterStatus === s
                    ? "bg-[#1D4ED8]/20 border-[#1D4ED8]/50 text-white"
                    : "bg-[#141821] border-[#232938] text-[#8F98AD] hover:text-white"
                }`}
              >
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="p-6 rounded-xl bg-[#141821] border border-[#232938] text-sm text-[#8F98AD]">
            Loading calendar...
          </div>
        ) : visiblePosts.length === 0 ? (
          <div className="p-8 rounded-xl bg-[#141821] border border-[#232938] text-center text-sm text-[#8F98AD]">
            No posts in this stage yet. Add your first scheduled clip above.
          </div>
        ) : (
          <div className="space-y-3">
            {visiblePosts.map((post) => (
              <div
                key={post._id}
                className="p-4 rounded-xl bg-[#141821] border border-[#232938] flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-white truncate">
                      {post.title || post.clipTitle || "Untitled Post"}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#0D0F14] border border-[#232938] text-[11px] uppercase font-mono text-[#9CA3AF]">
                      {post.platform}
                    </span>
                    <span className="text-xs text-[#8F98AD]">
                      {post.scheduledFor
                        ? new Date(post.scheduledFor).toLocaleString()
                        : post.scheduledAt
                        ? new Date(post.scheduledAt).toLocaleString()
                        : "Unscheduled"}
                    </span>
                  </div>
                  {post.caption && <p className="text-xs text-[#8F98AD] line-clamp-2">{post.caption}</p>}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <select
                    value={post.status}
                    onChange={(e) => handleStatusChange(post._id, e.target.value)}
                    className="px-2.5 py-1.5 rounded-md bg-[#0D0F14] border border-[#232938] text-xs text-white"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s.charAt(0).toUpperCase() + s.slice(1)}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() => handleDelete(post._id)}
                    className="px-2.5 py-1.5 rounded-md bg-[#0D0F14] hover:bg-red-500/15 border border-[#232938] text-xs text-red-300"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
