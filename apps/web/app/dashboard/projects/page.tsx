"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "../../../lib/api";

export default function ProjectsPage() {
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [folderFilter, setFolderFilter] = useState("");

  // New project form
  const [title, setTitle] = useState("");
  const [folder, setFolder] = useState("General");
  const [tagsText, setTagsText] = useState("");
  const [creating, setCreating] = useState(false);

  async function loadProjects() {
    setLoading(true);
    setError("");
    try {
      const res = await api.projects.list({
        q: search || undefined,
        folder: folderFilter || undefined,
      });
      setProjects(res.projects || []);
    } catch (err: any) {
      setError(err.status === 401 ? "Please log in first to manage your projects." : err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProjects();
  }, [folderFilter]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setCreating(true);
    setError("");
    try {
      const tags = tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      await api.projects.create({ title: title.trim(), folder: folder.trim() || "General", tags });
      setTitle("");
      setTagsText("");
      await loadProjects();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  }

  async function handleDuplicate(id: string) {
    await api.projects.duplicate(id);
    await loadProjects();
  }

  async function handleArchive(id: string) {
    await api.projects.update(id, { status: "archived" });
    await loadProjects();
  }

  async function handleDelete(id: string, name: string) {
    if (!window.confirm(`Delete "${name}" and queue cleanup of its S3 files?`)) return;
    await api.projects.remove(id);
    await loadProjects();
  }

  return (
    <main className="p-8 bg-[#0D0F14] flex-1 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
          <p className="text-sm text-[#8F98AD] mt-1">
            Organize every long-form video, its AI clips, captions, and brand kit in one place.
          </p>
        </div>
      </div>

      {/* Create Project Bar */}
      <form
        onSubmit={handleCreate}
        className="bg-[#141821] border border-[#232938] rounded-lg p-5 grid md:grid-cols-12 gap-3 items-end"
      >
        <div className="md:col-span-5">
          <label className="block text-xs font-mono text-[#8F98AD] mb-1">PROJECT TITLE</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Podcast Episode 01"
            className="w-full bg-[#0D0F14] border border-[#232938] rounded-md px-3 py-2 text-sm text-white"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs font-mono text-[#8F98AD] mb-1">FOLDER</label>
          <input
            type="text"
            value={folder}
            onChange={(e) => setFolder(e.target.value)}
            placeholder="Podcasts"
            className="w-full bg-[#0D0F14] border border-[#232938] rounded-md px-3 py-2 text-sm text-white"
          />
        </div>
        <div className="md:col-span-3">
          <label className="block text-xs font-mono text-[#8F98AD] mb-1">TAGS (comma-separated)</label>
          <input
            type="text"
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
            placeholder="hindi, shorts, youtube"
            className="w-full bg-[#0D0F14] border border-[#232938] rounded-md px-3 py-2 text-sm text-white"
          />
        </div>
        <div className="md:col-span-2">
          <button
            type="submit"
            disabled={creating}
            className="w-full bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-medium py-2 rounded-md"
          >
            {creating ? "Creating..." : "+ Create"}
          </button>
        </div>
      </form>

      {/* Search & Filter */}
      <div className="flex flex-wrap gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && loadProjects()}
          placeholder="Search projects..."
          className="bg-[#141821] border border-[#232938] rounded-md px-3 py-2 text-sm text-white w-64"
        />
        <button
          onClick={loadProjects}
          className="border border-[#232938] bg-[#141821] hover:bg-[#1A202E] text-xs font-mono px-4 py-2 rounded-md"
        >
          Search
        </button>
        {folderFilter && (
          <button
            onClick={() => setFolderFilter("")}
            className="text-xs font-mono text-[#93C5FD] px-3 py-2"
          >
            Clear folder: {folderFilter}
          </button>
        )}
      </div>

      {error && (
        <div className="text-xs text-red-300 bg-red-950/50 border border-red-800/60 rounded-md p-3">
          {error}{" "}
          <Link href="/login" className="underline text-white ml-2">
            Go to Login
          </Link>
        </div>
      )}

      {/* Projects List */}
      {loading ? (
        <p className="text-xs font-mono text-[#8F98AD]">Loading projects...</p>
      ) : !projects.length ? (
        <div className="bg-[#141821] border border-[#232938] rounded-lg p-10 text-center text-sm text-[#8F98AD]">
          No projects found. Create your first project above.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((p) => (
            <div key={p._id} className="bg-[#141821] border border-[#232938] rounded-lg p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <button
                    onClick={() => setFolderFilter(p.folder)}
                    className="text-[11px] font-mono text-[#93C5FD] hover:underline"
                  >
                    {p.folder || "General"}
                  </button>
                  <span className="text-[11px] font-mono uppercase px-2 py-0.5 rounded bg-[#1E2433] text-[#C5CCD9]">
                    {p.status}
                  </span>
                </div>
                <h2 className="font-semibold text-base mt-2">{p.title}</h2>
                {p.tags?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {p.tags.map((t: string) => (
                      <span key={t} className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#0D0F14] text-[#8F98AD]">
                        #{t}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-5 pt-4 border-t border-[#232938] flex flex-wrap items-center justify-between gap-2 text-xs">
                <Link
                  href={`/dashboard/ai-studio?projectId=${p._id}`}
                  className="bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-medium px-3 py-1.5 rounded"
                >
                  Open AI Studio
                </Link>
                <div className="flex items-center gap-3 text-[#8F98AD]">
                  <button onClick={() => handleDuplicate(p._id)} className="hover:text-white">
                    Duplicate
                  </button>
                  <button onClick={() => handleArchive(p._id)} className="hover:text-white">
                    Archive
                  </button>
                  <button onClick={() => handleDelete(p._id, p.title)} className="hover:text-red-400">
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
