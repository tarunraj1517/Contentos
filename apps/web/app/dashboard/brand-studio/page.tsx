"use client";
import { useEffect, useState } from "react";
import { api } from "../../../lib/api";

const FONTS = ["Plus Jakarta Sans", "Montserrat", "Poppins", "Inter", "Oswald", "Instrument Serif"];
const PRESETS = [
  { id: "bold-highlight", label: "Bold Highlight" },
  { id: "clean-box", label: "Clean Box" },
  { id: "editorial-minimal", label: "Editorial Minimal" },
  { id: "karaoke-pop", label: "Karaoke Pop" },
];

export default function BrandStudioPage() {
  const [kits, setKits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [brandName, setBrandName] = useState("");
  const [handle, setHandle] = useState("");
  const [primaryColor, setPrimaryColor] = useState("#1D4ED8");
  const [secondaryColor, setSecondaryColor] = useState("#F59E0B");
  const [fontName, setFontName] = useState("Plus Jakarta Sans");
  const [logoUrl, setLogoUrl] = useState("");
  const [logoPosition, setLogoPosition] = useState("top-right");
  const [defaultAspectRatio, setDefaultAspectRatio] = useState("9:16");
  const [captionPreset, setCaptionPreset] = useState("bold-highlight");
  const [watermarkText, setWatermarkText] = useState("");

  async function loadKits() {
    setLoading(true);
    setError("");
    try {
      const res = await api.brandKits.list();
      setKits(res.brandKits || []);
    } catch (err: any) {
      setError(err.status === 401 ? "Please log in to manage Brand Kits." : err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadKits();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!brandName.trim()) return;
    setSaving(true);
    setError("");
    try {
      await api.brandKits.create({
        brandName: brandName.trim(),
        handle: handle.trim(),
        primaryColor,
        secondaryColor,
        fontName,
        logoUrl: logoUrl.trim(),
        logoPosition,
        defaultAspectRatio,
        captionPreset,
        watermarkText: watermarkText.trim(),
      });
      setBrandName("");
      setHandle("");
      setLogoUrl("");
      setWatermarkText("");
      await loadKits();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleSetDefault(id: string) {
    await api.brandKits.update(id, { isDefault: true });
    await loadKits();
  }

  async function handleDelete(id: string, name: string) {
    if (!window.confirm(`Delete Brand Kit "${name}"?`)) return;
    await api.brandKits.remove(id);
    await loadKits();
  }

  return (
    <main className="p-8 bg-[#0D0F14] flex-1 space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Brand Studio</h1>
        <p className="text-sm text-[#8F98AD] mt-1">
          Create separate reusable Brand Kits for each YouTube channel, Instagram page, or agency client.
        </p>
      </div>

      <form onSubmit={handleCreate} className="bg-[#141821] border border-[#232938] rounded-xl p-6 space-y-5 max-w-4xl">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-mono text-[#8F98AD] mb-1">BRAND / CHANNEL NAME</label>
            <input
              type="text"
              required
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              placeholder="Mystic Theory India"
              className="w-full bg-[#0D0F14] border border-[#232938] rounded-md px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-mono text-[#8F98AD] mb-1">HANDLE</label>
            <input
              type="text"
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              placeholder="@mystictheory_india"
              className="w-full bg-[#0D0F14] border border-[#232938] rounded-md px-3 py-2 text-sm text-white"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-mono text-[#8F98AD] mb-1">PRIMARY COLOR</label>
            <div className="flex items-center gap-2 bg-[#0D0F14] border border-[#232938] rounded-md px-2 py-1.5">
              <input type="color" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} className="h-6 w-8 bg-transparent" />
              <span className="text-xs font-mono">{primaryColor}</span>
            </div>
          </div>
          <div>
            <label className="block text-xs font-mono text-[#8F98AD] mb-1">HIGHLIGHT COLOR</label>
            <div className="flex items-center gap-2 bg-[#0D0F14] border border-[#232938] rounded-md px-2 py-1.5">
              <input type="color" value={secondaryColor} onChange={(e) => setSecondaryColor(e.target.value)} className="h-6 w-8 bg-transparent" />
              <span className="text-xs font-mono">{secondaryColor}</span>
            </div>
          </div>
          <div>
            <label className="block text-xs font-mono text-[#8F98AD] mb-1">FONT</label>
            <select
              value={fontName}
              onChange={(e) => setFontName(e.target.value)}
              className="w-full bg-[#0D0F14] border border-[#232938] rounded-md px-3 py-2 text-sm text-white"
            >
              {FONTS.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-mono text-[#8F98AD] mb-1">DEFAULT ASPECT</label>
            <select
              value={defaultAspectRatio}
              onChange={(e) => setDefaultAspectRatio(e.target.value)}
              className="w-full bg-[#0D0F14] border border-[#232938] rounded-md px-3 py-2 text-sm text-white"
            >
              <option value="9:16">9:16</option>
              <option value="1:1">1:1</option>
              <option value="4:5">4:5</option>
              <option value="16:9">16:9</option>
            </select>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-mono text-[#8F98AD] mb-1">CAPTION PRESET</label>
            <select
              value={captionPreset}
              onChange={(e) => setCaptionPreset(e.target.value)}
              className="w-full bg-[#0D0F14] border border-[#232938] rounded-md px-3 py-2 text-sm text-white"
            >
              {PRESETS.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-mono text-[#8F98AD] mb-1">LOGO POSITION</label>
            <select
              value={logoPosition}
              onChange={(e) => setLogoPosition(e.target.value)}
              className="w-full bg-[#0D0F14] border border-[#232938] rounded-md px-3 py-2 text-sm text-white"
            >
              <option value="top-right">Top Right</option>
              <option value="top-left">Top Left</option>
              <option value="bottom-right">Bottom Right</option>
              <option value="bottom-left">Bottom Left</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-mono text-[#8F98AD] mb-1">WATERMARK / LOGO URL (OPTIONAL)</label>
            <input
              type="text"
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="https://.../logo.png"
              className="w-full bg-[#0D0F14] border border-[#232938] rounded-md px-3 py-2 text-sm text-white"
            />
          </div>
        </div>

        {error && (
          <div className="text-xs text-red-300 bg-red-950/50 border border-red-800/60 rounded-md p-3">{error}</div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-sm font-medium px-5 py-2.5 rounded-md"
        >
          {saving ? "Saving Brand Kit..." : "+ Save Brand Kit"}
        </button>
      </form>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold">Saved Brand Kits ({kits.length})</h2>
        {loading ? (
          <p className="text-xs font-mono text-[#8F98AD]">Loading brand kits...</p>
        ) : !kits.length ? (
          <div className="bg-[#141821] border border-[#232938] rounded-lg p-8 text-sm text-[#8F98AD]">
            No Brand Kits saved yet. Create one above to apply consistent logos, colors, and caption styles in Clip Editor.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {kits.map((k) => (
              <div key={k._id} className="bg-[#141821] border border-[#232938] rounded-xl p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-base">{k.brandName}</h3>
                    {k.isDefault && (
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#1D4ED8]/25 text-[#93C5FD]">
                        Default
                      </span>
                    )}
                  </div>
                  {k.handle && <p className="text-xs font-mono text-[#8F98AD] mt-0.5">{k.handle}</p>}
                  <div className="flex items-center gap-2 mt-4">
                    <span className="h-5 w-5 rounded border border-white/15" style={{ backgroundColor: k.primaryColor }} />
                    <span className="h-5 w-5 rounded border border-white/15" style={{ backgroundColor: k.secondaryColor }} />
                    <span className="text-xs text-[#C5CCD9] ml-1">{k.fontName} • {k.defaultAspectRatio}</span>
                  </div>
                  <p className="text-xs font-mono text-[#8F98AD] mt-2">
                    Preset: {k.captionPreset} • Logo: {k.logoPosition}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-[#232938] flex items-center justify-between text-xs">
                  {!k.isDefault ? (
                    <button onClick={() => handleSetDefault(k._id)} className="text-[#93C5FD] hover:underline">
                      Set as Default
                    </button>
                  ) : (
                    <span className="text-[#8F98AD]">Active default</span>
                  )}
                  <button onClick={() => handleDelete(k._id, k.brandName)} className="text-[#8F98AD] hover:text-red-400">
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
