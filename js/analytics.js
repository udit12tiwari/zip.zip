/**
 * Analytics Page Controller - ExpenseApp
 * Handles analytics visualization and insights
 */

// If Chart.js failed to load from primary CDN, try alternate
if (typeof Chart === 'undefined') {
    console.log('⚠️ Chart.js not found, attempting to load from alternate CDN...');
    const fallbackScript = document.createElement('script');
    fallbackScript.src = 'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.0/chart.umd.min.js';
    fallbackScript.async = true;
    fallbackScript.onload = () => {
        console.log('✅ Chart.js loaded from CDN fallback (cdnjs.cloudflare.com)');
        // Trigger analytics reload if already waiting
        window.dispatchEvent(new Event('chartjsLoaded'));
    };
    fallbackScript.onerror = () => {
        console.error('❌ All Chart.js CDN sources failed to load');
    };
    document.head.appendChild(fallbackScript);
}

let analyticsCharts = {};
let analyticsBudgetView = 'auto';
let updateAnalyticsRetryCount = 0;
const MAX_UPDATE_ANALYTICS_RETRIES = 50; // Max 5 seconds of retries (50 * 100ms)
const ANALYTICS_FAVORITE_PERIODS_KEY = 'expenseApp_analyticsFavoritePeriods';
const ANALYTICS_PERIOD_LABELS = {
    all: 'All Time',
    today: 'Today',
    week: 'This Week',
    month: 'This Month',
    lastMonth: 'Last Month',
    custom: 'Custom'
};
let analyticsFavoritePeriods = new Set();

/**
 * Initialize analytics page
 */
document.addEventListener('DOMContentLoaded', () => {
    // Start clock immediately (doesn't need other dependencies)
    if (typeof Utils !== 'undefined') {
        Utils.updateClock();
        setInterval(() => Utils.updateClock(), 1000);
    }
    
    // Listen for fallback CDN load event
    window.addEventListener('chartjsLoaded', () => {
        console.log('📢 Fallback Chart.js loaded, triggering initialization');
        initializeAnalytics();
        setTimeout(() => updateAnalytics(), 300);
    });
    
    // Wait for Chart and expenseTracker to be fully available
    let attemptCount = 0;
    const checkDependencies = setInterval(() => {
        attemptCount++;
        
        // Check if Chart is truly available (not just defined, but also has the Chart constructor)
        const isChartReady = typeof Chart !== 'undefined' && typeof Chart === 'function';
        const isExpenseTrackerReady = typeof expenseTracker !== 'undefined' && expenseTracker !== null;
        
        if (isChartReady && isExpenseTrackerReady) {
            clearInterval(checkDependencies);
            console.log(`✅ All dependencies ready (attempt ${attemptCount})`);
            console.log(`Chart available: ${typeof Chart}, expenseTracker available: ${typeof expenseTracker}`);
            
            // Now safe to initialize analytics and load data
            initializeAnalytics();
            
            // Force chart re-render after a delay to ensure Chart.js is fully stable
            setTimeout(() => {
                console.log('🔄 Force updating charts after Chart.js stabilizes...');
                updateAnalytics();
            }, 300);
        } else if (attemptCount % 20 === 0) {
            console.log(`⏳ Waiting for dependencies (attempt ${attemptCount})...`);
            console.log(`Chart: ${typeof Chart}, expenseTracker: ${typeof expenseTracker}`);
        }
    }, 50);
    
    // Safety timeout after 8 seconds
    setTimeout(() => {
        clearInterval(checkDependencies);
        console.log(`⏱️ Timeout reached after ${attemptCount} attempts`);
        
        const isChartReady = typeof Chart !== 'undefined' && typeof Chart === 'function';
        const isExpenseTrackerReady = typeof expenseTracker !== 'undefined' && expenseTracker !== null;
        
        if (isChartReady && isExpenseTrackerReady) {
            console.log('✅ Chart and expenseTracker ready on timeout');
            initializeAnalytics();
            setTimeout(() => {
                console.log('🔄 Force updating charts...');
                updateAnalytics();
            }, 300);
        } else if (isChartReady) {
            console.warn('⚠️ Chart ready but expenseTracker missing, initializing anyway with guards');
            initializeAnalytics();
            setTimeout(() => updateAnalytics(), 300);
        } else {
            console.error('❌ Chart.js library failed to load from CDN!');
            console.error('If you see this, check: https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js');
            // Still try to initialize to show message
            initializeAnalytics();
        }
    }, 8000);
});

/**
 * Initialize analytics
 */
function initializeAnalytics() {
    loadFavoritePeriods();
    populateCategoryFilter();
    Utils.setupSidebarHandlers();
    setupAnalyticsBudgetViewToggle();
    syncAnalyticsCustomDateVisibility();
    renderFavoritePeriods();
    syncFavoriteToggleForCurrentPeriod();
    updateAnalytics();
}

function setupAnalyticsBudgetViewToggle() {
    const monthlyBtn = document.getElementById('analyticsBudgetViewMonthlyBtn');
    const customBtn = document.getElementById('analyticsBudgetViewCustomBtn');
    if (!monthlyBtn || !customBtn) return;

    monthlyBtn.addEventListener('click', () => {
        analyticsBudgetView = 'monthly';
        updateAnalytics();
    });

    customBtn.addEventListener('click', () => {
        const preferredCustom = expenseTracker?.getPreferredCustomBudgetStatus?.();
        if (!preferredCustom) {
            promptCustomBudgetAdminChoice();
            return;
        }

        analyticsBudgetView = 'custom';
        updateAnalytics();
    });
}

function promptCustomBudgetAdminChoice() {
    const chooseChange = confirm(
        'No active custom budget for today.\n\nPress OK to change existing budget dates.\nPress Cancel to add a new custom budget.'
    );

    sessionStorage.setItem('customBudgetAdminIntent', chooseChange ? 'edit' : 'add');
    globalThis.location.href = 'admin.html#tab-custom-budgets';
}

function getRangeExpenses(startDate, endDate, category) {
    let expenses = expenseTracker.getAllExpenses().filter(expense => {
        const date = expense?.date;
        if (!date) return false;
        return date >= startDate && date <= endDate;
    });

    if (category) {
        expenses = expenses.filter(e => e.category === category);
    }

    return Utils.sortExpenses(expenses, 'date-desc');
}

function applyAnalyticsToggleState(monthlyBtn, customBtn, hasCustom) {
    customBtn.style.display = hasCustom ? 'inline-block' : 'none';

    if (analyticsBudgetView === 'auto') {
        analyticsBudgetView = hasCustom ? 'custom' : 'monthly';
    }
    if (!hasCustom && analyticsBudgetView === 'custom') {
        analyticsBudgetView = 'monthly';
    }

    monthlyBtn.classList.toggle('active', analyticsBudgetView === 'monthly');
    customBtn.classList.toggle('active', analyticsBudgetView === 'custom');
    monthlyBtn.setAttribute('aria-pressed', analyticsBudgetView === 'monthly' ? 'true' : 'false');
    customBtn.setAttribute('aria-pressed', analyticsBudgetView === 'custom' ? 'true' : 'false');
}

function applyAnalyticsCustomContext(activeCustomStatus, context, periodSelect, favoriteToggle, customDateRange) {
    const suffix = activeCustomStatus.isActive ? '' : ' (Latest)';
    context.innerHTML = `Tracking: Custom Budget - ${activeCustomStatus.name}${suffix} <button type="button" class="budget-view-manage-link" onclick="promptCustomBudgetAdminChoice()">Manage</button>`;
    if (periodSelect) periodSelect.disabled = true;
    if (favoriteToggle) favoriteToggle.disabled = true;
    if (customDateRange) customDateRange.style.display = 'none';
}

function applyAnalyticsMonthlyContext(context, periodSelect, favoriteToggle) {
    context.textContent = 'Tracking: Monthly Budget';
    if (periodSelect) periodSelect.disabled = false;
    if (favoriteToggle) favoriteToggle.disabled = false;
    syncAnalyticsCustomDateVisibility();
}

function syncAnalyticsBudgetViewUI(activeCustomStatus) {
    const monthlyBtn = document.getElementById('analyticsBudgetViewMonthlyBtn');
    const customBtn = document.getElementById('analyticsBudgetViewCustomBtn');
    const context = document.getElementById('analyticsBudgetViewContext');
    const periodSelect = document.getElementById('analyticsPeriod');
    const favoriteToggle = document.getElementById('analyticsFavoriteToggle');
    const customDateRange = document.getElementById('analyticsCustomDateRange');

    if (!monthlyBtn || !customBtn || !context) return;

    const hasCustom = !!activeCustomStatus;
    applyAnalyticsToggleState(monthlyBtn, customBtn, hasCustom);

    if (analyticsBudgetView === 'custom' && hasCustom) {
        applyAnalyticsCustomContext(activeCustomStatus, context, periodSelect, favoriteToggle, customDateRange);
        return;
    }

    applyAnalyticsMonthlyContext(context, periodSelect, favoriteToggle);
}

/**
 * Get selected analytics period.
 */
function getSelectedAnalyticsPeriod() {
    return document.getElementById('analyticsPeriod')?.value || 'all';
}

/**
 * Load favorite periods from local storage.
 */
function loadFavoritePeriods() {
    try {
        const raw = localStorage.getItem(ANALYTICS_FAVORITE_PERIODS_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(parsed)) {
            analyticsFavoritePeriods = new Set();
            return;
        }

        analyticsFavoritePeriods = new Set(
            parsed.filter(period => Object.hasOwn(ANALYTICS_PERIOD_LABELS, period))
        );
    } catch (error) {
        console.warn('Unable to load analytics favorite periods:', error);
        analyticsFavoritePeriods = new Set();
    }
}

/**
 * Save favorite periods to local storage.
 */
function saveFavoritePeriods() {
    localStorage.setItem(ANALYTICS_FAVORITE_PERIODS_KEY, JSON.stringify(Array.from(analyticsFavoritePeriods)));
}

/**
 * Update the favorite checkbox state for the current period.
 */
function syncFavoriteToggleForCurrentPeriod() {
    const favoriteToggle = document.getElementById('analyticsFavoriteToggle');
    if (!favoriteToggle) return;

    const currentPeriod = getSelectedAnalyticsPeriod();
    favoriteToggle.checked = analyticsFavoritePeriods.has(currentPeriod);
}

/**
 * Render favorite period quick-select list.
 */
function renderFavoritePeriods() {
    const favoritesList = document.getElementById('analyticsFavoritesList');
    if (!favoritesList) return;

    const favorites = Array.from(analyticsFavoritePeriods);
    if (favorites.length === 0) {
        favoritesList.innerHTML = '<p class="analytics-favorites-empty">No favorites selected yet.</p>';
        return;
    }

    favoritesList.innerHTML = favorites.map(period => {
        const label = ANALYTICS_PERIOD_LABELS[period] || period;
        return `
            <div class="favorite-period-item">
                <label class="favorite-period-checkbox">
                    <input type="checkbox" checked onchange="toggleAnalyticsPeriodFavorite('${period}', this.checked)">
                    <span>${label}</span>
                </label>
                <button type="button" class="favorite-period-apply" onclick="applyAnalyticsFavoritePeriod('${period}')">
                    Use
                </button>
            </div>
        `;
    }).join('');
}

/**
 * Set favorite state for a period.
 */
function setPeriodFavorite(period, isFavorite) {
    if (!Object.hasOwn(ANALYTICS_PERIOD_LABELS, period)) return;

    if (isFavorite) analyticsFavoritePeriods.add(period);
    else analyticsFavoritePeriods.delete(period);

    saveFavoritePeriods();
    renderFavoritePeriods();
    syncFavoriteToggleForCurrentPeriod();
}

/**
 * Toggle favorite state for currently selected period.
 */
globalThis.toggleAnalyticsFavoriteToggle = (isFavorite) => {
    const currentPeriod = getSelectedAnalyticsPeriod();
    setPeriodFavorite(currentPeriod, Boolean(isFavorite));
};

/**
 * Toggle favorite state for a specific period from quick list.
 */
globalThis.toggleAnalyticsPeriodFavorite = (period, isFavorite) => {
    setPeriodFavorite(period, Boolean(isFavorite));
};

/**
 * Apply a favorite period quickly.
 */
globalThis.applyAnalyticsFavoritePeriod = (period) => {
    const periodSelect = document.getElementById('analyticsPeriod');
    if (!periodSelect || !Object.hasOwn(ANALYTICS_PERIOD_LABELS, period)) return;

    periodSelect.value = period;
    handleAnalyticsPeriodChange();
};

/**
 * Toggle custom date controls based on selected period.
 */
function syncAnalyticsCustomDateVisibility() {
    const periodSelect = document.getElementById('analyticsPeriod');
    const customDateRange = document.getElementById('analyticsCustomDateRange');
    const favoritesSection = document.getElementById('analyticsFavorites');
    if (!periodSelect || !customDateRange) return;

    const isCustom = periodSelect.value === 'custom';
    customDateRange.style.display = isCustom ? 'flex' : 'none';
    if (favoritesSection) favoritesSection.style.display = isCustom ? '' : 'none';
}

/**
 * Handle analytics period changes.
 */
globalThis.handleAnalyticsPeriodChange = () => {
    syncAnalyticsCustomDateVisibility();
    syncFavoriteToggleForCurrentPeriod();
    updateAnalytics();
};

/**
 * Parse expense date and time into a Date instance.
 */
function parseExpenseDate(expense) {
    if (expense?.date) {
        const withTime = new Date(`${expense.date}T${expense.time || '00:00'}`);
        if (!Number.isNaN(withTime.getTime())) return withTime;

        const dateOnly = new Date(expense.date);
        if (!Number.isNaN(dateOnly.getTime())) return dateOnly;
    }

    if (expense?.timestamp) {
        const timestampDate = new Date(expense.timestamp);
        if (!Number.isNaN(timestampDate.getTime())) return timestampDate;
    }

    return null;
}

/**
 * Filter analytics data by custom date range.
 */
function filterByCustomDateRange(expenses) {
    const startDateInput = document.getElementById('analyticsStartDate')?.value || '';
    const endDateInput = document.getElementById('analyticsEndDate')?.value || '';

    const startDate = startDateInput ? new Date(`${startDateInput}T00:00:00`) : null;
    const endDate = endDateInput ? new Date(`${endDateInput}T23:59:59.999`) : null;

    return expenses.filter(expense => {
        const expenseDate = parseExpenseDate(expense);
        if (!expenseDate) return false;

        if (startDate && expenseDate < startDate) return false;
        if (endDate && expenseDate > endDate) return false;

        return true;
    });
}

/**
 * Populate category filter dropdown
 */
function populateCategoryFilter() {
    const categorySelect = document.getElementById('analyticsCategory');
    if (!categorySelect) return;
    
    // Keep first option (All Categories)
    const placeholder = categorySelect.options[0];
    categorySelect.innerHTML = '';
    categorySelect.appendChild(placeholder);
    
    // Get categories sorted by usage (most used first)
    const sortedCategories = typeof getSortedCategories === 'function'
        ? getSortedCategories()
        : CONFIG.CATEGORIES;
    
    // Add categories from CONFIG
    sortedCategories.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat.value;
        option.textContent = cat.label;
        categorySelect.appendChild(option);
    });
}

/**
 * Refresh analytics on config change (called by config-sync)
 */
globalThis.refreshAnalyticsElements = function() {
    populateCategoryFilter();
    updateAnalytics();
};

/**
 * Update all analytics
 */
function updateAnalytics() {
    // Wait for both expenseTracker and Chart library to be available
    if (!expenseTracker || typeof Chart === 'undefined') {
        if (updateAnalyticsRetryCount < MAX_UPDATE_ANALYTICS_RETRIES) {
            updateAnalyticsRetryCount++;
            setTimeout(updateAnalytics, 100);
        } else {
            console.error('updateAnalytics: Dependencies still not available after max retries');
            updateAnalyticsRetryCount = 0; // Reset for next call
        }
        return;
    }

    // Reset retry counter on successful run
    updateAnalyticsRetryCount = 0;

    const customStatus = expenseTracker.getPreferredCustomBudgetStatus();
    syncAnalyticsBudgetViewUI(customStatus);

    const selectedPeriod = document.getElementById('analyticsPeriod')?.value || 'all';
    const selectedCategory = document.getElementById('analyticsCategory')?.value || null;

    let expenses;
    if (analyticsBudgetView === 'custom' && customStatus) {
        expenses = getRangeExpenses(
            customStatus.startDate,
            customStatus.endDate,
            selectedCategory
        );
    } else {
        const filter = {
            period: selectedPeriod === 'custom' ? 'all' : selectedPeriod,
            category: selectedCategory
        };

        expenses = expenseTracker.getFilteredExpenses(filter);
        if (selectedPeriod === 'custom') {
            expenses = filterByCustomDateRange(expenses);
        }
    }

    updateAnalyticsStats(expenses);
    updateAllCharts(expenses);
    updateTopCategoriesTable(expenses);
    updateInsights(expenses);
}

globalThis.promptCustomBudgetAdminChoice = promptCustomBudgetAdminChoice;

/**
 * Update analytics stats
 */
function updateAnalyticsStats(expenses) {
    const total = Utils.calculateTotal(expenses);
    const average = Utils.calculateAverage(expenses);
    const highest = expenses.length > 0 ? Math.max(...expenses.map(e => e.amount)) : 0;

    // Calculate daily average based on actual spending window
    let dailyAvg = 0;
    let numDays = 0;
    let firstSpentDate = null;
    let lastSpentDate = null;

    if (expenses.length > 0 && total > 0) {
        const expenseDates = expenses
            .map(e => new Date(e.date))
            .filter(d => !Number.isNaN(d.getTime()))
            .sort((a, b) => a - b);

        if (expenseDates.length > 0) {
            firstSpentDate = expenseDates[0];
            lastSpentDate = expenseDates.at(-1);
            // Count unique days that actually have spending
            const uniqueDays = new Set(expenseDates.map(d => d.toISOString().split('T')[0]));
            numDays = Math.max(1, uniqueDays.size);
        } else {
            numDays = 1;
        }

        dailyAvg = total / Math.max(1, numDays);
    }

    document.getElementById('totalExpensesCount').textContent = expenses.length;
    document.getElementById('totalAmount').textContent = Utils.formatCurrency(total);
    document.getElementById('avgExpense').textContent = Utils.formatCurrency(average);
    document.getElementById('highestExpense').textContent = Utils.formatCurrency(highest);
    document.getElementById('avgDailyExpense').textContent = Utils.formatCurrency(dailyAvg);

    const avgDailyMeta = document.getElementById('avgDailyMeta');
    if (avgDailyMeta) {
        avgDailyMeta.textContent = `${numDays} day${numDays === 1 ? '' : 's'} counted`;
    }

    const dailyAverageCard = document.getElementById('dailyAverageCard');
    if (dailyAverageCard) {
        if (firstSpentDate && lastSpentDate) {
            const firstDateLabel = Utils.formatDate(firstSpentDate, 'short');
            const lastDateLabel = Utils.formatDate(lastSpentDate, 'short');
            dailyAverageCard.title = `First spent day: ${firstDateLabel}\nLast spent day: ${lastDateLabel}`;
        } else {
            dailyAverageCard.title = 'No spending data available';
        }
    }
}

/**
 * Update all charts
 */
function updateAllCharts(expenses) {
    // Guard: Chart library must be available
    if (typeof Chart === 'undefined') {
        console.error('❌ Chart library not defined, cannot create charts');
        return;
    }
    
    console.log(`📊 Updating charts with ${expenses.length} expenses...`);
    updateCategoryDistributionChart(expenses);
    updateSpendingTrendChart(expenses);
    updatePaymentMethodsChart(expenses);
    updateCategoryComparisonChart(expenses);
}

/**
 * Update category distribution chart
 */
function updateCategoryDistributionChart(expenses) {
    const canvas = document.getElementById('categoryDistributionChart');
    if (!canvas) {
        console.warn('❌ categoryDistributionChart canvas not found');
        return;
    }

    console.log(`🎨 Creating Category Distribution chart with ${expenses.length} expenses...`);
    const ctx = canvas.getContext('2d');
    const grouped = Utils.groupByCategory(expenses);

    if (analyticsCharts.categoryDistribution) {
        analyticsCharts.categoryDistribution.destroy();
    }

    if (expenses.length === 0) {
        console.log('📭 No expenses, showing empty chart message');
        showEmptyChart(canvas);
        return;
    }

    const categories = Object.keys(grouped);
    const amounts = categories.map(cat => Utils.calculateTotal(grouped[cat]));
    const colors = categories.map(cat => Utils.getCategoryConfig(cat).color);

    analyticsCharts.categoryDistribution = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: categories,
            datasets: [{
                data: amounts,
                backgroundColor: colors,
                borderWidth: 3,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'right',
                    labels: {
                        padding: 15,
                        font: { size: 12 },
                        generateLabels: (chart) => {
                            const data = chart.data;
                            const total = amounts.reduce((a, b) => a + b, 0);
                            return data.labels.map((label, i) => ({
                                text: `${label}: ${Utils.formatCurrency(amounts[i])} (${Utils.calculatePercentage(amounts[i], total)}%)`,
                                fillStyle: colors[i],
                                hidden: false,
                                index: i
                            }));
                        }
                    }
                },
                tooltip: {
                    callbacks: {
                        label: (context) => {
                            const total = amounts.reduce((a, b) => a + b, 0);
                            const percentage = Utils.calculatePercentage(context.parsed, total);
                            return `${context.label}: ${Utils.formatCurrency(context.parsed)} (${percentage}%)`;
                        }
                    }
                }
            }
        }
    });
}

/**
 * Update spending trend chart
 */
function updateSpendingTrendChart(expenses) {
    const canvas = document.getElementById('spendingTrendChart');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const grouped = Utils.groupByDate(expenses);

    if (analyticsCharts.spendingTrend) {
        analyticsCharts.spendingTrend.destroy();
    }

    if (expenses.length === 0) {
        showEmptyChart(canvas);
        return;
    }

    const dates = Object.keys(grouped).sort((firstDate, secondDate) => firstDate.localeCompare(secondDate));
    const amounts = dates.map(date => Utils.calculateTotal(grouped[date]));

    analyticsCharts.spendingTrend = new Chart(ctx, {
        type: 'line',
        data: {
            labels: dates.map(date => Utils.formatDate(date, 'short')),
            datasets: [{
                label: 'Daily Spending',
                data: amounts,
                borderColor: '#667eea',
                backgroundColor: 'rgba(102, 126, 234, 0.1)',
                tension: 0.4,
                fill: true,
                borderWidth: 3,
                pointRadius: 4,
                pointHoverRadius: 6,
                pointBackgroundColor: '#667eea',
                pointBorderColor: '#fff',
                pointBorderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: (context) => `Spent: ${Utils.formatCurrency(context.parsed.y)}`
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: (value) => CONFIG.DEFAULT_CURRENCY + value
                    }
                }
            }
        }
    });
}

/**
 * Update payment methods chart
 */
function updatePaymentMethodsChart(expenses) {
    const canvas = document.getElementById('paymentMethodsChart');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');

    if (analyticsCharts.paymentMethods) {
        analyticsCharts.paymentMethods.destroy();
    }

    if (expenses.length === 0) {
        showEmptyChart(canvas);
        return;
    }

    const grouped = {};
    expenses.forEach(expense => {
        const method = expense.paymentMethod || 'Cash';
        if (!grouped[method]) grouped[method] = [];
        grouped[method].push(expense);
    });

    const methods = Object.keys(grouped);
    const amounts = methods.map(method => Utils.calculateTotal(grouped[method]));
    const colors = CONFIG.CHART_COLORS.slice(0, methods.length);

    analyticsCharts.paymentMethods = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: methods,
            datasets: [{
                data: amounts,
                backgroundColor: colors,
                borderWidth: 3,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 15,
                        font: { size: 12 }
                    }
                },
                tooltip: {
                    callbacks: {
                        label: (context) => {
                            const total = amounts.reduce((a, b) => a + b, 0);
                            const percentage = Utils.calculatePercentage(context.parsed, total);
                            return `${context.label}: ${Utils.formatCurrency(context.parsed)} (${percentage}%)`;
                        }
                    }
                }
            }
        }
    });
}

/**
 * Update category comparison chart
 */
function updateCategoryComparisonChart(expenses) {
    const canvas = document.getElementById('categoryComparisonChart');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const grouped = Utils.groupByCategory(expenses);

    if (analyticsCharts.categoryComparison) {
        analyticsCharts.categoryComparison.destroy();
    }

    if (expenses.length === 0) {
        showEmptyChart(canvas);
        return;
    }

    const categories = Object.keys(grouped).sort((a, b) => {
        return Utils.calculateTotal(grouped[b]) - Utils.calculateTotal(grouped[a]);
    });

    const amounts = categories.map(cat => Utils.calculateTotal(grouped[cat]));
    const counts = categories.map(cat => grouped[cat].length);
    const colors = categories.map(cat => Utils.getCategoryConfig(cat).color);

    analyticsCharts.categoryComparison = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: categories,
            datasets: [{
                label: 'Amount Spent',
                data: amounts,
                backgroundColor: colors,
                borderWidth: 0,
                borderRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: (context) => {
                            const count = counts[context.dataIndex];
                            return [
                                `Amount: ${Utils.formatCurrency(context.parsed.y)}`,
                                `Expenses: ${count}`
                            ];
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: (value) => CONFIG.DEFAULT_CURRENCY + value
                    }
                }
            }
        }
    });
}

/**
 * Update top categories table
 */
function updateTopCategoriesTable(expenses) {
    const tbody = document.getElementById('topCategoriesBody');
    if (!tbody) return;

    const grouped = Utils.groupByCategory(expenses);
    const total = Utils.calculateTotal(expenses);

    if (expenses.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; padding: 2rem; color: var(--text-muted);">
                    No data available
                </td>
            </tr>
        `;
        return;
    }

    const categories = Object.keys(grouped).map(cat => {
        const categoryExpenses = grouped[cat];
        const categoryTotal = Utils.calculateTotal(categoryExpenses);
        return {
            category: cat,
            count: categoryExpenses.length,
            total: categoryTotal,
            percentage: Utils.calculatePercentage(categoryTotal, total),
            average: categoryTotal / categoryExpenses.length,
            config: Utils.getCategoryConfig(cat)
        };
    }).sort((a, b) => b.total - a.total);

    tbody.innerHTML = categories.map((cat, index) => {
        let rankBadgeClass = 'rank-badge';
        if (index === 0) rankBadgeClass += ' gold';
        else if (index === 1) rankBadgeClass += ' silver';
        else if (index === 2) rankBadgeClass += ' bronze';

        return `
            <tr>
                <td><span class="${rankBadgeClass}">${index + 1}</span></td>
                <td>
                    <span class="category-badge" style="background: ${cat.config.color}20; color: ${cat.config.color};">
                        <i class="${cat.config.icon}"></i>
                        ${cat.category}
                    </span>
                </td>
                <td>${cat.count}</td>
                <td><strong>${Utils.formatCurrency(cat.total)}</strong></td>
                <td>${cat.percentage}%</td>
                <td>${Utils.formatCurrency(cat.average)}</td>
            </tr>
        `;
    }).join('');
}

/**
 * Update insights
 */
function updateInsights(expenses) {
    const insightText = document.getElementById('insightText');
    if (!insightText) return;

    if (expenses.length === 0) {
        insightText.textContent = 'Add some expenses to see personalized insights about your spending patterns.';
        return;
    }

    const grouped = Utils.groupByCategory(expenses);
    const categories = Object.keys(grouped);
    const topCategory = categories.toSorted((a, b) => 
        Utils.calculateTotal(grouped[b]) - Utils.calculateTotal(grouped[a])
    )[0];

    const topAmount = Utils.calculateTotal(grouped[topCategory]);
    const total = Utils.calculateTotal(expenses);
    const percentage = Utils.calculatePercentage(topAmount, total);

    const expenseLabel = expenses.length === 1 ? 'expense' : 'expenses';

    const insights = [
        `Your highest spending is in ${topCategory}, accounting for ${percentage}% of total expenses.`,
        `You have ${expenses.length} ${expenseLabel} totaling ${Utils.formatCurrency(total)}.`,
        `Your average expense is ${Utils.formatCurrency(Utils.calculateAverage(expenses))}.`
    ];

    insightText.textContent = insights.join(' ');
}

/**
 * Show empty chart message
 */
function showEmptyChart(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = globalThis.devicePixelRatio || 1;
    const width = canvas.clientWidth || 300;
    const height = canvas.clientHeight || 220;

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '500 14px Inter, sans-serif';
    ctx.fillText('No data to display', width / 2, height / 2);
}

/**
 * Download chart as image
 */
function downloadChart(chartId) {
    const canvas = document.getElementById(chartId);
    if (!canvas) return;

    const url = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `${chartId}_${new Date().toISOString().split('T')[0]}.png`;
    link.href = url;
    link.click();

    Utils.showToast('Chart downloaded successfully', 'success');
}

/**
 * Toggle theme
 */
globalThis.toggleTheme = () => {
    Utils.toggleTheme({
        showToast: true,
        onThemeChanged: () => updateAnalytics()
    });
};

// Load saved theme
document.addEventListener('DOMContentLoaded', () => {
    Utils.applySavedTheme();
});
