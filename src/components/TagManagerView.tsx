import React, { useMemo, useState } from 'react';
import {
  Check,
  Edit2,
  Palette,
  Plus,
  Sparkles,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { FH, TagDefinition } from '../types';
import {
  computeTagColors,
  normalizeHexColor,
  TAG_COLOR_PRESETS,
} from '../utils/storage';
import { ConfirmDialog } from './ConfirmDialog';

interface TagManagerViewProps {
  tagDefinitions: TagDefinition[];
  fhs: FH[];
  globalQuery?: string;
  onCreateTag: (input: { name: string; color: string }) => Promise<TagDefinition | null>;
  onUpdateTag: (
    tagId: string,
    input: { name?: string; color?: string }
  ) => Promise<boolean>;
  onDeleteTag: (tagId: string) => Promise<boolean>;
}

export const TagManagerView: React.FC<TagManagerViewProps> = ({
  tagDefinitions,
  fhs,
  globalQuery = '',
  onCreateTag,
  onUpdateTag,
  onDeleteTag,
}) => {
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState('#F8DDE8');
  const [createError, setCreateError] = useState('');
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState('#F8DDE8');
  const [editError, setEditError] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const [pendingDelete, setPendingDelete] = useState<TagDefinition | null>(null);

  const usageCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const fh of fhs) {
      for (const rawTag of fh.tags || []) {
        const key = rawTag.trim().toLowerCase();
        map.set(key, (map.get(key) || 0) + 1);
      }
    }
    return map;
  }, [fhs]);

  const filteredTags = useMemo(() => {
    const gq = globalQuery.trim().toLowerCase();
    if (!gq) return tagDefinitions;
    return tagDefinitions.filter((t) => t.name.toLowerCase().includes(gq));
  }, [tagDefinitions, globalQuery]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newName.trim().slice(0, 32);
    if (!cleaned) {
      setCreateError('Nama tag wajib diisi.');
      return;
    }
    if (
      tagDefinitions.some(
        (t) => t.name.trim().toLowerCase() === cleaned.toLowerCase()
      )
    ) {
      setCreateError(`Tag "${cleaned}" sudah terdaftar.`);
      return;
    }

    setCreateError('');
    setCreating(true);
    try {
      const created = await onCreateTag({
        name: cleaned,
        color: normalizeHexColor(newColor),
      });
      if (created) {
        setNewName('');
        setNewColor('#F8DDE8');
      }
    } catch (err) {
      setCreateError(
        err instanceof Error ? err.message : 'Gagal menambahkan tag.'
      );
    } finally {
      setCreating(false);
    }
  };

  const startEdit = (tag: TagDefinition) => {
    setEditingId(tag.id);
    setEditName(tag.name);
    setEditColor(normalizeHexColor(tag.color));
    setEditError('');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditError('');
  };

  const handleSaveEdit = async (tagId: string) => {
    const cleaned = editName.trim().slice(0, 32);
    if (!cleaned) {
      setEditError('Nama tag tidak boleh kosong.');
      return;
    }
    if (
      tagDefinitions.some(
        (t) =>
          t.id !== tagId &&
          t.name.trim().toLowerCase() === cleaned.toLowerCase()
      )
    ) {
      setEditError(`Nama tag "${cleaned}" sudah digunakan.`);
      return;
    }

    setEditError('');
    setSavingEdit(true);
    try {
      const ok = await onUpdateTag(tagId, {
        name: cleaned,
        color: normalizeHexColor(editColor),
      });
      if (ok) {
        setEditingId(null);
      }
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : 'Gagal memperbarui tag.'
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    const ok = await onDeleteTag(pendingDelete.id);
    if (ok) {
      if (editingId === pendingDelete.id) {
        setEditingId(null);
      }
      setPendingDelete(null);
    }
  };

  const previewColors = computeTagColors(newColor);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7A284A]">
            <Palette className="w-3.5 h-3.5" />
            <span>Pengaturan Tag Supplier</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#7A284A] tracking-tight mt-0.5">
            Tag Manager
          </h1>
          <p className="text-sm text-[#755F6D] mt-0.5">
            Atur nama dan warna khusus untuk tag supplier. Perubahan langsung diterapkan di seluruh database.
          </p>
        </div>
        <div className="text-xs font-semibold text-[#755F6D] tabular-nums bg-white px-3.5 py-2 rounded-xl border border-[#EFE1E7] self-start sm:self-auto">
          {tagDefinitions.length} tag aktif
        </div>
      </div>

      {/* Add New Tag Card */}
      <section
        aria-label="Tambah tag baru"
        className="p-5 sm:p-6 rounded-2xl bg-white border border-[#EFE1E7] shadow-[0_4px_18px_-6px_rgba(122,40,74,0.05)] space-y-5"
      >
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#ECA9C4]" />
          <h2 className="font-display text-base sm:text-lg font-bold text-[#7A284A]">
            Buat Tag Baru
          </h2>
        </div>

        <form onSubmit={handleCreate} className="space-y-4">
          {createError && (
            <div className="px-4 py-2.5 rounded-xl bg-[#F8DDE8] text-[#7A284A] text-xs font-medium">
              {createError}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Name Input */}
            <div className="lg:col-span-5 space-y-1.5">
              <label
                htmlFor="new-tag-name"
                className="block text-xs font-semibold text-[#352630]"
              >
                Nama Tag <span className="text-[#7A284A]">*</span>
              </label>
              <input
                id="new-tag-name"
                type="text"
                maxLength={32}
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value);
                  setCreateError('');
                }}
                placeholder="Contoh: Fast Response, Langganan, VIP..."
                className="w-full px-3.5 py-2.5 text-sm bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl text-[#352630] focus:outline-none focus:ring-2 focus:ring-[#7A284A]/20 focus:border-[#7A284A]"
              />
            </div>

            {/* Color Swatches & Picker */}
            <div className="lg:col-span-4 space-y-1.5">
              <span className="block text-xs font-semibold text-[#352630]">
                Pilih Warna
              </span>
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {TAG_COLOR_PRESETS.map((preset) => {
                  const active =
                    normalizeHexColor(newColor) === preset.hex.toUpperCase();
                  return (
                    <button
                      key={preset.hex}
                      type="button"
                      onClick={() => setNewColor(preset.hex)}
                      title={preset.label}
                      aria-label={`Pilih warna ${preset.label}`}
                      style={{ backgroundColor: preset.hex }}
                      className={`w-7 h-7 rounded-lg border transition-transform cursor-pointer flex items-center justify-center ${
                        active
                          ? 'ring-2 ring-[#7A284A] ring-offset-2 scale-105 border-[#7A284A]'
                          : 'border-[#352630]/15 hover:scale-105'
                      }`}
                    >
                      {active && (
                        <Check
                          className={`w-3.5 h-3.5 ${
                            preset.hex.toUpperCase() === '#7A284A'
                              ? 'text-white'
                              : 'text-[#352630]'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}

                <label
                  title="Pilih warna kustom"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FFFBF7] border border-[#EFE1E7] hover:border-[#7A284A] text-xs font-mono text-[#352630] cursor-pointer"
                >
                  <input
                    type="color"
                    value={normalizeHexColor(newColor)}
                    onChange={(e) => setNewColor(e.target.value.toUpperCase())}
                    aria-label="Color picker kustom"
                    className="w-4 h-4 rounded border-0 bg-transparent p-0 cursor-pointer"
                  />
                  <span>{normalizeHexColor(newColor)}</span>
                </label>
              </div>
            </div>

            {/* Live Preview & Submit */}
            <div className="lg:col-span-3 space-y-1.5">
              <span className="block text-xs font-semibold text-[#352630]">
                Preview Tampilan
              </span>
              <div className="flex items-center justify-between gap-2.5 pt-0.5">
                <span
                  style={previewColors}
                  className="px-2.5 py-1 text-xs font-semibold rounded-lg border truncate max-w-[140px]"
                >
                  {newName.trim() || 'Contoh Tag'}
                </span>
                <button
                  type="submit"
                  disabled={creating}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#7A284A] hover:bg-[#611E3A] disabled:opacity-60 rounded-xl shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {creating ? 'Menyimpan...' : 'Tambah Tag'}
                </button>
              </div>
            </div>
          </div>
        </form>
      </section>

      {/* Existing Tags List */}
      <section
        aria-label="Daftar tag terdaftar"
        className="rounded-2xl bg-white border border-[#EFE1E7] shadow-[0_4px_18px_-6px_rgba(122,40,74,0.05)] overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-[#EFE1E7] bg-[#FFFBF7] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Tag className="w-4 h-4 text-[#7A284A]" />
            <h2 className="font-display text-base font-bold text-[#352630]">
              Daftar Tag Supplier
            </h2>
          </div>
          <span className="text-xs text-[#755F6D]">
            Mengubah nama tag otomatis memperbarui semua supplier terkait
          </span>
        </div>

        {filteredTags.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#755F6D]">
            {tagDefinitions.length === 0
              ? 'Belum ada tag yang dibuat. Tambahkan tag pertama Anda di atas.'
              : 'Tidak ada tag yang cocok dengan pencarian.'}
          </div>
        ) : (
          <div className="divide-y divide-[#EFE1E7]">
            {filteredTags.map((tag) => {
              const isEditing = editingId === tag.id;
              const usage = usageCounts.get(tag.name.trim().toLowerCase()) || 0;
              const badgeStyle = computeTagColors(tag.color);

              if (isEditing) {
                const editStyle = computeTagColors(editColor);
                return (
                  <div
                    key={tag.id}
                    className="p-4 sm:px-6 bg-[#FFF1BD]/25 space-y-3"
                  >
                    {editError && (
                      <div className="px-3 py-2 rounded-xl bg-[#F8DDE8] text-[#7A284A] text-xs font-medium">
                        {editError}
                      </div>
                    )}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
                      <div className="lg:col-span-4">
                        <label className="sr-only" htmlFor={`edit-tag-${tag.id}`}>
                          Edit nama tag
                        </label>
                        <input
                          id={`edit-tag-${tag.id}`}
                          type="text"
                          maxLength={32}
                          value={editName}
                          onChange={(e) => {
                            setEditName(e.target.value);
                            setEditError('');
                          }}
                          className="w-full px-3 py-2 text-sm bg-white border border-[#7A284A] rounded-xl text-[#352630] focus:outline-none focus:ring-2 focus:ring-[#7A284A]/20"
                        />
                      </div>

                      <div className="lg:col-span-5 flex flex-wrap items-center gap-1.5">
                        {TAG_COLOR_PRESETS.map((preset) => {
                          const active =
                            normalizeHexColor(editColor) === preset.hex.toUpperCase();
                          return (
                            <button
                              key={preset.hex}
                              type="button"
                              onClick={() => setEditColor(preset.hex)}
                              title={preset.label}
                              style={{ backgroundColor: preset.hex }}
                              className={`w-6 h-6 rounded-md border cursor-pointer flex items-center justify-center ${
                                active
                                  ? 'ring-2 ring-[#7A284A] ring-offset-1 border-[#7A284A]'
                                  : 'border-[#352630]/15'
                              }`}
                            >
                              {active && (
                                <Check
                                  className={`w-3 h-3 ${
                                    preset.hex.toUpperCase() === '#7A284A'
                                      ? 'text-white'
                                      : 'text-[#352630]'
                                  }`}
                                />
                              )}
                            </button>
                          );
                        })}
                        <label className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-[#EFE1E7] text-[11px] font-mono text-[#352630] cursor-pointer">
                          <input
                            type="color"
                            value={normalizeHexColor(editColor)}
                            onChange={(e) =>
                              setEditColor(e.target.value.toUpperCase())
                            }
                            aria-label="Edit warna kustom"
                            className="w-3.5 h-3.5 rounded border-0 bg-transparent p-0 cursor-pointer"
                          />
                          <span>{normalizeHexColor(editColor)}</span>
                        </label>
                      </div>

                      <div className="lg:col-span-3 flex items-center justify-between lg:justify-end gap-2">
                        <span
                          style={editStyle}
                          className="px-2.5 py-1 text-xs font-semibold rounded-lg border truncate max-w-[120px]"
                        >
                          {editName.trim() || tag.name}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={savingEdit}
                            onClick={() => void handleSaveEdit(tag.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#7A284A] hover:bg-[#611E3A] rounded-xl cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Simpan
                          </button>
                          <button
                            type="button"
                            onClick={cancelEdit}
                            aria-label="Batal edit"
                            className="p-1.5 text-[#755F6D] bg-white border border-[#EFE1E7] hover:text-[#352630] rounded-xl cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={tag.id}
                  className="p-4 sm:px-6 flex flex-wrap items-center justify-between gap-3 hover:bg-[#FFFBF7] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      style={badgeStyle}
                      className="px-3 py-1 text-xs font-semibold rounded-lg border whitespace-nowrap"
                    >
                      {tag.name}
                    </span>
                    <span className="text-xs font-mono text-[#755F6D] tabular-nums hidden sm:inline">
                      {normalizeHexColor(tag.color)}
                    </span>
                    <span className="text-xs text-[#755F6D] tabular-nums">
                      · {usage} supplier
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(tag)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#352630] bg-[#FFFBF7] border border-[#EFE1E7] hover:border-[#7A284A] hover:text-[#7A284A] rounded-xl transition-colors cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(tag)}
                      aria-label={`Hapus tag ${tag.name}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#7A284A] bg-[#F8DDE8] hover:bg-[#ECA9C4]/70 rounded-xl transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Hapus
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <ConfirmDialog
        isOpen={Boolean(pendingDelete)}
        title="Hapus Tag Supplier?"
        message={
          pendingDelete
            ? (() => {
                const count =
                  usageCounts.get(pendingDelete.name.trim().toLowerCase()) || 0;
                return count > 0
                  ? `Tag "${pendingDelete.name}" saat ini dipakai oleh ${count} supplier. Menghapusnya akan melepas tag ini dari seluruh supplier tersebut.`
                  : `Tag "${pendingDelete.name}" akan dihapus dari daftar pengaturan tag.`;
              })()
            : ''
        }
        confirmLabel="Hapus Tag"
        onConfirm={() => void confirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
};
