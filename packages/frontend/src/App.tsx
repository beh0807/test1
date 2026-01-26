import { useState, useEffect, useCallback, useMemo, useLayoutEffect } from 'react';
import type { SearchParams, SearchResponse, Item, Facet, FacetValue } from './contracts/types';
import { apiClient } from './services/ApiSearchClient';
import { uiConfig, TYPE_BY_CATEGORY } from './config/uiConfig';

// CSS 변수 주입
function injectCssVariables() {
  const root = document.documentElement;
  const { colors, filterStyle, modalStyle, cardStyle } = uiConfig;

  // Colors
  root.style.setProperty('--color-background', colors.background);
  root.style.setProperty('--color-text', colors.text);
  root.style.setProperty('--color-text-muted', colors.textMuted);
  root.style.setProperty('--color-text-light', colors.textLight);
  root.style.setProperty('--color-border', colors.border);
  root.style.setProperty('--color-border-light', colors.borderLight);
  root.style.setProperty('--color-primary', colors.primary);
  root.style.setProperty('--color-primary-dark', colors.primaryDark);
  root.style.setProperty('--color-highlight', colors.highlight);
  root.style.setProperty('--color-highlight-text', colors.highlightText);

  // Filter styles
  root.style.setProperty('--filter-font-size', filterStyle.fontSize);
  root.style.setProperty('--filter-count-font-size', filterStyle.countFontSize);
  root.style.setProperty('--filter-count-color', filterStyle.countColor);
  root.style.setProperty('--filter-disabled-color', filterStyle.disabledColor);
  root.style.setProperty('--filter-disabled-count-color', filterStyle.disabledCountColor);
  root.style.setProperty('--filter-disabled-opacity', String(filterStyle.disabledOpacity));
  root.style.setProperty('--filter-selected-color', filterStyle.selectedColor);

  // Modal styles
  root.style.setProperty('--modal-primary-font-size', modalStyle.primaryFontSize);
  root.style.setProperty('--modal-secondary-font-size', modalStyle.secondaryFontSize);
  root.style.setProperty('--modal-tertiary-font-size', modalStyle.tertiaryFontSize);
  root.style.setProperty('--modal-label-font-size', modalStyle.labelFontSize);
  root.style.setProperty('--modal-label-color', modalStyle.labelColor);
  root.style.setProperty('--modal-tag-font-size', modalStyle.tagFontSize);
  root.style.setProperty('--modal-tag-label-min-width', modalStyle.tagLabelMinWidth);
  root.style.setProperty('--modal-desc-ko-font-size', modalStyle.descriptionKoFontSize);
  root.style.setProperty('--modal-desc-en-font-size', modalStyle.descriptionEnFontSize);

  // Card styles
  root.style.setProperty('--card-base-name-font-size', cardStyle.baseNameFontSize);
  root.style.setProperty('--card-name-font-size', cardStyle.nameFontSize);
  root.style.setProperty('--card-tag-font-size', cardStyle.tagFontSize);
}

// 표시할 facet 필드 목록 (순서대로)
const DISPLAY_FACETS = [
  'preview_category', 'item_type', 'style', 'material', 'color', 'mood', 'release_year'
];

// 추천 검색어
const SUGGESTED_TAGS: { label: string; filter: Record<string, string[]> }[] = [
  { label: 'Military Style', filter: { style: ['military'] } },
  { label: 'Black Color', filter: { color: ['black'] } },
  { label: 'Casual', filter: { style: ['casual'] } },
  { label: 'Leather', filter: { material: ['leather'] } },
  { label: 'Head Gear', filter: { preview_category: ['HEAD'] } },
];

// 컬러 그룹 매핑 (유사 색상 묶음)
const COLOR_GROUPS: Record<string, { display: string; colors: string[]; hex: string }> = {
  black: { display: 'Black', colors: ['black'], hex: '#000000' },
  white: { display: 'White', colors: ['white'], hex: '#ffffff' },
  gray: { display: 'Gray', colors: ['gray', 'grey', 'silver'], hex: '#808080' },
  red: { display: 'Red', colors: ['red'], hex: '#cc0000' },
  orange: { display: 'Orange', colors: ['orange'], hex: '#ff8c00' },
  yellow: { display: 'Yellow', colors: ['yellow'], hex: '#ffd700' },
  green: { display: 'Green', colors: ['green'], hex: '#228b22' },
  blue: { display: 'Blue', colors: ['blue', 'navy'], hex: '#0066cc' },
  purple: { display: 'Purple', colors: ['purple'], hex: '#800080' },
  pink: { display: 'Pink', colors: ['pink', 'coral'], hex: '#ff69b4' },
  brown: { display: 'Brown', colors: ['brown'], hex: '#8b4513' },
  beige: { display: 'Beige', colors: ['beige'], hex: '#f5f5dc' },
  ivory: { display: 'Ivory', colors: ['ivory', 'cream'], hex: '#fffff0' },
};

// 정렬 옵션
type SortOption = 'name_asc' | 'name_desc';

function App() {
  const [params, setParams] = useState<SearchParams>({
    filters: {},
    page: 1,
    pageSize: uiConfig.pagination.pageSize
  });
  const [response, setResponse] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<SortOption>('name_asc');
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);
  // 검색어 입력 상태 (제출 전)
  const [searchInput, setSearchInput] = useState('');
  // 초기 facet 값 캐시 (모든 가능한 값 저장)
  const [cachedFacets, setCachedFacets] = useState<Record<string, string[]>>({});

  // CSS 변수 주입
  useLayoutEffect(() => {
    injectCssVariables();
  }, []);

  const search = useCallback(async () => {
    setLoading(true);
    try {
      const result = await apiClient.search(params);
      setResponse(result);
      // 검색어와 필터가 없을 때 초기 facet 값 캐시
      if (!params.query && Object.keys(params.filters).length === 0) {
        const cache: Record<string, string[]> = {};
        for (const facet of result.facets) {
          cache[facet.field] = facet.values.map(v => v.value);
        }
        setCachedFacets(cache);
      }
    } catch (err) {
      console.error('Search error:', err);
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => {
    search();
  }, [search]);

  // 정렬된 아이템
  const sortedItems = useMemo(() => {
    if (!response) return [];
    const items = [...response.items];

    switch (sortBy) {
      case 'name_asc':
        return items.sort((a, b) => a.name.localeCompare(b.name));
      case 'name_desc':
        return items.sort((a, b) => b.name.localeCompare(a.name));
      default:
        return items;
    }
  }, [response, sortBy]);

  const toggleFilter = (field: string, value: string) => {
    setParams(prev => {
      const current = prev.filters[field] || [];
      const newFilters = { ...prev.filters };

      if (current.includes(value)) {
        newFilters[field] = current.filter(v => v !== value);
        if (newFilters[field].length === 0) delete newFilters[field];
      } else {
        newFilters[field] = [...current, value];
      }

      return { ...prev, filters: newFilters, page: 1 };
    });
  };

  const applyQuickFilter = (filter: Record<string, string[]>) => {
    setParams(prev => ({
      ...prev,
      filters: { ...prev.filters, ...filter },
      page: 1
    }));
  };

  const clearFieldFilter = (field: string) => {
    setParams(prev => {
      const newFilters = { ...prev.filters };
      delete newFilters[field];
      return { ...prev, filters: newFilters, page: 1 };
    });
  };

  const clearFilter = (field: string, value: string) => {
    toggleFilter(field, value);
  };

  const clearAllFilters = () => {
    setParams(prev => ({ ...prev, filters: {}, page: 1 }));
  };

  const handleSearch = () => {
    const query = searchInput.trim();
    setParams(prev => ({
      ...prev,
      query: query || undefined,
      page: 1
    }));
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSearch();
  };

  const setPage = (page: number) => {
    setParams(prev => ({ ...prev, page }));
  };

  // 선택된 카테고리에 따라 item_type 필터링
  const selectedCategories = params.filters['preview_category'] || [];

  const displayFacets = useMemo(() => {
    if (!response) return [];

    // DISPLAY_FACETS 순서대로 정렬
    return DISPLAY_FACETS
      .map(field => response.facets.find(f => f.field === field))
      .filter((f): f is Facet => f !== undefined)
      .map(facet => {
        // item_type: preview_category 선택에 따라 값 필터링 (사라짐)
        if (facet.field === 'item_type' && selectedCategories.length > 0) {
          const allowedTypes = selectedCategories.flatMap(
            cat => TYPE_BY_CATEGORY[cat.toUpperCase()] || []
          );
          return {
            ...facet,
            values: facet.values.filter(fv =>
              allowedTypes.includes(fv.value) || fv.selected
            )
          };
        }

        // 다른 facet: 캐시된 모든 값 표시 (count 0이어도 유지, 순서 고정)
        if (facet.field !== 'item_type' && cachedFacets[facet.field]) {
          const currentValues = new Map(facet.values.map(v => [v.value, v]));
          // 캐시된 순서 유지 (초기 로드 시 count 내림차순)
          const allValues: FacetValue[] = cachedFacets[facet.field].map(value => {
            const current = currentValues.get(value);
            return current || { value, count: 0, selected: false };
          });
          return { ...facet, values: allValues };
        }

        return facet;
      });
  }, [response, selectedCategories, cachedFacets]);

  const activeFilters = Object.entries(params.filters).flatMap(
    ([field, values]) => values.map(v => ({ field, value: v }))
  );

  const totalPages = response ? Math.ceil(response.total / params.pageSize) : 0;

  return (
    <div className="app">
      {/* Header - Title Only */}
      <header className="header">
        <h1>PUBG Item Search</h1>
      </header>

      {/* Search Row */}
      <div className="search-row">
        <div className="search-container">
          <div className="search-bar">
            <input
              type="text"
              placeholder="이름, 설명, 태그로 검색..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={handleSearchKeyDown}
            />
            {searchInput && (
              <button className="search-clear" onClick={() => setSearchInput('')}>×</button>
            )}
            <button className="search-btn" onClick={handleSearch}>검색</button>
          </div>
          <div className="suggested-tags">
            {SUGGESTED_TAGS.map(tag => (
              <span
                key={tag.label}
                className="suggested-tag"
                onClick={() => applyQuickFilter(tag.filter)}
              >
                {tag.label}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Toolbar Row */}
      <div className="toolbar-row">
        <span className="stats">
          {response ? `${response.total.toLocaleString()} items` : 'Loading...'}
        </span>
        <div className="sort-dropdown">
          <label>Sort:</label>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value as SortOption)}>
            <option value="name_asc">Name (A-Z)</option>
            <option value="name_desc">Name (Z-A)</option>
          </select>
        </div>
      </div>

      {/* Content Area */}
      <div className="content">
        <aside className="sidebar">
          <h2>Filters</h2>
          {displayFacets.map(facet => {
            // color 필드는 별도 컴포넌트 사용
            if (facet.field === 'color') {
              return (
                <ColorFacet
                  key={facet.field}
                  facet={facet}
                  selectedColors={params.filters.color || []}
                  onToggle={(colors) => {
                    setParams(prev => {
                      const current = prev.filters.color || [];
                      const newFilters = { ...prev.filters };
                      // 이미 선택된 그룹이면 해제, 아니면 추가
                      const isSelected = colors.some(c => current.includes(c));
                      if (isSelected) {
                        newFilters.color = current.filter(c => !colors.includes(c));
                        if (newFilters.color.length === 0) delete newFilters.color;
                      } else {
                        newFilters.color = [...current, ...colors];
                      }
                      return { ...prev, filters: newFilters, page: 1 };
                    });
                  }}
                  onClear={() => clearFieldFilter('color')}
                />
              );
            }
            return (
              <FacetGroup
                key={facet.field}
                facet={facet}
                showAllOptions={uiConfig.filter.showAllOptions}
                onToggle={(value) => toggleFilter(facet.field, value)}
                onClear={() => clearFieldFilter(facet.field)}
              />
            );
          })}
        </aside>

        <main className="main">
          {activeFilters.length > 0 && (
            <div className="active-filters">
              {activeFilters.map(({ field, value }) => (
                <span key={`${field}-${value}`} className="active-filter">
                  {field.replace('_', ' ')}: {value}
                  <button onClick={() => clearFilter(field, value)}>×</button>
                </span>
              ))}
              <button className="clear-all" onClick={clearAllFilters}>
                Clear all
              </button>
            </div>
          )}

          {loading ? (
            <div className="loading">Loading...</div>
          ) : (
            <>
              <div className="item-grid">
                {sortedItems.map(item => (
                  <ItemCard
                    key={item.item_id}
                    item={item}
                    onClick={() => setSelectedItem(item)}
                  />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="pagination">
                  <button
                    disabled={params.page <= 1}
                    onClick={() => setPage(params.page - 1)}
                  >
                    Prev
                  </button>
                  <span className="page-info">
                    {params.page} / {totalPages}
                  </span>
                  <button
                    disabled={params.page >= totalPages}
                    onClick={() => setPage(params.page + 1)}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Detail Modal */}
      {selectedItem && (
        <ItemDetailModal
          item={selectedItem}
          onClose={() => setSelectedItem(null)}
        />
      )}
    </div>
  );
}

interface FacetGroupProps {
  facet: Facet;
  showAllOptions: boolean;
  onToggle: (value: string) => void;
  onClear: () => void;
}

function FacetGroup({ facet, showAllOptions, onToggle, onClear }: FacetGroupProps) {
  const visibleValues = showAllOptions
    ? facet.values
    : facet.values.filter(fv => fv.count > 0 || fv.selected);

  const hasSelection = facet.values.some(fv => fv.selected);

  return (
    <div className="facet-group">
      <div className="facet-header">
        <h3>{facet.field.replace(/_/g, ' ')}</h3>
        {hasSelection && (
          <button className="facet-clear" onClick={onClear} title="Clear">×</button>
        )}
      </div>
      <div className="facet-values">
        {visibleValues.map(fv => (
          <FacetValueItem key={fv.value} fv={fv} onToggle={onToggle} />
        ))}
      </div>
    </div>
  );
}

function FacetValueItem({ fv, onToggle }: { fv: FacetValue; onToggle: (value: string) => void }) {
  const isDisabled = fv.count === 0 && !fv.selected;

  return (
    <label
      className={`facet-value ${fv.selected ? 'selected' : ''} ${isDisabled ? 'disabled' : ''}`}
    >
      <input
        type="checkbox"
        checked={fv.selected}
        disabled={isDisabled}
        onChange={() => onToggle(fv.value)}
      />
      <span>{fv.value} <span className="facet-count">({fv.count})</span></span>
    </label>
  );
}

// 컬러 필터 전용 컴포넌트
interface ColorFacetProps {
  facet: Facet;
  selectedColors: string[];
  onToggle: (colors: string[]) => void;
  onClear: () => void;
}

function ColorFacet({ facet, selectedColors, onToggle, onClear }: ColorFacetProps) {
  // facet values를 그룹으로 변환
  const groupedColors = Object.entries(COLOR_GROUPS).map(([key, group]) => {
    const matchingValues = facet.values.filter(fv =>
      group.colors.some(c => c.toLowerCase() === fv.value.toLowerCase())
    );
    const totalCount = matchingValues.reduce((sum, fv) => sum + fv.count, 0);
    const isSelected = group.colors.some(c => selectedColors.includes(c));

    return {
      key,
      ...group,
      count: totalCount,
      selected: isSelected,
      originalColors: matchingValues.map(fv => fv.value),
    };
  }).filter(g => g.count > 0 || g.selected);

  const hasSelection = selectedColors.length > 0;

  return (
    <div className="facet-group">
      <div className="facet-header">
        <h3>color</h3>
        {hasSelection && (
          <button className="facet-clear" onClick={onClear} title="Clear">×</button>
        )}
      </div>
      <div className="color-facet">
        {groupedColors.map(g => (
          <span
            key={g.key}
            className={`color-circle ${g.selected ? 'selected' : ''}`}
            style={{ backgroundColor: g.hex }}
            onClick={() => onToggle(g.originalColors)}
            title={`${g.display} (${g.count})`}
          />
        ))}
      </div>
    </div>
  );
}

interface ItemCardProps {
  item: Item;
  onClick: () => void;
}

function ItemCard({ item, onClick }: ItemCardProps) {
  const imageUrl = apiClient.getImageUrl(item.item_id);

  return (
    <div className="item-card" onClick={onClick}>
      <img
        src={imageUrl}
        alt={item.name}
        loading="lazy"
        onError={(e) => {
          (e.target as HTMLImageElement).style.display = 'none';
        }}
      />
      <div className="item-card-info">
        <div className="item-card-base-name" title={item.metadata.base_name}>
          {item.metadata.base_name}
        </div>
        <div className="item-card-name" title={item.name}>
          {item.name}
        </div>
        <div className="item-card-tags">
          <span className="tag color">{item.tags.color}</span>
          {item.tags.style && <span className="tag style">{item.tags.style}</span>}
        </div>
      </div>
    </div>
  );
}

interface ItemDetailModalProps {
  item: Item;
  onClose: () => void;
}

function ItemDetailModal({ item, onClose }: ItemDetailModalProps) {
  const imageUrl = apiClient.getImageUrl(item.item_id);
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [feedbackStatus, setFeedbackStatus] = useState<'idle' | 'sending' | 'sent'>('idle');

  const submitFeedback = async () => {
    if (!feedbackMessage.trim()) return;
    setFeedbackStatus('sending');
    try {
      await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ item_id: item.item_id, message: feedbackMessage }),
      });
      setFeedbackStatus('sent');
      setFeedbackMessage('');
      setTimeout(() => setShowFeedback(false), 1500);
    } catch {
      setFeedbackStatus('idle');
    }
  };

  // ESC 키로 닫기
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  // 배경 클릭으로 닫기
  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) onClose();
  };

  return (
    <div className="modal-overlay" onClick={handleOverlayClick}>
      <div className="modal">
        <div className="modal-header">
          <div className="modal-title-row">
            <h2>{item.metadata.base_name}</h2>
            <button
              className="copy-btn"
              onClick={() => navigator.clipboard.writeText(item.metadata.base_name)}
              title="Copy Base Name"
            >📋</button>
          </div>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          <img src={imageUrl} alt={item.name} className="modal-image" />
          <div className="modal-details">
            {/* Metadata - no section title, but field labels */}
            <div className="modal-section">
              <div className="modal-meta-row primary">
                <span className="modal-meta-label">Base Name</span> {item.metadata.base_name}
              </div>
              <div className="modal-meta-row primary">
                <span className="modal-meta-label">Name</span> {item.name}
              </div>
              <div className="modal-meta-row secondary">
                <span className="modal-meta-label">Slot</span> {item.metadata.equipslot_id}
                <span className="modal-meta-sep">·</span>
                <span className="modal-meta-label">Category</span> {item.metadata.preview_category}
              </div>
              <div className="modal-meta-row tertiary">
                <span className="modal-meta-label">Game Item ID</span> {item.item_id}
                {item.metadata.release_date && (
                  <>
                    <span className="modal-meta-sep">·</span>
                    <span className="modal-meta-label">Released</span> {item.metadata.release_date}
                  </>
                )}
              </div>
            </div>

            {/* Tags - no title, line by line */}
            <div className="modal-section">
              {item.tags.item_type && (
                <div className="modal-tag-row">
                  <span className="modal-tag-label">Type</span>
                  <div className="modal-tag-values">
                    <span className="modal-tag-value highlight">{item.tags.item_type}</span>
                  </div>
                </div>
              )}
              {item.tags.material.length > 0 && (
                <div className="modal-tag-row">
                  <span className="modal-tag-label">Material</span>
                  <div className="modal-tag-values">
                    {item.tags.material.map(v => <span key={v} className="modal-tag-value">{v}</span>)}
                  </div>
                </div>
              )}
              {item.tags.color && (
                <div className="modal-tag-row">
                  <span className="modal-tag-label">Color</span>
                  <div className="modal-tag-values">
                    <span className="modal-tag-value highlight">{item.tags.color}</span>
                  </div>
                </div>
              )}
              {item.tags.style && (
                <div className="modal-tag-row">
                  <span className="modal-tag-label">Style</span>
                  <div className="modal-tag-values">
                    <span className="modal-tag-value">{item.tags.style}</span>
                  </div>
                </div>
              )}
              {item.tags.mood.length > 0 && (
                <div className="modal-tag-row">
                  <span className="modal-tag-label">Mood</span>
                  <div className="modal-tag-values">
                    {item.tags.mood.map(v => <span key={v} className="modal-tag-value">{v}</span>)}
                  </div>
                </div>
              )}
              {item.tags.pattern && (
                <div className="modal-tag-row">
                  <span className="modal-tag-label">Pattern</span>
                  <div className="modal-tag-values">
                    <span className="modal-tag-value">{item.tags.pattern}</span>
                  </div>
                </div>
              )}
              {item.tags.texture && (
                <div className="modal-tag-row">
                  <span className="modal-tag-label">Texture</span>
                  <div className="modal-tag-values">
                    <span className="modal-tag-value">{item.tags.texture}</span>
                  </div>
                </div>
              )}
              {item.tags.feature.length > 0 && (
                <div className="modal-tag-row">
                  <span className="modal-tag-label">Feature</span>
                  <div className="modal-tag-values">
                    {item.tags.feature.map(v => <span key={v} className="modal-tag-value">{v}</span>)}
                  </div>
                </div>
              )}
              {item.tags.accessory.length > 0 && (
                <div className="modal-tag-row">
                  <span className="modal-tag-label">Accessory</span>
                  <div className="modal-tag-values">
                    {item.tags.accessory.map(v => <span key={v} className="modal-tag-value">{v}</span>)}
                  </div>
                </div>
              )}
            </div>

            {/* Description - smaller title, Korean first */}
            <div className="modal-section">
              <h3>Description</h3>
              {item.tags.description_ko && (
                <p className="modal-description-ko">{item.tags.description_ko}</p>
              )}
              <p className="modal-description-en">{item.tags.description}</p>
            </div>

            {/* Feedback */}
            <div className="modal-section feedback-section">
              {!showFeedback ? (
                <button className="feedback-btn" onClick={() => setShowFeedback(true)}>
                  오류 제보 / 태그 제안
                </button>
              ) : (
                <div className="feedback-form">
                  <textarea
                    placeholder="오류 내용이나 태그 제안을 입력하세요..."
                    value={feedbackMessage}
                    onChange={(e) => setFeedbackMessage(e.target.value)}
                    disabled={feedbackStatus === 'sending'}
                  />
                  <div className="feedback-actions">
                    <button onClick={() => setShowFeedback(false)} disabled={feedbackStatus === 'sending'}>
                      취소
                    </button>
                    <button
                      className="submit"
                      onClick={submitFeedback}
                      disabled={feedbackStatus === 'sending' || !feedbackMessage.trim()}
                    >
                      {feedbackStatus === 'sent' ? '제출 완료!' : feedbackStatus === 'sending' ? '전송 중...' : '제출'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
