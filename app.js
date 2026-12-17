(function () {
  'use strict';

  const STORAGE_KEY = 'dumbbell_sales_records_v1';
  const INIT_KEY = 'dumbbell_sales_initialized_v1';
  const THEME_KEY = 'dumbbell_sales_theme';

  const MONTH_NAMES = [
    'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
    'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
  ];

  const MONTH_SHORT_NAMES = [
    'Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн',
    'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'
  ];

  const now = new Date();

  const state = {
    records: [],
    filterMonth: String(now.getMonth()),
    filterYear: now.getFullYear(),
    searchQuery: '',
    chartMode: 'daily',
    chartInstance: null,
    pendingConfirmAction: null
  };

  // DOM Elements
  const el = {
    themeToggle: document.getElementById('themeToggle'),
    themeToggleLabel: document.getElementById('themeToggleLabel'),

    periodLabel: document.getElementById('periodLabel'),
    monthCount: document.getElementById('monthCount'),
    allCount: document.getElementById('allCount'),
    monthWeight: document.getElementById('monthWeight'),
    allWeight: document.getElementById('allWeight'),
    monthSales: document.getElementById('monthSales'),
    allSales: document.getElementById('allSales'),
    monthRevenue: document.getElementById('monthRevenue'),
    allRevenue: document.getElementById('allRevenue'),

    saleForm: document.getElementById('saleForm'),
    saleDate: document.getElementById('saleDate'),
    saleWeight: document.getElementById('saleWeight'),
    saleQuantity: document.getElementById('saleQuantity'),
    saleAmount: document.getElementById('saleAmount'),
    saleRevenue: document.getElementById('saleRevenue'),
    saleComment: document.getElementById('saleComment'),
    formError: document.getElementById('formError'),

    chartSubtitle: document.getElementById('chartSubtitle'),
    chartButtons: document.querySelectorAll('[data-chart-mode]'),
    revenueChart: document.getElementById('revenueChart'),
    chartFallback: document.getElementById('chartFallback'),

    recordsCount: document.getElementById('recordsCount'),
    prevMonthBtn: document.getElementById('prevMonthBtn'),
    nextMonthBtn: document.getElementById('nextMonthBtn'),
    filterMonth: document.getElementById('filterMonth'),
    filterYear: document.getElementById('filterYear'),
    searchInput: document.getElementById('searchInput'),
    exportCsvBtn: document.getElementById('exportCsvBtn'),
    clearAllBtn: document.getElementById('clearAllBtn'),

    salesTableBody: document.getElementById('salesTableBody'),
    emptyState: document.getElementById('emptyState'),
    emptyTitle: document.getElementById('emptyTitle'),
    emptySubtitle: document.getElementById('emptySubtitle'),
    seedDemoBtn: document.getElementById('seedDemoBtn'),

    editModal: document.getElementById('editModal'),
    editForm: document.getElementById('editForm'),
    editId: document.getElementById('editId'),
    editDate: document.getElementById('editDate'),
    editWeight: document.getElementById('editWeight'),
    editQuantity: document.getElementById('editQuantity'),
    editAmount: document.getElementById('editAmount'),
    editRevenue: document.getElementById('editRevenue'),
    editComment: document.getElementById('editComment'),
    editFormError: document.getElementById('editFormError'),
    closeEditModalBtn: document.getElementById('closeEditModalBtn'),
    cancelEditBtn: document.getElementById('cancelEditBtn'),

    confirmModal: document.getElementById('confirmModal'),
    confirmModalTitle: document.getElementById('confirmModalTitle'),
    confirmMessage: document.getElementById('confirmMessage'),
    closeConfirmModalBtn: document.getElementById('closeConfirmModalBtn'),
    cancelConfirmBtn: document.getElementById('cancelConfirmBtn'),
    acceptConfirmBtn: document.getElementById('acceptConfirmBtn')
  };

  // Utilities
  function pad2(num) {
    return String(num).padStart(2, '0');
  }

  function toIsoDate(date) {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
  }

  function parseIsoDate(iso) {
    if (!iso || typeof iso !== 'string') return null;
    const parts = iso.split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
    return { year: parts[0], month: parts[1] - 1, day: parts[2] };
  }

  function formatDateRu(iso) {
    const parsed = parseIsoDate(iso);
    if (!parsed) return iso || '—';
    return `${pad2(parsed.day)}.${pad2(parsed.month + 1)}.${parsed.year}`;
  }

  function formatInteger(num) {
    const rounded = Math.round(Number(num) || 0);
    return String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }

  function formatUzs(amount) {
    return `${formatInteger(amount)} сум`;
  }

  function formatWeight(kg) {
    const num = Number(kg) || 0;
    const clean = Number.isInteger(num) ? String(num) : String(Number(num.toFixed(2)));
    return `${clean} кг`;
  }

  function pluralizeRecords(count) {
    const mod10 = count % 10;
    const mod100 = count % 100;
    if (mod10 === 1 && mod100 !== 11) return `${count} запись`;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} записи`;
    return `${count} записей`;
  }

  function generateId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    return `id_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // Sample Seed Data
  function createSampleRecords() {
    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth();
    const day = today.getDate();

    const dayInCurrentMonth = (offset) => {
      const targetDay = Math.max(1, day - offset);
      return toIsoDate(new Date(year, month, targetDay));
    };

    const prevMonthDate = new Date(year, month - 1, 15);

    return [
      {
        id: generateId(),
        date: dayInCurrentMonth(0),
        weight: 10,
        quantity: 2,
        amount: 760000,
        revenue: 210000,
        comment: 'пара разборных'
      },
      {
        id: generateId(),
        date: dayInCurrentMonth(3),
        weight: 20,
        quantity: 1,
        amount: 680000,
        revenue: 190000,
        comment: 'обрезиненная сталь'
      },
      {
        id: generateId(),
        date: dayInCurrentMonth(7),
        weight: 5,
        quantity: 4,
        amount: 720000,
        revenue: 220000,
        comment: 'доставка по городу'
      },
      {
        id: generateId(),
        date: toIsoDate(prevMonthDate),
        weight: 15,
        quantity: 2,
        amount: 1150000,
        revenue: 330000,
        comment: 'комплект в зал'
      }
    ];
  }

  // Storage
  function loadRecords() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const isInitialized = localStorage.getItem(INIT_KEY) === '1';

      if (raw !== null) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          state.records = parsed.map(normalizeRecord).filter(Boolean);
          if (!isInitialized) {
            localStorage.setItem(INIT_KEY, '1');
          }
          return;
        }
      }

      if (!isInitialized) {
        state.records = createSampleRecords();
        saveRecords();
        localStorage.setItem(INIT_KEY, '1');
      } else {
        state.records = [];
      }
    } catch (e) {
      state.records = [];
    }
  }

  function normalizeRecord(item) {
    if (!item || typeof item !== 'object') return null;
    const weight = Number(item.weight);
    const quantity = parseInt(item.quantity, 10);
    const amount = Number(item.amount);
    const revenue = Number(item.revenue);
    if (!parseIsoDate(item.date) || !(weight > 0) || !(quantity >= 1) || !Number.isFinite(amount) || !Number.isFinite(revenue)) {
      return null;
    }
    return {
      id: String(item.id || generateId()),
      date: item.date,
      weight,
      quantity,
      amount,
      revenue,
      comment: typeof item.comment === 'string' ? item.comment.trim() : ''
    };
  }

  function saveRecords() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.records));
      localStorage.setItem(INIT_KEY, '1');
    } catch (e) {
      // Ignore storage quota errors silently
    }
  }

  // Theme
  function getCurrentTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    el.themeToggleLabel.textContent = theme === 'dark' ? 'Светлая тема' : 'Тёмная тема';
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (e) {
      // Ignore storage errors
    }
    renderChart();
  }

  function toggleTheme() {
    applyTheme(getCurrentTheme() === 'dark' ? 'light' : 'dark');
  }

  // Filtering & Totals
  function getPeriodRecords() {
    const year = Number(state.filterYear);
    const monthFilter = state.filterMonth;

    return state.records.filter((rec) => {
      const parsed = parseIsoDate(rec.date);
      if (!parsed) return false;
      if (parsed.year !== year) return false;
      if (monthFilter !== 'all' && parsed.month !== Number(monthFilter)) return false;
      return true;
    });
  }

  function getVisibleRecords() {
    const q = state.searchQuery.trim().toLowerCase();
    const periodRecords = getPeriodRecords();

    const filtered = !q
      ? periodRecords
      : periodRecords.filter((rec) => {
          const totalWeight = rec.weight * rec.quantity;
          const haystack = [
            rec.date,
            formatDateRu(rec.date),
            String(rec.weight),
            String(rec.quantity),
            String(totalWeight),
            String(rec.amount),
            String(rec.revenue),
            rec.comment || ''
          ].join(' ').toLowerCase();
          return haystack.includes(q);
        });

    return filtered.slice().sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return b.id.localeCompare(a.id);
    });
  }

  function computeTotals(records) {
    return records.reduce(
      (acc, rec) => {
        acc.count += rec.quantity;
        acc.totalWeight += rec.weight * rec.quantity;
        acc.sales += rec.amount;
        acc.revenue += rec.revenue;
        return acc;
      },
      { count: 0, totalWeight: 0, sales: 0, revenue: 0 }
    );
  }

  // Populate Filter Controls
  function populatePeriodSelectors() {
    // Month options
    el.filterMonth.innerHTML = '';
    MONTH_NAMES.forEach((name, idx) => {
      const option = document.createElement('option');
      option.value = String(idx);
      option.textContent = name;
      el.filterMonth.appendChild(option);
    });
    const allOpt = document.createElement('option');
    allOpt.value = 'all';
    allOpt.textContent = 'Все месяцы';
    el.filterMonth.appendChild(allOpt);
    el.filterMonth.value = state.filterMonth;

    // Year options
    const yearsSet = new Set([now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1, Number(state.filterYear)]);
    state.records.forEach((rec) => {
      const parsed = parseIsoDate(rec.date);
      if (parsed) yearsSet.add(parsed.year);
    });
    const years = Array.from(yearsSet).sort((a, b) => b - a);

    el.filterYear.innerHTML = '';
    years.forEach((year) => {
      const option = document.createElement('option');
      option.value = String(year);
      option.textContent = String(year);
      el.filterYear.appendChild(option);
    });
    el.filterYear.value = String(state.filterYear);
  }

  function stepMonth(delta) {
    if (state.filterMonth === 'all') {
      state.filterMonth = delta > 0 ? '0' : '11';
    } else {
      let month = Number(state.filterMonth) + delta;
      let year = Number(state.filterYear);
      if (month < 0) {
        month = 11;
        year -= 1;
      } else if (month > 11) {
        month = 0;
        year += 1;
      }
      state.filterMonth = String(month);
      state.filterYear = year;
    }
    populatePeriodSelectors();
    renderAll();
  }

  // Rendering
  function renderSummary() {
    const periodTotals = computeTotals(getPeriodRecords());
    const allTotals = computeTotals(state.records);

    const periodText =
      state.filterMonth === 'all'
        ? `${state.filterYear} год`
        : `${MONTH_NAMES[Number(state.filterMonth)]} ${state.filterYear}`;

    el.periodLabel.textContent = periodText;

    el.monthCount.textContent = `${formatInteger(periodTotals.count)} шт.`;
    el.allCount.textContent = `${formatInteger(allTotals.count)} шт.`;

    el.monthWeight.textContent = formatWeight(periodTotals.totalWeight);
    el.allWeight.textContent = formatWeight(allTotals.totalWeight);

    el.monthSales.textContent = formatUzs(periodTotals.sales);
    el.allSales.textContent = formatUzs(allTotals.sales);

    el.monthRevenue.textContent = formatUzs(periodTotals.revenue);
    el.allRevenue.textContent = formatUzs(allTotals.revenue);
  }

  function renderTable() {
    const visible = getVisibleRecords();
    el.recordsCount.textContent = pluralizeRecords(visible.length);
    el.salesTableBody.innerHTML = '';

    if (visible.length === 0) {
      el.emptyState.hidden = false;
      if (state.records.length === 0) {
        el.emptyTitle.textContent = 'Список продаж пуст';
        el.emptySubtitle.textContent = 'Добавьте первую продажу через форму или загрузите тестовые записи.';
        el.seedDemoBtn.hidden = false;
      } else if (state.searchQuery.trim()) {
        el.emptyTitle.textContent = 'Ничего не найдено';
        el.emptySubtitle.textContent = 'Попробуйте изменить поисковый запрос или выбрать другой месяц.';
        el.seedDemoBtn.hidden = true;
      } else {
        el.emptyTitle.textContent = 'Записей за выбранный период нет';
        el.emptySubtitle.textContent = 'Добавьте продажу или переключите месяц в фильтре.';
        el.seedDemoBtn.hidden = true;
      }
      return;
    }

    el.emptyState.hidden = true;

    const fragment = document.createDocumentFragment();
    visible.forEach((rec) => {
      const tr = document.createElement('tr');
      const totalWeight = rec.weight * rec.quantity;
      const commentHtml = rec.comment
        ? `<span title="${escapeHtml(rec.comment)}">${escapeHtml(rec.comment)}</span>`
        : '<span class="comment-empty">—</span>';

      tr.innerHTML = `
        <td data-label="Дата">${formatDateRu(rec.date)}</td>
        <td data-label="Вес (1 шт.)" class="num-col">${formatWeight(rec.weight)}</td>
        <td data-label="Кол-во" class="num-col">${rec.quantity} шт.</td>
        <td data-label="Общий вес" class="num-col">${formatWeight(totalWeight)}</td>
        <td data-label="Сумма продажи" class="num-col">${formatUzs(rec.amount)}</td>
        <td data-label="Выручка" class="num-col revenue-cell">${formatUzs(rec.revenue)}</td>
        <td data-label="Комментарий" class="comment-cell">${commentHtml}</td>
        <td data-label="Действия" class="actions-col">
          <div class="row-actions">
            <button type="button" class="row-action-btn edit-btn" data-action="edit" data-id="${escapeHtml(rec.id)}" title="Редактировать" aria-label="Редактировать запись">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 20h9"></path>
                <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
              </svg>
            </button>
            <button type="button" class="row-action-btn delete-btn" data-action="delete" data-id="${escapeHtml(rec.id)}" title="Удалить" aria-label="Удалить запись">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
                <path d="M10 11v6"></path>
                <path d="M14 11v6"></path>
                <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path>
              </svg>
            </button>
          </div>
        </td>
      `;
      fragment.appendChild(tr);
    });

    el.salesTableBody.appendChild(fragment);
  }

  function renderChart() {
    if (typeof window.Chart === 'undefined') {
      el.revenueChart.hidden = true;
      el.chartFallback.hidden = false;
      return;
    }

    el.revenueChart.hidden = false;
    el.chartFallback.hidden = true;

    const styles = getComputedStyle(document.documentElement);
    const accentColor = styles.getPropertyValue('--accent').trim() || '#45586b';
    const textMuted = styles.getPropertyValue('--text-muted').trim() || '#656d76';
    const borderColor = styles.getPropertyValue('--border').trim() || '#e1e4e8';
    const surfaceColor = styles.getPropertyValue('--surface').trim() || '#ffffff';
    const textColor = styles.getPropertyValue('--text').trim() || '#1f2328';

    const year = Number(state.filterYear);
    const effectiveMode = state.filterMonth === 'all' ? 'monthly' : state.chartMode;

    let labels = [];
    let revenues = [];
    let salesSums = [];

    if (effectiveMode === 'daily') {
      const month = Number(state.filterMonth);
      const daysCount = new Date(year, month + 1, 0).getDate();
      labels = Array.from({ length: daysCount }, (_, i) => String(i + 1));
      revenues = new Array(daysCount).fill(0);
      salesSums = new Array(daysCount).fill(0);

      state.records.forEach((rec) => {
        const parsed = parseIsoDate(rec.date);
        if (parsed && parsed.year === year && parsed.month === month) {
          const idx = parsed.day - 1;
          if (idx >= 0 && idx < daysCount) {
            revenues[idx] += rec.revenue;
            salesSums[idx] += rec.amount;
          }
        }
      });

      el.chartSubtitle.textContent = `По дням · ${MONTH_NAMES[month]} ${year}`;
    } else {
      labels = MONTH_SHORT_NAMES.slice();
      revenues = new Array(12).fill(0);
      salesSums = new Array(12).fill(0);

      state.records.forEach((rec) => {
        const parsed = parseIsoDate(rec.date);
        if (parsed && parsed.year === year) {
          revenues[parsed.month] += rec.revenue;
          salesSums[parsed.month] += rec.amount;
        }
      });

      el.chartSubtitle.textContent = `По месяцам · ${year} год`;
    }

    if (state.chartInstance) {
      state.chartInstance.destroy();
    }

    state.chartInstance = new window.Chart(el.revenueChart, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Выручка (UZS)',
            data: revenues,
            backgroundColor: accentColor,
            borderRadius: 4,
            maxBarThickness: 28
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: 'index',
          intersect: false
        },
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            backgroundColor: surfaceColor,
            titleColor: textColor,
            bodyColor: textMuted,
            borderColor,
            borderWidth: 1,
            padding: 10,
            displayColors: false,
            callbacks: {
              title: (items) => {
                if (!items.length) return '';
                const label = items[0].label;
                if (effectiveMode === 'daily') {
                  return `${label} ${MONTH_NAMES[Number(state.filterMonth)]} ${year}`;
                }
                return `${MONTH_NAMES[items[0].dataIndex]} ${year}`;
              },
              label: (ctx) => {
                const idx = ctx.dataIndex;
                return [
                  `Выручка: ${formatUzs(revenues[idx])}`,
                  `Продажи: ${formatUzs(salesSums[idx])}`
                ];
              }
            }
          }
        },
        scales: {
          x: {
            grid: {
              display: false
            },
            ticks: {
              color: textMuted,
              font: { size: 11 },
              maxRotation: 0,
              autoSkip: true
            },
            border: {
              color: borderColor
            }
          },
          y: {
            beginAtZero: true,
            grid: {
              color: borderColor
            },
            border: {
              display: false
            },
            ticks: {
              color: textMuted,
              font: { size: 11 },
              callback: (value) => {
                if (value >= 1000000) {
                  return `${(value / 1000000).toFixed(value % 1000000 === 0 ? 0 : 1)} млн`;
                }
                if (value >= 1000) {
                  return `${Math.round(value / 1000)} тыс`;
                }
                return formatInteger(value);
              }
            }
          }
        }
      }
    });
  }

  function renderAll() {
    renderSummary();
    renderTable();
    renderChart();
  }

  // Form Validation & CRUD
  function validateSaleInputs({ date, weight, quantity, amount, revenue }) {
    if (!parseIsoDate(date)) {
      return 'Укажите корректную дату продажи.';
    }
    if (!Number.isFinite(weight) || weight <= 0) {
      return 'Укажите корректный вес гантели (больше 0 кг).';
    }
    if (!Number.isInteger(quantity) || quantity < 1) {
      return 'Количество должно быть целым числом не меньше 1.';
    }
    if (!Number.isFinite(amount) || amount < 0) {
      return 'Сумма продажи не может быть отрицательной.';
    }
    if (!Number.isFinite(revenue) || revenue < 0) {
      return 'Выручка не может быть отрицательной.';
    }
    return '';
  }

  function handleAddSubmit(event) {
    event.preventDefault();
    el.formError.hidden = true;

    const payload = {
      date: el.saleDate.value,
      weight: Number(el.saleWeight.value),
      quantity: Number(el.saleQuantity.value),
      amount: Number(el.saleAmount.value),
      revenue: Number(el.saleRevenue.value),
      comment: el.saleComment.value.trim()
    };

    const error = validateSaleInputs(payload);
    if (error) {
      el.formError.textContent = error;
      el.formError.hidden = false;
      return;
    }

    const record = {
      id: generateId(),
      ...payload
    };

    state.records.push(record);
    saveRecords();

    // Switch filter to the newly added record's month & year so user sees it right away
    const parsed = parseIsoDate(record.date);
    if (parsed) {
      state.filterYear = parsed.year;
      if (state.filterMonth !== 'all') {
        state.filterMonth = String(parsed.month);
      }
    }

    populatePeriodSelectors();
    renderAll();

    // Reset form fields except keeping today's date and default quantity 1
    el.saleWeight.value = '';
    el.saleQuantity.value = '1';
    el.saleAmount.value = '';
    el.saleRevenue.value = '';
    el.saleComment.value = '';
    el.saleWeight.focus();
  }

  // Edit Modal
  function openEditModal(id) {
    const rec = state.records.find((item) => item.id === id);
    if (!rec) return;

    el.editId.value = rec.id;
    el.editDate.value = rec.date;
    el.editWeight.value = String(rec.weight);
    el.editQuantity.value = String(rec.quantity);
    el.editAmount.value = String(rec.amount);
    el.editRevenue.value = String(rec.revenue);
    el.editComment.value = rec.comment || '';
    el.editFormError.hidden = true;
    el.editModal.hidden = false;
    el.editDate.focus();
  }

  function closeEditModal() {
    el.editModal.hidden = true;
  }

  function handleEditSubmit(event) {
    event.preventDefault();
    el.editFormError.hidden = true;

    const id = el.editId.value;
    const payload = {
      date: el.editDate.value,
      weight: Number(el.editWeight.value),
      quantity: Number(el.editQuantity.value),
      amount: Number(el.editAmount.value),
      revenue: Number(el.editRevenue.value),
      comment: el.editComment.value.trim()
    };

    const error = validateSaleInputs(payload);
    if (error) {
      el.editFormError.textContent = error;
      el.editFormError.hidden = false;
      return;
    }

    const idx = state.records.findIndex((item) => item.id === id);
    if (idx === -1) {
      closeEditModal();
      return;
    }

    state.records[idx] = { id, ...payload };
    saveRecords();
    populatePeriodSelectors();
    renderAll();
    closeEditModal();
  }

  // Confirm Modal
  function openConfirmModal({ title, message, confirmLabel, onConfirm }) {
    el.confirmModalTitle.textContent = title;
    el.confirmMessage.textContent = message;
    el.acceptConfirmBtn.textContent = confirmLabel || 'Подтвердить';
    state.pendingConfirmAction = onConfirm;
    el.confirmModal.hidden = false;
    el.acceptConfirmBtn.focus();
  }

  function closeConfirmModal() {
    el.confirmModal.hidden = true;
    state.pendingConfirmAction = null;
  }

  // CSV Export (UTF-8 BOM for Excel Cyrillic support)
  function escapeCsvCell(value) {
    const str = String(value == null ? '' : value);
    if (/[;"\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function exportSelectedMonthCsv() {
    const rows = getVisibleRecords();
    if (rows.length === 0) {
      openConfirmModal({
        title: 'Нет данных для экспорта',
        message: 'За выбранный период нет записей для выгрузки в CSV.',
        confirmLabel: 'Понятно',
        onConfirm: () => {}
      });
      return;
    }

    const headers = [
      'Дата',
      'Вес 1 шт. (кг)',
      'Количество (шт.)',
      'Общий вес (кг)',
      'Сумма продажи (UZS)',
      'Выручка (UZS)',
      'Комментарий'
    ];

    const lines = [headers.map(escapeCsvCell).join(';')];

    rows.forEach((rec) => {
      const line = [
        formatDateRu(rec.date),
        rec.weight,
        rec.quantity,
        rec.weight * rec.quantity,
        rec.amount,
        rec.revenue,
        rec.comment || ''
      ].map(escapeCsvCell).join(';');
      lines.push(line);
    });

    const csvContent = '\uFEFF' + lines.join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const monthPart = state.filterMonth === 'all' ? 'all' : pad2(Number(state.filterMonth) + 1);
    const filename = `prodazhi-ganteley-${state.filterYear}-${monthPart}.csv`;

    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  // Event Listeners
  function bindEvents() {
    el.themeToggle.addEventListener('click', toggleTheme);
    el.saleForm.addEventListener('submit', handleAddSubmit);

    document.querySelectorAll('.chip-btn[data-weight]').forEach((btn) => {
      btn.addEventListener('click', () => {
        el.saleWeight.value = btn.getAttribute('data-weight') || '';
        el.saleWeight.focus();
      });
    });

    el.chartButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-chart-mode');
        if (!mode || mode === state.chartMode) return;
        state.chartMode = mode;
        el.chartButtons.forEach((item) => {
          const active = item === btn;
          item.classList.toggle('is-active', active);
          item.setAttribute('aria-selected', String(active));
        });
        renderChart();
      });
    });

    el.filterMonth.addEventListener('change', () => {
      state.filterMonth = el.filterMonth.value;
      renderAll();
    });

    el.filterYear.addEventListener('change', () => {
      state.filterYear = Number(el.filterYear.value);
      renderAll();
    });

    el.prevMonthBtn.addEventListener('click', () => stepMonth(-1));
    el.nextMonthBtn.addEventListener('click', () => stepMonth(1));

    el.searchInput.addEventListener('input', () => {
      state.searchQuery = el.searchInput.value;
      renderTable();
    });

    el.exportCsvBtn.addEventListener('click', exportSelectedMonthCsv);

    el.clearAllBtn.addEventListener('click', () => {
      if (state.records.length === 0) return;
      openConfirmModal({
        title: 'Очистить все записи?',
        message: 'Все сохранённые операции будут удалены без возможности восстановления.',
        confirmLabel: 'Очистить всё',
        onConfirm: () => {
          state.records = [];
          saveRecords();
          populatePeriodSelectors();
          renderAll();
        }
      });
    });

    el.seedDemoBtn.addEventListener('click', () => {
      state.records = createSampleRecords();
      state.filterMonth = String(now.getMonth());
      state.filterYear = now.getFullYear();
      saveRecords();
      populatePeriodSelectors();
      renderAll();
    });

    el.salesTableBody.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-action');
      const id = btn.getAttribute('data-id');
      if (!id) return;

      if (action === 'edit') {
        openEditModal(id);
      } else if (action === 'delete') {
        openConfirmModal({
          title: 'Удалить запись?',
          message: 'Вы уверены, что хотите удалить эту продажу из журнала?',
          confirmLabel: 'Удалить',
          onConfirm: () => {
            state.records = state.records.filter((item) => item.id !== id);
            saveRecords();
            populatePeriodSelectors();
            renderAll();
          }
        });
      }
    });

    el.editForm.addEventListener('submit', handleEditSubmit);
    el.closeEditModalBtn.addEventListener('click', closeEditModal);
    el.cancelEditBtn.addEventListener('click', closeEditModal);
    el.editModal.addEventListener('click', (event) => {
      if (event.target === el.editModal) closeEditModal();
    });

    el.closeConfirmModalBtn.addEventListener('click', closeConfirmModal);
    el.cancelConfirmBtn.addEventListener('click', closeConfirmModal);
    el.acceptConfirmBtn.addEventListener('click', () => {
      const action = state.pendingConfirmAction;
      closeConfirmModal();
      if (typeof action === 'function') action();
    });
    el.confirmModal.addEventListener('click', (event) => {
      if (event.target === el.confirmModal) closeConfirmModal();
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        if (!el.editModal.hidden) closeEditModal();
        if (!el.confirmModal.hidden) closeConfirmModal();
      }
    });
  }

  // Initialization
  function init() {
    el.saleDate.value = toIsoDate(now);
    el.themeToggleLabel.textContent = getCurrentTheme() === 'dark' ? 'Светлая тема' : 'Тёмная тема';

    loadRecords();
    populatePeriodSelectors();
    bindEvents();
    renderAll();
  }

  init();
})();
