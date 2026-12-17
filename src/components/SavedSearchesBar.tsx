import { useState } from 'react';
import { Bookmark, BookmarkPlus, RotateCcw, X } from 'lucide-react';
import { SavedSearchPreset } from '../types/marketplace';

interface SavedSearchesBarProps {
  savedSearches: SavedSearchPreset[];
  activeTab: 'requests' | 'trips';
  searchQuery: string;
  selectedCountry: string;
  selectedCategory: string;
  sortBy: 'latest' | 'commission_desc' | 'weight_desc';
  onApplyPreset: (preset: SavedSearchPreset) => void;
  onSaveCurrent: (label: string) => void;
  onDeletePreset: (id: string) => void;
  onResetFilters: () => void;
}

export function SavedSearchesBar({
  savedSearches,
  activeTab,
  searchQuery,
  selectedCountry,
  selectedCategory,
  sortBy,
  onApplyPreset,
  onSaveCurrent,
  onDeletePreset,
  onResetFilters,
}: SavedSearchesBarProps) {
  const [isNaming, setIsNaming] = useState(false);
  const [customLabel, setCustomLabel] = useState('');

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedCountry !== 'الكل' ||
    selectedCategory !== 'الكل' ||
    sortBy !== 'latest';

  const isPresetActive = (preset: SavedSearchPreset) =>
    preset.tab === activeTab &&
    preset.searchQuery.trim() === searchQuery.trim() &&
    preset.selectedCountry === selectedCountry &&
    (activeTab === 'trips' || preset.selectedCategory === selectedCategory) &&
    preset.sortBy === sortBy;

  const alreadySaved = savedSearches.some(isPresetActive);

  const suggestLabel = () => {
    const parts: string[] = [];
    if (searchQuery.trim()) parts.push(searchQuery.trim());
    if (selectedCountry !== 'الكل') parts.push(selectedCountry);
    if (activeTab === 'requests' && selectedCategory !== 'الكل') {
      parts.push(selectedCategory);
    }
    if (parts.length === 0) {
      return activeTab === 'requests' ? 'بحث طلبات مخصص' : 'بحث رحلات مخصص';
    }
    return parts.join(' · ');
  };

  const handleOpenNaming = () => {
    setCustomLabel(suggestLabel());
    setIsNaming(true);
  };

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalLabel = customLabel.trim() || suggestLabel();
    onSaveCurrent(finalLabel);
    setCustomLabel('');
    setIsNaming(false);
  };

  return (
    <div className="pt-3 border-t border-[#F0EAE0] flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#4A6066] inline-flex items-center gap-1.5 ml-1">
            <Bookmark className="w-3.5 h-3.5 text-[#8F6B30]" />
            <span>عمليات البحث المحفوظة:</span>
          </span>

          {savedSearches.length === 0 ? (
            <span className="text-xs text-[#4A6066]">
              لا توجد عمليات بحث محفوظة بعد — اختر مدينة أو تصنيفاً واضغط حفظ للوصول السريع.
            </span>
          ) : (
            savedSearches.map((preset) => {
              const active = isPresetActive(preset);
              return (
                <div
                  key={preset.id}
                  className={`inline-flex items-center rounded-lg border text-xs transition-colors ${
                    active
                      ? 'border-[#114B55] bg-[#FAF5EB] text-[#114B55]'
                      : 'border-[#E6DFD1] bg-[#FAF8F3] text-[#102A30] hover:border-[#C7A163] hover:bg-white'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onApplyPreset(preset)}
                    className="px-2.5 py-1.5 font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <span>{preset.label}</span>
                    <span className="text-[10px] font-normal text-[#4A6066]">
                      · {preset.tab === 'requests' ? 'طلبات' : 'رحلات'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePreset(preset.id)}
                    aria-label={`حذف البحث المحفوظ ${preset.label}`}
                    className="pl-2 pr-1 py-1.5 text-[#4A6066] hover:text-red-700 transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {hasActiveFilters && !alreadySaved && !isNaming && (
            <button
              type="button"
              onClick={handleOpenNaming}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#114B55] bg-[#F5EFE3] hover:bg-[#EDE3D0] border border-[#E6DFD1] rounded-lg transition-colors whitespace-nowrap"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              <span>حفظ البحث الحالي</span>
            </button>
          )}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#4A6066] hover:text-[#102A30] hover:bg-[#FAF8F3] rounded-lg transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>إعادة ضبط</span>
            </button>
          )}
        </div>
      </div>

      {isNaming && (
        <form
          onSubmit={handleSaveSubmit}
          className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-[#FAF8F3] border border-[#C7A163]"
        >
          <input
            type="text"
            required
            autoFocus
            value={customLabel}
            onChange={(e) => setCustomLabel(e.target.value)}
            placeholder="اسم البحث المحفوظ (مثال: شحنات شينزين السريعة)"
            className="flex-1 min-w-[200px] px-3 py-1.5 text-xs border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
          />
          <button
            type="submit"
            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#114B55] hover:bg-[#0D3B43] rounded-lg transition-colors whitespace-nowrap"
          >
            حفظ في المفضلة
          </button>
          <button
            type="button"
            onClick={() => setIsNaming(false)}
            className="px-3 py-1.5 text-xs font-medium text-[#4A6066] hover:bg-[#F5EFE3] rounded-lg transition-colors whitespace-nowrap"
          >
            إلغاء
          </button>
        </form>
      )}
    </div>
  );
}
