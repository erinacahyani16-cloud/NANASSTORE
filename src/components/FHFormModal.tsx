import React, { useEffect, useState } from 'react';
import { Camera, Heart, ImagePlus, Plus, Trash2, X } from 'lucide-react';
import { ContactPlatform, FH, FHStatus, QrisParsedInfo, TagDefinition } from '../types';
import { decodeQrFromImageDataUrl } from '../utils/qrisParser';
import {
  compressQrisImage,
  getTagBadgeProps,
  SUPPLIER_TAG_PRESETS,
} from '../utils/storage';
import { QrisScannerModal } from './QrisScannerModal';

interface FHFormModalProps {
  isOpen: boolean;
  editingFH: FH | null;
  tagDefinitions?: TagDefinition[];
  onClose: () => void;
  onSave: (data: Omit<FH, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onDelete?: (fh: FH) => void;
}

const PLATFORMS: ContactPlatform[] = [
  'Telegram',
  'WhatsApp',
  'X',
  'Instagram',
  'Discord',
  'Lainnya',
];

export const FHFormModal: React.FC<FHFormModalProps> = ({
  isOpen,
  editingFH,
  tagDefinitions = [],
  onClose,
  onSave,
  onDelete,
}) => {
  const [name, setName] = useState('');
  const [adminName, setAdminName] = useState('');
  const [adminUsername, setAdminUsername] = useState('');
  const [contactPlatform, setContactPlatform] = useState<ContactPlatform>('Telegram');
  const [contactLink, setContactLink] = useState('');
  const [groupLink, setGroupLink] = useState('');
  const [groupId, setGroupId] = useState('');
  const [qrisImage, setQrisImage] = useState('');
  const [qrisData, setQrisData] = useState<QrisParsedInfo | undefined>(undefined);
  const [notes, setNotes] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [customTagInput, setCustomTagInput] = useState('');
  const [status, setStatus] = useState<FHStatus>('Aktif');
  const [isFavorite, setIsFavorite] = useState(false);
  const [error, setError] = useState('');
  const [uploadingQris, setUploadingQris] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingFH) {
      setName(editingFH.name);
      setAdminName(editingFH.adminName);
      setAdminUsername(editingFH.adminUsername);
      setContactPlatform(editingFH.contactPlatform);
      setContactLink(editingFH.contactLink);
      setGroupLink(editingFH.groupLink);
      setGroupId(editingFH.groupId);
      setQrisImage(editingFH.qrisImage);
      setQrisData(editingFH.qrisData);
      setNotes(editingFH.notes);
      setTags(editingFH.tags || []);
      setStatus(editingFH.status);
      setIsFavorite(editingFH.isFavorite);
    } else {
      setName('');
      setAdminName('');
      setAdminUsername('');
      setContactPlatform('Telegram');
      setContactLink('');
      setGroupLink('');
      setGroupId('');
      setQrisImage('');
      setQrisData(undefined);
      setNotes('');
      setTags([]);
      setStatus('Aktif');
      setIsFavorite(false);
    }
    setCustomTagInput('');
    setError('');
  }, [isOpen, editingFH]);

  if (!isOpen) return null;

  const toggleTag = (tag: string) => {
    setTags((prev) => {
      const exists = prev.some((t) => t.toLowerCase() === tag.toLowerCase());
      if (exists) {
        return prev.filter((t) => t.toLowerCase() !== tag.toLowerCase());
      }
      if (prev.length >= 12) return prev;
      return [...prev, tag];
    });
  };

  const addCustomTag = () => {
    const cleaned = customTagInput.trim().slice(0, 32);
    if (!cleaned) return;
    if (!tags.some((t) => t.toLowerCase() === cleaned.toLowerCase()) && tags.length < 12) {
      setTags((prev) => [...prev, cleaned]);
    }
    setCustomTagInput('');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Mohon pilih file gambar (PNG, JPG, atau WebP) untuk QRIS.');
      return;
    }
    try {
      setUploadingQris(true);
      setError('');
      const compressed = await compressQrisImage(file);
      const parsed = await decodeQrFromImageDataUrl(compressed);
      setQrisImage(compressed);
      setQrisData(parsed || undefined);
    } catch {
      setError('Gagal memproses gambar QRIS.');
    } finally {
      setUploadingQris(false);
      e.target.value = '';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Nama FH wajib diisi.');
      return;
    }
    if (!adminName.trim()) {
      setError('Nama admin wajib diisi.');
      return;
    }
    onSave({
      name: name.trim(),
      adminName: adminName.trim(),
      adminUsername: adminUsername.trim(),
      contactPlatform,
      contactLink: contactLink.trim(),
      groupLink: groupLink.trim(),
      groupId: groupId.trim(),
      qrisImage,
      qrisData,
      notes: notes.trim(),
      tags,
      status,
      isFavorite,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#352630]/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fh-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-white rounded-3xl border border-[#EFE1E7] shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#EFE1E7] flex items-center justify-between bg-[#FFFBF7]">
          <h2 id="fh-modal-title" className="font-display text-lg font-bold text-[#7A284A]">
            {editingFH ? 'Edit Data Supplier (FH)' : 'Tambah Supplier Baru (FH)'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#755F6D] hover:bg-[#F8DDE8] hover:text-[#7A284A] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-5">
          {error && (
            <div className="px-4 py-3 rounded-xl bg-[#F8DDE8] text-[#7A284A] text-sm font-medium">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="fh-name" className="block text-xs font-semibold text-[#352630]">
                Nama FH <span className="text-[#7A284A]">*</span>
              </label>
              <input
                id="fh-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Mochi Apps Store"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#7A284A]/25 focus:border-[#7A284A]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="fh-admin" className="block text-xs font-semibold text-[#352630]">
                Nama Admin <span className="text-[#7A284A]">*</span>
              </label>
              <input
                id="fh-admin"
                type="text"
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
                placeholder="Contoh: Kak Rara"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#7A284A]/25 focus:border-[#7A284A]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="fh-username" className="block text-xs font-semibold text-[#352630]">
                Username Admin
              </label>
              <input
                id="fh-username"
                type="text"
                value={adminUsername}
                onChange={(e) => setAdminUsername(e.target.value)}
                placeholder="Contoh: @mochiapps_adm"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#7A284A]/25 focus:border-[#7A284A]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="fh-platform" className="block text-xs font-semibold text-[#352630]">
                Platform Kontak
              </label>
              <select
                id="fh-platform"
                value={contactPlatform}
                onChange={(e) => setContactPlatform(e.target.value as ContactPlatform)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#7A284A]/25 focus:border-[#7A284A]"
              >
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="fh-contact-link" className="block text-xs font-semibold text-[#352630]">
                Link Kontak Admin
              </label>
              <input
                id="fh-contact-link"
                type="text"
                value={contactLink}
                onChange={(e) => setContactLink(e.target.value)}
                placeholder="https://t.me/... atau https://wa.me/..."
                className="w-full px-3.5 py-2.5 text-sm bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#7A284A]/25 focus:border-[#7A284A]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="fh-group-link" className="block text-xs font-semibold text-[#352630]">
                Link Grup FH
              </label>
              <input
                id="fh-group-link"
                type="text"
                value={groupLink}
                onChange={(e) => setGroupLink(e.target.value)}
                placeholder="https://t.me/+... atau link grup WA"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#7A284A]/25 focus:border-[#7A284A]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="fh-group-id" className="block text-xs font-semibold text-[#352630]">
                Nomor / ID Grup
              </label>
              <input
                id="fh-group-id"
                type="text"
                value={groupId}
                onChange={(e) => setGroupId(e.target.value)}
                placeholder="Opsional (mis. GRP-01)"
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#7A284A]/25 focus:border-[#7A284A]"
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[#352630]">Status FH</span>
              <div className="grid grid-cols-2 gap-2">
                {(['Aktif', 'Nonaktif'] as FHStatus[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatus(st)}
                    className={`py-2.5 px-3 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                      status === st
                        ? st === 'Aktif'
                          ? 'bg-[#DCEEFF] border-[#B6D9FA] text-[#1C5480]'
                          : 'bg-[#F8DDE8] border-[#ECA9C4] text-[#7A284A]'
                        : 'bg-[#FFFBF7] border-[#EFE1E7] text-[#755F6D] hover:text-[#352630]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Favorite Toggle */}
          <div className="flex items-center justify-between px-4 py-3 rounded-2xl bg-[#F8DDE8]/45 border border-[#ECA9C4]">
            <div className="flex items-center gap-2.5">
              <Heart
                className={`w-4 h-4 ${
                  isFavorite ? 'fill-[#7A284A] text-[#7A284A]' : 'text-[#7A284A]'
                }`}
              />
              <span className="text-sm font-medium text-[#352630]">
                Tandai sebagai Supplier Favorit
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isFavorite}
              onClick={() => setIsFavorite((prev) => !prev)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-colors cursor-pointer ${
                isFavorite
                  ? 'bg-[#7A284A] text-white'
                  : 'bg-white text-[#755F6D] border border-[#EFE1E7]'
              }`}
            >
              {isFavorite ? 'Favorit' : 'Biasa'}
            </button>
          </div>

          {/* Supplier Tags */}
          <div className="space-y-2.5 p-4 rounded-2xl bg-[#FFFBF7] border border-[#EFE1E7]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#352630]">
                Tag Supplier
              </span>
              <span className="text-[11px] text-[#755F6D] tabular-nums">
                {tags.length}/12 dipilih
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(tagDefinitions.length > 0
                ? tagDefinitions.map((t) => t.name)
                : [...SUPPLIER_TAG_PRESETS]
              ).map((preset) => {
                const selected = tags.some(
                  (t) => t.toLowerCase() === preset.toLowerCase()
                );
                const badge = getTagBadgeProps(preset, tagDefinitions);
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => toggleTag(preset)}
                    style={selected ? badge.style : undefined}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                      selected
                        ? badge.className
                        : 'bg-white text-[#755F6D] border-[#EFE1E7] hover:border-[#ECA9C4]'
                    }`}
                  >
                    {selected ? `✓ ${preset}` : `+ ${preset}`}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="text"
                value={customTagInput}
                onChange={(e) => setCustomTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCustomTag();
                  }
                }}
                placeholder="Tambah tag kustom (mis. Stok Lengkap)..."
                className="flex-1 px-3 py-2 text-xs bg-white border border-[#EFE1E7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#7A284A]/20 focus:border-[#7A284A]"
              />
              <button
                type="button"
                onClick={addCustomTag}
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-[#7A284A] bg-[#F8DDE8] hover:bg-[#ECA9C4]/60 rounded-xl cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah
              </button>
            </div>

            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {tags.map((tag) => {
                  const badge = getTagBadgeProps(tag, tagDefinitions);
                  return (
                    <span
                      key={tag}
                      style={badge.style}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border ${badge.className}`}
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => toggleTag(tag)}
                        aria-label={`Hapus tag ${tag}`}
                        className="hover:opacity-75 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  );
                })}
              </div>
            )}
          </div>

          {/* QRIS Upload & Camera Scan */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="block text-xs font-semibold text-[#352630]">
                QRIS Supplier (Kamera atau Upload Gambar)
              </span>
              <button
                type="button"
                onClick={() => setScannerOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#7A284A] bg-[#F8DDE8] hover:bg-[#ECA9C4]/60 rounded-xl transition-colors cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                Scan Kamera
              </button>
            </div>
            {qrisImage ? (
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 rounded-2xl bg-[#FFFBF7] border border-[#EFE1E7]">
                <img
                  src={qrisImage}
                  alt="Preview QRIS FH"
                  className="w-28 h-28 object-contain bg-white rounded-xl border border-[#EFE1E7] p-1"
                />
                <div className="space-y-2">
                  <div className="text-xs text-[#755F6D] space-y-0.5">
                    <p className="font-medium text-[#352630]">
                      {qrisData?.merchantName
                        ? `Merchant: ${qrisData.merchantName}${qrisData.acquirer ? ` (${qrisData.acquirer})` : ''}`
                        : 'Gambar QRIS siap disimpan ke database.'}
                    </p>
                    {qrisData?.nmid && (
                      <p className="font-mono text-[11px]">NMID: {qrisData.nmid}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setScannerOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#7A284A] bg-white border border-[#EFE1E7] rounded-xl hover:bg-[#F8DDE8] cursor-pointer transition-colors"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      Scan Ulang
                    </button>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#7A284A] bg-white border border-[#EFE1E7] rounded-xl hover:bg-[#F8DDE8] cursor-pointer transition-colors">
                      <ImagePlus className="w-3.5 h-3.5" />
                      Ganti Gambar
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="sr-only"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setQrisImage('');
                        setQrisData(undefined);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#755F6D] bg-white border border-[#EFE1E7] rounded-xl hover:text-[#7A284A] cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Hapus QRIS
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center gap-1.5 p-5 rounded-2xl border border-dashed border-[#ECA9C4] bg-[#FFFBF7] hover:bg-[#F8DDE8]/35 transition-colors cursor-pointer text-center">
                <ImagePlus className="w-6 h-6 text-[#7A284A]" />
                <span className="text-sm font-medium text-[#352630]">
                  {uploadingQris ? 'Memproses & memindai gambar...' : 'Klik untuk unggah gambar QRIS'}
                </span>
                <span className="text-xs text-[#755F6D]">
                  Format JPG, PNG, atau WebP · Data QRIS otomatis dibaca
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="fh-notes" className="block text-xs font-semibold text-[#352630]">
              Catatan Pribadi
            </label>
            <textarea
              id="fh-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Jam operasional, ketentuan garansi, kecepatan proses, dll."
              className="w-full px-3.5 py-2.5 text-sm bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#7A284A]/25 focus:border-[#7A284A] resize-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-[#EFE1E7]">
            <div>
              {editingFH && onDelete && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onDelete(editingFH);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#7A284A] bg-[#F8DDE8] hover:bg-[#ECA9C4]/70 rounded-xl transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Hapus Supplier
                </button>
              )}
            </div>
            <div className="flex items-center gap-2.5 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-sm font-medium text-[#755F6D] hover:text-[#352630] hover:bg-[#F8DDE8]/40 rounded-xl transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={uploadingQris}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#7A284A] hover:bg-[#611E3A] disabled:opacity-60 rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                {editingFH ? 'Simpan Perubahan' : 'Simpan Supplier'}
              </button>
            </div>
          </div>
        </form>
      </div>

      <QrisScannerModal
        isOpen={scannerOpen}
        fhName={name.trim() || undefined}
        onClose={() => setScannerOpen(false)}
        onScanSuccess={(result) => {
          setQrisImage(result.qrisImage);
          setQrisData(result.qrisData);
          setScannerOpen(false);
        }}
      />
    </div>
  );
};
