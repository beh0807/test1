/**
 * UI 설정 - 중앙 관리
 */

export const uiConfig = {
  filter: {
    columns: 2,
    columnWidthPx: 120,
    columnGapPx: 12,
    showAllOptions: true,  // 0건 항목도 표시
  },
  grid: {
    columnsDesktop: 10,
    columnsMobile: 2,
  },
  pagination: {
    pageSize: 100,
  },
  colors: {
    background: '#f8f9fa',
    sidebar: '#ffffff',
    card: '#ffffff',
    text: '#212529',
    textMuted: '#6c757d',
    textLight: '#9ca3af',
    border: '#dee2e6',
    borderLight: '#e9ecef',
    primary: '#0d6efd',
    primaryDark: '#0b5ed7',
    highlight: '#cfe2ff',
    highlightText: '#084298',
  },
  // 필터 스타일
  filterStyle: {
    fontSize: '13px',
    countFontSize: '11px',
    countColor: '#9ca3af',
    disabledColor: '#c9cdd1',
    disabledCountColor: '#d1d5d9',
    disabledOpacity: 0.5,
    selectedColor: '#0d6efd',
  },
  // 모달 스타일
  modalStyle: {
    primaryFontSize: '15px',
    secondaryFontSize: '13px',
    tertiaryFontSize: '11px',
    labelFontSize: '11px',
    labelColor: '#9ca3af',
    tagFontSize: '12px',
    tagLabelMinWidth: '70px',
    descriptionKoFontSize: '14px',
    descriptionEnFontSize: '12px',
  },
  // 카드 스타일
  cardStyle: {
    baseNameFontSize: '11px',
    nameFontSize: '10px',
    tagFontSize: '10px',
  },
};

// 카테고리별 item_type 매핑
export const TYPE_BY_CATEGORY: Record<string, string[]> = {
  EYES: ['glasses', 'goggles', 'monocle', 'sunglasses'],
  FEET: ['boots', 'greaves', 'sandals', 'shoes', 'sneakers', 'socks'],
  HANDS: ['gauntlet', 'gloves', 'mittens', 'wristband'],
  HEAD: ['bandana', 'beret', 'cap', 'hat', 'headband', 'hood', 'wig'],
  LEGS: ['cargo-pants', 'jeans', 'leggings', 'pants', 'shorts', 'skirt', 'slacks', 'trackpants'],
  MASK: ['balaclava', 'facemask', 'gasmask', 'mask', 'visor'],
  OUTER: ['blazer', 'cardigan', 'coat', 'jacket', 'parka', 'poncho', 'vest', 'windbreaker'],
  TORSO: ['blouse', 'bodysuit', 'dress', 'hoodie', 'shirt', 'sweatshirt', 'tanktop', 'tshirt', 'tops'],
  BACKPACK: ['backpack', 'bag', 'duffel', 'satchel'],
  BELT: ['belt', 'utility-belt'],
  HELMET: ['combat-helmet', 'helmet', 'motorcycle-helmet', 'tactical-helmet'],
  JAMMERPACK: ['jammerpack'],
  VEST: ['armor-vest', 'bulletproof-vest', 'tactical-vest'],
};
