/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Loader2, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppComparisonModal } from './components/AppComparisonModal';
import { AppsDatabaseView } from './components/AppsDatabaseView';
import { AuthGate } from './components/AuthGate';
import { ConfirmDialog } from './components/ConfirmDialog';
import { DashboardView } from './components/DashboardView';
import { FHDetailView } from './components/FHDetailView';
import { FHFormModal } from './components/FHFormModal';
import { FHListView } from './components/FHListView';
import { OfferFormModal, type OfferFormSavePayload } from './components/OfferFormModal';
import { OffersListView, type QuickUpdateOfferPayload } from './components/OffersListView';
import { PriceComparisonView } from './components/PriceComparisonView';
import { PricelistImportModal } from './components/PricelistImportModal';
import { SaveToast, type SaveToastState } from './components/SaveToast';
import { Sidebar } from './components/Sidebar';
import { TagManagerView } from './components/TagManagerView';
import { TopNav } from './components/TopNav';
import { APP_CATALOG } from './data/appCatalog';
import {
  apiBulkApplyMargin,
  apiBulkCreateOffers,
  apiBulkDeleteOffers,
  apiBulkUpdateOffersReview,
  apiCreateFH,
  apiCreateOffer,
  apiCreateTag,
  apiDeleteFH,
  apiDeleteOffer,
  apiDeleteTag,
  apiImportDatabase,
  apiUpdateFH,
  apiUpdateOffer,
  apiUpdateTag,
  fetchDatabase,
  type AuthSession,
  type BulkCreateOfferPayload,
} from './lib/api';
import {
  DatabaseState,
  FH,
  NavSection,
  Offer,
  QrisParsedInfo,
  TagDefinition,
} from './types';
import {
  getStoredReviewThresholdDays,
  isOfferNeedsReview,
  saveReviewThresholdDays,
} from './utils/storage';

export default function App() {
  const [session, setSession] = useState<AuthSession | null>(null);

  const [db, setDb] = useState<DatabaseState>({
    fhs: [],
    offers: [],
    tagDefinitions: [],
  });
  const [loadingDb, setLoadingDb] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [saveToast, setSaveToast] = useState<SaveToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [selectedFhId, setSelectedFhId] = useState<string | null>(null);
  const [compareAppName, setCompareAppName] = useState<string | null>(null);
  const [globalQuery, setGlobalQuery] = useState('');

  // Configurable period (days) before an offer is flagged "Needs Review" (persisted locally)
  const [reviewThresholdDays, setReviewThresholdDays] = useState(() =>
    getStoredReviewThresholdDays(14)
  );
  const [fhFavoriteSignal, setFhFavoriteSignal] = useState(0);

  // FH Modal State
  const [fhModalOpen, setFhModalOpen] = useState(false);
  const [editingFH, setEditingFH] = useState<FH | null>(null);

  // Offer Modal State
  const [offerModalOpen, setOfferModalOpen] = useState(false);
  const [editingOffer, setEditingOffer] = useState<Offer | null>(null);
  const [duplicatingOffer, setDuplicatingOffer] = useState<Offer | null>(null);
  const [defaultOfferFhId, setDefaultOfferFhId] = useState<string | undefined>(undefined);
  const [defaultOfferAppName, setDefaultOfferAppName] = useState<string | undefined>(undefined);

  // Bulk Pricelist Import Modal State
  const [pricelistImportOpen, setPricelistImportOpen] = useState(false);
  const [defaultImportFhId, setDefaultImportFhId] = useState<string | undefined>(undefined);

  // Delete Confirmation State
  const [pendingDeleteFH, setPendingDeleteFH] = useState<FH | null>(null);
  const [pendingDeleteOffer, setPendingDeleteOffer] = useState<Offer | null>(null);
  const [pendingBulkDeleteOfferIds, setPendingBulkDeleteOfferIds] = useState<string[] | null>(
    null
  );

  const showSaveToast = useCallback((state: SaveToastState, autoDismissMs?: number) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setSaveToast(state);
    if (autoDismissMs) {
      toastTimerRef.current = window.setTimeout(() => {
        setSaveToast(null);
        toastTimerRef.current = null;
      }, autoDismissMs);
    }
  }, []);

  const loadFromServer = useCallback(async (token: string) => {
    setLoadingDb(true);
    setLoadError(null);
    try {
      const data = await fetchDatabase(token);
      setDb(data);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Gagal memuat data dari server.';
      if (message.toLowerCase().includes('unauthorized')) {
        setSession(null);
        return;
      }
      setLoadError(message);
    } finally {
      setLoadingDb(false);
    }
  }, []);

  useEffect(() => {
    if (session) {
      void loadFromServer(session.token);
    }
  }, [session, loadFromServer]);

  const runAutoSave = useCallback(
    async <T,>(action: (token: string) => Promise<T>): Promise<T | null> => {
      if (!session) return null;
      showSaveToast({ status: 'saving', message: 'Menyimpan...' });
      try {
        const result = await action(session.token);
        showSaveToast({ status: 'saved', message: 'Data Tersimpan' }, 2600);
        return result;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Gagal menyimpan data.';
        if (message.toLowerCase().includes('unauthorized')) {
          setSession(null);
          return null;
        }
        showSaveToast(
          {
            status: 'error',
            message,
          },
          4000
        );
        return null;
      }
    },
    [session, showSaveToast]
  );

  const existingAppNames = useMemo(() => {
    const set = new Set<string>();
    APP_CATALOG.forEach((a) => set.add(a.name));
    db.offers.forEach((o) => {
      if (o.appName.trim()) set.add(o.appName.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [db.offers]);

  const selectedFH = useMemo(
    () => db.fhs.find((f) => f.id === selectedFhId) || null,
    [db.fhs, selectedFhId]
  );

  const favoriteCount = useMemo(
    () => db.fhs.filter((f) => f.isFavorite).length,
    [db.fhs]
  );

  const needsReviewCount = useMemo(
    () => db.offers.filter((o) => isOfferNeedsReview(o, reviewThresholdDays)).length,
    [db.offers, reviewThresholdDays]
  );

  const navigateTo = (section: NavSection) => {
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickFilterFavorites = () => {
    setFhFavoriteSignal((prev) => prev + 1);
    setActiveSection('fh-list');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openFHDetail = (fhId: string) => {
    setSelectedFhId(fhId);
    setActiveSection('fh-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openAddFH = () => {
    setEditingFH(null);
    setFhModalOpen(true);
  };

  const openEditFH = (fh: FH) => {
    setEditingFH(fh);
    setFhModalOpen(true);
  };

  const handleReviewThresholdChange = (days: number) => {
    setReviewThresholdDays(days);
    saveReviewThresholdDays(days);
  };

  const openAddOffer = (preselectedFhId?: string, preselectedAppName?: string) => {
    setEditingOffer(null);
    setDuplicatingOffer(null);
    setDefaultOfferFhId(preselectedFhId);
    setDefaultOfferAppName(preselectedAppName);
    setOfferModalOpen(true);
  };

  const openEditOffer = (offer: Offer) => {
    setEditingOffer(offer);
    setDuplicatingOffer(null);
    setDefaultOfferFhId(offer.fhId);
    setDefaultOfferAppName(undefined);
    setOfferModalOpen(true);
  };

  const openDuplicateOffer = (offer: Offer) => {
    setEditingOffer(null);
    setDuplicatingOffer(offer);
    setDefaultOfferFhId(offer.fhId);
    setDefaultOfferAppName(undefined);
    setOfferModalOpen(true);
  };

  const openPricelistImport = (preselectedFhId?: string) => {
    setDefaultImportFhId(preselectedFhId);
    setPricelistImportOpen(true);
  };

  const syncNewTagsFromFH = useCallback(
    async (fhTags: string[]) => {
      if (!session || fhTags.length === 0) return;
      const known = new Set(
        (db.tagDefinitions || []).map((t) => t.name.trim().toLowerCase())
      );
      const hasUnknown = fhTags.some((t) => !known.has(t.trim().toLowerCase()));
      if (hasUnknown) {
        try {
          const fresh = await fetchDatabase(session.token);
          setDb(fresh);
        } catch {
          // Ignore background refresh errors
        }
      }
    },
    [session, db.tagDefinitions]
  );

  const handleSaveFH = async (data: Omit<FH, 'id' | 'createdAt' | 'updatedAt'>) => {
    if (editingFH) {
      const targetId = editingFH.id;
      const updated = await runAutoSave((t) => apiUpdateFH(t, targetId, data));
      if (updated) {
        setDb((prev) => ({
          ...prev,
          fhs: prev.fhs.map((item) => (item.id === targetId ? updated : item)),
        }));
        setFhModalOpen(false);
        setEditingFH(null);
        void syncNewTagsFromFH(updated.tags);
      }
    } else {
      const created = await runAutoSave((t) => apiCreateFH(t, data));
      if (created) {
        setDb((prev) => ({
          ...prev,
          fhs: [created, ...prev.fhs],
        }));
        setFhModalOpen(false);
        setEditingFH(null);
        void syncNewTagsFromFH(created.tags);
      }
    }
  };

  const handleSaveOffer = async (data: OfferFormSavePayload) => {
    if (editingOffer) {
      const targetId = editingOffer.id;
      const updated = await runAutoSave((t) => apiUpdateOffer(t, targetId, data));
      if (updated) {
        setDb((prev) => ({
          ...prev,
          offers: prev.offers.map((item) => (item.id === targetId ? updated : item)),
        }));
        setOfferModalOpen(false);
        setEditingOffer(null);
        setDuplicatingOffer(null);
        setDefaultOfferFhId(undefined);
        setDefaultOfferAppName(undefined);
      }
    } else {
      const createPayload: Omit<Offer, 'id' | 'createdAt' | 'updatedAt'> = {
        ...data,
        sellingPrice: data.sellingPrice ?? undefined,
        markupPercent: data.markupPercent ?? undefined,
      };
      const created = await runAutoSave((t) => apiCreateOffer(t, createPayload));
      if (created) {
        setDb((prev) => ({
          ...prev,
          offers: [created, ...prev.offers],
        }));
        setOfferModalOpen(false);
        setEditingOffer(null);
        setDuplicatingOffer(null);
        setDefaultOfferFhId(undefined);
        setDefaultOfferAppName(undefined);
      }
    }
  };

  const handleBulkCreateOffers = async (
    fhId: string,
    items: BulkCreateOfferPayload[]
  ): Promise<boolean> => {
    const result = await runAutoSave((t) => apiBulkCreateOffers(t, fhId, items));
    if (!result) return false;
    setDb((prev) => ({
      ...prev,
      offers: [...result.offers, ...prev.offers],
    }));
    return true;
  };

  const handleQuickUpdateOffer = async (
    offerId: string,
    updates: QuickUpdateOfferPayload
  ) => {
    const updated = await runAutoSave((t) => apiUpdateOffer(t, offerId, updates));
    if (updated) {
      setDb((prev) => ({
        ...prev,
        offers: prev.offers.map((item) => (item.id === offerId ? updated : item)),
      }));
    }
  };

  const handleBulkApplyMargin = async (
    offerIds: string[],
    markupPercent: number,
    rounding: 'none' | '500' | '1000'
  ): Promise<boolean> => {
    const result = await runAutoSave((t) =>
      apiBulkApplyMargin(t, offerIds, markupPercent, rounding, true)
    );
    if (!result) return false;
    const updatedMap = new Map(result.offers.map((o) => [o.id, o]));
    setDb((prev) => ({
      ...prev,
      offers: prev.offers.map((offer) => updatedMap.get(offer.id) || offer),
    }));
    return true;
  };

  const handleMarkOfferReviewed = async (offer: Offer) => {
    const updated = await runAutoSave((t) =>
      apiUpdateOffer(t, offer.id, { costPrice: offer.costPrice })
    );
    if (updated) {
      setDb((prev) => ({
        ...prev,
        offers: prev.offers.map((item) => (item.id === offer.id ? updated : item)),
      }));
    }
  };

  const handleToggleFavorite = async (fhId: string) => {
    const target = db.fhs.find((f) => f.id === fhId);
    if (!target) return;
    const nextFav = !target.isFavorite;
    const updated = await runAutoSave((t) =>
      apiUpdateFH(t, fhId, { isFavorite: nextFav })
    );
    if (updated) {
      setDb((prev) => ({
        ...prev,
        fhs: prev.fhs.map((fh) => (fh.id === fhId ? updated : fh)),
      }));
    }
  };

  const handleUpdateQris = async (
    fhId: string,
    qrisImage: string,
    qrisData?: QrisParsedInfo
  ) => {
    const updated = await runAutoSave((t) =>
      apiUpdateFH(t, fhId, { qrisImage, qrisData: qrisData ?? null })
    );
    if (updated) {
      setDb((prev) => ({
        ...prev,
        fhs: prev.fhs.map((fh) => (fh.id === fhId ? updated : fh)),
      }));
    }
  };

  const confirmDeleteFH = async () => {
    if (!pendingDeleteFH) return;
    const targetId = pendingDeleteFH.id;
    const deleted = await runAutoSave((t) => apiDeleteFH(t, targetId));
    if (deleted) {
      setDb((prev) => ({
        fhs: prev.fhs.filter((fh) => fh.id !== targetId),
        offers: prev.offers.filter((offer) => offer.fhId !== targetId),
      }));
      if (selectedFhId === targetId) {
        setSelectedFhId(null);
        setActiveSection('fh-list');
      }
      setPendingDeleteFH(null);
    }
  };

  const confirmDeleteOffer = async () => {
    if (!pendingDeleteOffer) return;
    const targetId = pendingDeleteOffer.id;
    const deleted = await runAutoSave((t) => apiDeleteOffer(t, targetId));
    if (deleted) {
      setDb((prev) => ({
        ...prev,
        offers: prev.offers.filter((offer) => offer.id !== targetId),
      }));
      setPendingDeleteOffer(null);
    }
  };

  const handleBulkReviewOffers = async (
    offerIds: string[],
    status: 'reviewed' | 'needs_review'
  ): Promise<boolean> => {
    const result = await runAutoSave((t) =>
      apiBulkUpdateOffersReview(t, offerIds, status, reviewThresholdDays)
    );
    if (!result) return false;
    const updatedMap = new Map(result.offers.map((o) => [o.id, o]));
    setDb((prev) => ({
      ...prev,
      offers: prev.offers.map((offer) => updatedMap.get(offer.id) || offer),
    }));
    return true;
  };

  const confirmBulkDeleteOffers = async () => {
    if (!pendingBulkDeleteOfferIds || pendingBulkDeleteOfferIds.length === 0) return;
    const targetIds = pendingBulkDeleteOfferIds;
    const result = await runAutoSave((t) => apiBulkDeleteOffers(t, targetIds));
    if (result) {
      const deletedSet = new Set(
        result.deletedIds.length > 0 ? result.deletedIds : targetIds
      );
      setDb((prev) => ({
        ...prev,
        offers: prev.offers.filter((offer) => !deletedSet.has(offer.id)),
      }));
      setPendingBulkDeleteOfferIds(null);
    }
  };

  const handleImportDatabase = async (
    incoming: DatabaseState,
    mode: 'replace' | 'merge'
  ) => {
    const synced = await runAutoSave((t) => apiImportDatabase(t, incoming, mode));
    if (synced) {
      setDb(synced);
      if (mode === 'replace') {
        setSelectedFhId(null);
      }
    }
  };

  const handleCreateTag = async (input: {
    name: string;
    color: string;
  }): Promise<TagDefinition | null> => {
    const created = await runAutoSave((t) => apiCreateTag(t, input));
    if (created) {
      setDb((prev) => ({
        ...prev,
        tagDefinitions: [...(prev.tagDefinitions || []), created],
      }));
      return created;
    }
    return null;
  };

  const handleUpdateTag = async (
    tagId: string,
    input: { name?: string; color?: string }
  ): Promise<boolean> => {
    const updated = await runAutoSave((t) => apiUpdateTag(t, tagId, input));
    if (updated) {
      setDb((prev) => ({
        ...prev,
        fhs: updated.fhs,
        tagDefinitions: (prev.tagDefinitions || []).map((item) =>
          item.id === tagId ? updated.tag : item
        ),
      }));
      return true;
    }
    return false;
  };

  const handleDeleteTag = async (tagId: string): Promise<boolean> => {
    const result = await runAutoSave((t) => apiDeleteTag(t, tagId));
    if (result) {
      setDb((prev) => ({
        ...prev,
        fhs: result.fhs,
        tagDefinitions: (prev.tagDefinitions || []).filter(
          (item) => item.id !== tagId
        ),
      }));
      return true;
    }
    return false;
  };

  const handleSignOut = () => {
    setSession(null);
    setDb({ fhs: [], offers: [], tagDefinitions: [] });
    setSelectedFhId(null);
    setLoadError(null);
    setSaveToast(null);
  };

  if (!session) {
    return <AuthGate onAuthenticated={setSession} />;
  }

  return (
    <div className="min-h-screen flex bg-[#FFFBF7] text-[#352630]">
      <Sidebar
        activeSection={activeSection}
        favoriteCount={favoriteCount}
        needsReviewCount={needsReviewCount}
        userEmail={session.email}
        onNavigate={navigateTo}
        onQuickFilterFavorites={handleQuickFilterFavorites}
        onSignOut={handleSignOut}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopNav
          activeSection={activeSection}
          globalQuery={globalQuery}
          userEmail={session.email}
          onGlobalQueryChange={setGlobalQuery}
          onNavigate={navigateTo}
          onAddFH={openAddFH}
          onAddOffer={() => openAddOffer()}
          onSignOut={handleSignOut}
        />

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {loadingDb ? (
            <div className="p-14 rounded-2xl bg-white border border-[#EFE1E7] flex flex-col items-center justify-center gap-3 text-sm text-[#755F6D]">
              <Loader2 className="w-6 h-6 animate-spin text-[#7A284A]" />
              <span>Memuat data dari server...</span>
            </div>
          ) : loadError ? (
            <div className="p-10 rounded-2xl bg-white border border-[#EFE1E7] text-center space-y-4">
              <p className="text-sm text-[#7A284A] font-medium">{loadError}</p>
              <button
                type="button"
                onClick={() => void loadFromServer(session.token)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#7A284A] hover:bg-[#611E3A] rounded-xl cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Coba Muat Ulang
              </button>
            </div>
          ) : (
            <>
              {activeSection === 'dashboard' && (
                <DashboardView
                  fhs={db.fhs}
                  offers={db.offers}
                  tagDefinitions={db.tagDefinitions || []}
                  globalQuery={globalQuery}
                  reviewThresholdDays={reviewThresholdDays}
                  onReviewThresholdChange={handleReviewThresholdChange}
                  onNavigate={navigateTo}
                  onSelectFH={openFHDetail}
                  onCompareApp={setCompareAppName}
                  onAddFH={openAddFH}
                  onAddOffer={() => openAddOffer()}
                  onOpenImportPricelist={() => openPricelistImport()}
                  onImportDatabase={handleImportDatabase}
                  onQuickFilterFavorites={handleQuickFilterFavorites}
                />
              )}

              {activeSection === 'fh-list' && (
                <FHListView
                  fhs={db.fhs}
                  offers={db.offers}
                  tagDefinitions={db.tagDefinitions || []}
                  globalQuery={globalQuery}
                  quickFavoriteSignal={fhFavoriteSignal}
                  onSelectFH={openFHDetail}
                  onEditFH={openEditFH}
                  onDeleteFH={setPendingDeleteFH}
                  onAddOfferForFH={(fhId) => openAddOffer(fhId)}
                  onToggleFavorite={handleToggleFavorite}
                  onAddFH={openAddFH}
                />
              )}

              {activeSection === 'fh-detail' && selectedFH && (
                <FHDetailView
                  fh={selectedFH}
                  offers={db.offers.filter((o) => o.fhId === selectedFH.id)}
                  tagDefinitions={db.tagDefinitions || []}
                  globalQuery={globalQuery}
                  reviewThresholdDays={reviewThresholdDays}
                  onBack={() => navigateTo('fh-list')}
                  onEditFH={openEditFH}
                  onDeleteFH={setPendingDeleteFH}
                  onToggleFavorite={handleToggleFavorite}
                  onUpdateQris={handleUpdateQris}
                  onAddOfferForFH={(fhId) => openAddOffer(fhId)}
                  onOpenImportPricelistForFH={(fhId) => openPricelistImport(fhId)}
                  onEditOffer={openEditOffer}
                  onDuplicateOffer={openDuplicateOffer}
                  onQuickUpdateOffer={handleQuickUpdateOffer}
                  onBulkApplyMargin={handleBulkApplyMargin}
                  onMarkReviewed={handleMarkOfferReviewed}
                  onDeleteOffer={setPendingDeleteOffer}
                  onCompareApp={setCompareAppName}
                />
              )}

              {activeSection === 'fh-detail' && !selectedFH && (
                <div className="p-10 text-center rounded-2xl bg-white border border-[#EFE1E7] space-y-3">
                  <p className="text-sm text-[#755F6D]">Data FH tidak ditemukan.</p>
                  <button
                    type="button"
                    onClick={() => navigateTo('fh-list')}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#7A284A] rounded-xl cursor-pointer"
                  >
                    Kembali ke Database FH
                  </button>
                </div>
              )}

              {activeSection === 'compare' && (
                <PriceComparisonView
                  offers={db.offers}
                  fhs={db.fhs}
                  tagDefinitions={db.tagDefinitions || []}
                  globalQuery={globalQuery}
                  reviewThresholdDays={reviewThresholdDays}
                  onSelectFH={openFHDetail}
                  onAddOfferForApp={(appName) => openAddOffer(undefined, appName || undefined)}
                  onMarkReviewed={handleMarkOfferReviewed}
                />
              )}

              {activeSection === 'offers' && (
                <OffersListView
                  offers={db.offers}
                  fhs={db.fhs}
                  tagDefinitions={db.tagDefinitions || []}
                  globalQuery={globalQuery}
                  reviewThresholdDays={reviewThresholdDays}
                  onReviewThresholdChange={handleReviewThresholdChange}
                  onSelectFH={openFHDetail}
                  onCompareApp={setCompareAppName}
                  onAddOffer={() => openAddOffer()}
                  onOpenImportPricelist={() => openPricelistImport()}
                  onEditOffer={openEditOffer}
                  onDuplicateOffer={openDuplicateOffer}
                  onQuickUpdateOffer={handleQuickUpdateOffer}
                  onMarkReviewed={handleMarkOfferReviewed}
                  onDeleteOffer={setPendingDeleteOffer}
                  onBulkReviewOffers={handleBulkReviewOffers}
                  onBulkApplyMargin={handleBulkApplyMargin}
                  onBulkDeleteOffers={setPendingBulkDeleteOfferIds}
                />
              )}

              {activeSection === 'apps' && (
                <AppsDatabaseView
                  offers={db.offers}
                  fhs={db.fhs}
                  globalQuery={globalQuery}
                  onSelectFH={openFHDetail}
                  onAddOfferForApp={(appName) => openAddOffer(undefined, appName)}
                  onEditOffer={openEditOffer}
                  onDeleteOffer={setPendingDeleteOffer}
                />
              )}

              {activeSection === 'tag-manager' && (
                <TagManagerView
                  tagDefinitions={db.tagDefinitions || []}
                  fhs={db.fhs}
                  globalQuery={globalQuery}
                  onCreateTag={handleCreateTag}
                  onUpdateTag={handleUpdateTag}
                  onDeleteTag={handleDeleteTag}
                />
              )}
            </>
          )}
        </main>

        <footer className="border-t border-[#EFE1E7] py-5 px-4 sm:px-6 lg:px-8 text-center text-xs text-[#755F6D]">
          Nana&apos;s FH Database · Workspace supplier &amp; harga modal pribadi
        </footer>
      </div>

      {/* Corner Auto-Save Notification */}
      <SaveToast toast={saveToast} onDismiss={() => setSaveToast(null)} />

      {/* Modals */}
      <FHFormModal
        isOpen={fhModalOpen}
        editingFH={editingFH}
        tagDefinitions={db.tagDefinitions || []}
        onClose={() => {
          setFhModalOpen(false);
          setEditingFH(null);
        }}
        onSave={handleSaveFH}
        onDelete={setPendingDeleteFH}
      />

      <OfferFormModal
        isOpen={offerModalOpen}
        editingOffer={editingOffer}
        duplicatingOffer={duplicatingOffer}
        defaultFhId={defaultOfferFhId}
        defaultAppName={defaultOfferAppName}
        fhs={db.fhs}
        existingAppNames={existingAppNames}
        onClose={() => {
          setOfferModalOpen(false);
          setEditingOffer(null);
          setDuplicatingOffer(null);
          setDefaultOfferFhId(undefined);
          setDefaultOfferAppName(undefined);
        }}
        onSave={handleSaveOffer}
        onRequestAddFH={openAddFH}
      />

      <PricelistImportModal
        isOpen={pricelistImportOpen}
        fhs={db.fhs}
        defaultFhId={defaultImportFhId}
        existingAppNames={existingAppNames}
        onClose={() => {
          setPricelistImportOpen(false);
          setDefaultImportFhId(undefined);
        }}
        onConfirmImport={handleBulkCreateOffers}
      />

      <AppComparisonModal
        appName={compareAppName}
        offers={db.offers}
        fhs={db.fhs}
        tagDefinitions={db.tagDefinitions || []}
        onClose={() => setCompareAppName(null)}
        onSelectFH={openFHDetail}
      />

      <ConfirmDialog
        isOpen={Boolean(pendingDeleteFH)}
        title="Hapus Data FH?"
        message={
          pendingDeleteFH
            ? `Data "${pendingDeleteFH.name}" beserta seluruh penawaran aplikasi yang terhubung dengannya akan dihapus permanen dari database.`
            : ''
        }
        confirmLabel="Hapus FH"
        onConfirm={confirmDeleteFH}
        onCancel={() => setPendingDeleteFH(null)}
      />

      <ConfirmDialog
        isOpen={Boolean(pendingDeleteOffer)}
        title="Hapus Penawaran?"
        message={
          pendingDeleteOffer
            ? `Penawaran "${pendingDeleteOffer.appName} (${pendingDeleteOffer.accountType})" akan dihapus dari daftar.`
            : ''
        }
        confirmLabel="Hapus Penawaran"
        onConfirm={confirmDeleteOffer}
        onCancel={() => setPendingDeleteOffer(null)}
      />

      <ConfirmDialog
        isOpen={Boolean(pendingBulkDeleteOfferIds && pendingBulkDeleteOfferIds.length > 0)}
        title={`Hapus ${pendingBulkDeleteOfferIds?.length ?? 0} Penawaran Terpilih?`}
        message={
          pendingBulkDeleteOfferIds
            ? `Sebanyak ${pendingBulkDeleteOfferIds.length} penawaran yang dipilih akan dihapus permanen dari database.`
            : ''
        }
        confirmLabel={`Hapus ${pendingBulkDeleteOfferIds?.length ?? 0} Penawaran`}
        onConfirm={confirmBulkDeleteOffers}
        onCancel={() => setPendingBulkDeleteOfferIds(null)}
      />
    </div>
  );
}
