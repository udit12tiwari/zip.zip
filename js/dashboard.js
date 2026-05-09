/**
 * Dashboard UI Controller - ExpenseApp
 * Handles UI updates and interactions for the main dashboard
 */

let categoryChart, trendChart;
let currentBudgetView = 'auto';

const dashboardExpenseHandlers = ExpenseOperations.createPageHandlers({
    modalId: 'editExpenseModal',
    formPrefix: 'editExpense',
    formId: 'editExpenseForm',
    subcategoryDropdownUpdater: (category) => updateSubcategoryDropdown('editExpenseSubcategory', category),
    deleteShowDetails: false,
    onSaveSuccess: () => updateDashboard(),
    onDeleteSuccess: () => updateDashboard()
});

/**
 * Initialize dashboard when DOM is ready
 */
document.addEventListener('DOMContentLoaded', () => {
    initializeDashboard();
    Utils.updateClock();
    setInterval(() => Utils.updateClock(), 1000);
});

/**
 * Initialize dashboard
 */
function initializeDashboard() {
    ensureThreeBudgetModalInputs();
    populateDropdowns();
    setupFormHandlers();
    setupCategoryHandlers();
    setupBudgetViewToggle();
    Utils.setupSidebarHandlers();
    setDefaultDate();
    updateDashboard();
    initializeCharts();
}

function setupBudgetViewToggle() {
    const monthlyBtn = document.getElementById('budgetViewMonthlyBtn');
    const customBtn = document.getElementById('budgetViewCustomBtn');
    if (!monthlyBtn || !customBtn) return;

    monthlyBtn.addEventListener('click', () => {
        currentBudgetView = 'monthly';
        updateDashboard();
    });

    customBtn.addEventListener('click', () => {
        currentBudgetView = 'custom';
        updateDashboard();
    });
}

function getExpensesForDateRange(startDate, endDate) {
    const allExpenses = expenseTracker.getAllExpenses();
    return allExpenses.filter(expense => {
        const date = expense?.date;
        if (!date) return false;
        return date >= startDate && date <= endDate;
    });
}

function getAverageForCustomBudget(customStatus, customExpenses) {
    if (!customStatus || customStatus.days <= 0) return 0;
    return customStatus.spent / customStatus.days;
}

function syncBudgetViewToggleUI(activeCustomStatus) {
    const monthlyBtn = document.getElementById('budgetViewMonthlyBtn');
    const customBtn = document.getElementById('budgetViewCustomBtn');
    const context = document.getElementById('budgetViewContext');
    if (!monthlyBtn || !customBtn || !context) return;

    const hasCustom = !!activeCustomStatus;
    customBtn.style.display = hasCustom ? 'inline-block' : 'none';

    if (!hasCustom && currentBudgetView === 'custom') {
        currentBudgetView = 'monthly';
    }

    monthlyBtn.classList.toggle('active', currentBudgetView === 'monthly');
    customBtn.classList.toggle('active', currentBudgetView === 'custom');
    monthlyBtn.setAttribute('aria-pressed', currentBudgetView === 'monthly' ? 'true' : 'false');
    customBtn.setAttribute('aria-pressed', currentBudgetView === 'custom' ? 'true' : 'false');

    if (currentBudgetView === 'custom' && hasCustom) {
        const suffix = activeCustomStatus.isActive ? '' : ' (Latest)';
        context.textContent = `Tracking: Custom Budget - ${activeCustomStatus.name}${suffix}`;
    } else {
        context.textContent = 'Tracking: Monthly Budget';
    }
}

function resolveBudgetViewData(stats) {
    const customStatus = expenseTracker.getPreferredCustomBudgetStatus();

    // Default to first available (active custom first; otherwise latest custom; else monthly)
    if (currentBudgetView === 'auto') {
        currentBudgetView = customStatus ? 'custom' : 'monthly';
    }
    if (!customStatus) {
        currentBudgetView = 'monthly';
    }

    syncBudgetViewToggleUI(customStatus);

    if (currentBudgetView === 'custom' && customStatus) {
        const customExpenses = getExpensesForDateRange(customStatus.startDate, customStatus.endDate);
        return {
            label: 'Custom Budget',
            budgetAmount: customStatus.amount,
            spent: customStatus.spent,
            remaining: customStatus.remaining,
            isOverBudget: customStatus.isOverBudget,
            expenseCount: customExpenses.length,
            avgDaily: getAverageForCustomBudget(customStatus, customExpenses),
            progressSpent: customStatus.spent,
            progressBudget: customStatus.amount,
            carryForward: 0,
            isCustom: true
        };
    }

    return {
        label: 'Monthly Budget',
        budgetAmount: stats.budgetStatus.baseBudget,
        spent: stats.budgetStatus.spent,
        remaining: stats.budgetStatus.remaining,
        isOverBudget: stats.budgetStatus.isOverBudget,
        expenseCount: stats.monthExpenses,
        avgDaily: stats.averageDailySpending,
        progressSpent: stats.budgetStatus.spent,
        progressBudget: stats.budgetStatus.baseBudget,
        carryForward: stats.budgetStatus.carryForward,
        isCustom: false
    };
}

/**
 * Setup form event handlers
 */
function setupFormHandlers() {
    // Add expense form
    const expenseForm = document.getElementById('expenseForm');
    if (expenseForm) {
        expenseForm.addEventListener('submit', handleAddExpense);
    }

    // Edit expense form
    const editForm = document.getElementById('editExpenseForm');
    if (editForm) {
        editForm.addEventListener('submit', (e) => {
            e.preventDefault();
            updateExpense();
        });
    }
}

/**
 * Populate dropdowns from CONFIG
 */
function populateDropdowns() {
    populateCategoryDropdowns();
    populatePaymentDropdowns();
}

/**
 * Populate category dropdowns
 */
function populateCategoryDropdowns() {
    const categorySelects = ['expenseCategory', 'editExpenseCategory'];
    
    categorySelects.forEach(selectId => {
        const select = document.getElementById(selectId);
        if (!select) return;
        
        // Keep first option (placeholder)
        const placeholder = select.options[0];
        select.innerHTML = '';
        select.appendChild(placeholder);
        
        // Get categories sorted by usage (most used first)
        const sortedCategories = typeof getSortedCategories === 'function' 
            ? getSortedCategories() 
            : CONFIG.CATEGORIES;
        
        // Add categories from CONFIG
        sortedCategories.forEach(cat => {
            const option = document.createElement('option');
            option.value = cat.value;
            option.textContent = cat.label;
            select.appendChild(option);
        });
    });
}

/**
 * Populate payment method dropdowns
 */
function populatePaymentDropdowns() {
    const paymentSelects = ['expensePayment', 'editExpensePayment'];
    
    paymentSelects.forEach(selectId => {
        const select = document.getElementById(selectId);
        if (!select) return;
        
        // Keep first option (placeholder)
        const placeholder = select.options[0];
        select.innerHTML = '';
        select.appendChild(placeholder);
        
        // Get payment methods sorted by usage (most used first)
        const sortedPaymentMethods = typeof getSortedPaymentMethods === 'function'
            ? getSortedPaymentMethods()
            : CONFIG.PAYMENT_METHODS;
        
        // Add payment methods from CONFIG
        sortedPaymentMethods.forEach(pm => {
            const option = document.createElement('option');
            option.value = pm.value;
            option.textContent = pm.label;
            select.appendChild(option);
        });
    });
}

/**
 * Setup category change handlers for subcategory updates
 */
function setupCategoryHandlers() {
    // Add form category handler
    const categorySelect = document.getElementById('expenseCategory');
    if (categorySelect) {
        categorySelect.addEventListener('change', () => {
            updateSubcategoryDropdown('expenseSubcategory', categorySelect.value);
        });
        
        // Populate subcategory on initial load if category is already selected
        if (categorySelect.value) {
            updateSubcategoryDropdown('expenseSubcategory', categorySelect.value);
        }
    }
    
    // Edit form category handler
    const editCategorySelect = document.getElementById('editExpenseCategory');
    if (editCategorySelect) {
        editCategorySelect.addEventListener('change', () => {
            updateSubcategoryDropdown('editExpenseSubcategory', editCategorySelect.value);
        });
        
        // Populate subcategory on initial load if category is already selected
        if (editCategorySelect.value) {
            updateSubcategoryDropdown('editExpenseSubcategory', editCategorySelect.value);
        }
    }
}

/**
 * Update subcategory dropdown based on selected category
 */
function updateSubcategoryDropdown(subcategoryId, categoryValue) {
    const subcategorySelect = document.getElementById(subcategoryId);
    if (!subcategorySelect) return;
    
    // Clear existing options
    subcategorySelect.innerHTML = '<option value="">Select Subcategory (Optional)</option>';
    
    // If category is selected and has subcategories, populate them
    if (categoryValue && CONFIG.SUBCATEGORIES?.[categoryValue]) {
        // Get subcategories sorted by usage (most used first)
        const sortedSubcategories = typeof getSortedSubcategories === 'function'
            ? getSortedSubcategories(categoryValue)
            : CONFIG.SUBCATEGORIES[categoryValue].map(sub => ({ value: sub, label: sub }));
        
        sortedSubcategories.forEach(subcat => {
            const option = document.createElement('option');
            option.value = subcat.value || subcat;
            option.textContent = subcat.label || subcat;
            subcategorySelect.appendChild(option);
        });
    }
}

/**
 * Set default date to today
 */
function setDefaultDate() {
    const dateInput = document.getElementById('expenseDate');
    if (dateInput) {
        dateInput.value = Utils.getTodayDate();
    }
    const timeInput = document.getElementById('expenseTime');
    if (timeInput) {
        const now = new Date();
        timeInput.value = now.toTimeString().slice(0, 5); // HH:MM format
    }
}

/**
 * Update dashboard
 */
function updateDashboard() {
    if (!expenseTracker) {
        setTimeout(updateDashboard, 100);
        return;
    }

    updateStats();
    updateExpensesList();
    updateCategoryBreakdown();
    updateCharts();
}

/**
 * Update statistics cards
 */
function updateCarryForwardNote(carryForward) {
    const note = document.getElementById('carryForwardNote');
    const amountEl = document.getElementById('carryForwardAmount');
    if (!note || !amountEl) return;
    if (carryForward > 0) {
        amountEl.textContent = Utils.formatCurrency(carryForward);
        note.style.display = 'block';
    } else {
        note.style.display = 'none';
    }
}

function setRemainingBudgetVisualState(elements, isOverBudget) {
    const { remainingBudget, overBudgetBadge, remainingCard, remainingIcon } = elements;
    remainingBudget.classList.toggle('over-budget', isOverBudget);
    if (overBudgetBadge) overBudgetBadge.style.display = isOverBudget ? 'inline-flex' : 'none';
    if (remainingCard) remainingCard.classList.toggle('stat-card-danger', isOverBudget);
    if (remainingIcon) {
        remainingIcon.style.background = isOverBudget
            ? 'linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)'
            : 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)';
    }
}

function updateRemainingBudgetDisplay(budgetStatus) {
    const remainingBudget = document.getElementById('remainingBudget');
    const overBudgetBadge = document.getElementById('overBudgetBadge');
    const remainingCard = document.getElementById('remainingBudgetCard');
    const remainingIcon = document.getElementById('remainingBudgetIcon');
    if (!remainingBudget) return;

    const normalizedRemaining = Math.abs(budgetStatus.remaining) < 0.005 ? 0 : budgetStatus.remaining;
    const isOverBudget = normalizedRemaining < 0;

    if (isOverBudget) {
        const overByAmount = Math.abs(normalizedRemaining);
        remainingBudget.innerHTML = `<i class="fas fa-exclamation-circle"></i> Over by ${Utils.formatCurrency(overByAmount)}`;
    } else {
        remainingBudget.textContent = Utils.formatCurrency(normalizedRemaining);
    }

    setRemainingBudgetVisualState(
        { remainingBudget, overBudgetBadge, remainingCard, remainingIcon },
        isOverBudget
    );
}

function updateBudgetProgressBar(spent, baseBudget) {
    const budgetProgress = document.getElementById('budgetProgress');
    if (!budgetProgress) return;
    const percentage = Math.min(Number(Utils.calculatePercentage(spent, baseBudget)), 100);
    budgetProgress.style.width = `${percentage}%`;
    if (percentage >= 90) {
        budgetProgress.classList.add('danger');
        budgetProgress.classList.remove('warning', 'success');
    } else if (percentage >= 70) {
        budgetProgress.classList.add('warning');
        budgetProgress.classList.remove('danger', 'success');
    } else {
        budgetProgress.classList.add('success');
        budgetProgress.classList.remove('danger', 'warning');
    }
}

function updateStats() {
    const stats = expenseTracker.getStatistics();
    const viewData = resolveBudgetViewData(stats);

    const budgetAmount = document.getElementById('budgetAmount');
    if (budgetAmount) budgetAmount.textContent = Utils.formatCurrency(viewData.budgetAmount);

    const budgetLabel = document.querySelector('.stats-grid .stat-card:nth-child(1) .stat-label');
    if (budgetLabel) budgetLabel.textContent = viewData.label;

    const budgetAction = document.querySelector('.stats-grid .stat-card:nth-child(1) .stat-action');
    if (budgetAction) {
        budgetAction.style.display = viewData.isCustom ? 'none' : 'inline-flex';
    }

    updateCarryForwardNote(viewData.carryForward);

    const totalSpent = document.getElementById('totalSpent');
    if (totalSpent) totalSpent.textContent = Utils.formatCurrency(viewData.spent);

    const expenseCount = document.getElementById('expenseCount');
    if (expenseCount) expenseCount.textContent = viewData.expenseCount;

    updateRemainingBudgetDisplay({
        remaining: viewData.remaining,
        isOverBudget: viewData.isOverBudget
    });
    updateBudgetProgressBar(viewData.progressSpent, viewData.progressBudget);

    const avgDaily = document.getElementById('avgDaily');
    if (avgDaily) avgDaily.textContent = Utils.formatCurrency(viewData.avgDaily);

    const avgNote = document.querySelector('.stats-grid .stat-card:nth-child(4) .stat-note');
    if (avgNote) {
        avgNote.textContent = viewData.isCustom ? 'Selected custom duration' : 'This month';
    }
}

/**
 * Update expenses list
 */
function updateExpensesList() {
    const expensesList = document.getElementById('expensesList');
    if (!expensesList) return;

    const filter = {
        period: document.getElementById('filterPeriod')?.value || 'month',
        searchTerm: document.getElementById('searchExpense')?.value || ''
    };

    const expenses = expenseTracker.getFilteredExpenses(filter);

    if (expenses.length === 0) {
        expensesList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-inbox"></i>
                <p>No expenses found</p>
                <small>Add your first expense to get started</small>
            </div>
        `;
        return;
    }

    // Show only recent expenses (limit to 20)
    const recentExpenses = expenses.slice(0, 20);

    expensesList.innerHTML = recentExpenses.map(expense => {
        const categoryConfig = Utils.getCategoryConfig(expense.category);
        return `
            <div class="expense-item" data-id="${expense.id}">
                <div class="expense-icon" style="border-color: ${categoryConfig.color}">
                    <i class="${categoryConfig.icon}" style="color: ${categoryConfig.color}"></i>
                </div>
                <div class="expense-details">
                    <div class="expense-header">
                        <span class="expense-description">${expense.name || expense.category}</span>
                        <span class="expense-amount">${Utils.formatCurrency(expense.amount)}</span>
                    </div>
                    <div class="expense-meta">
                        <span><i class="fas fa-calendar"></i> ${Utils.formatDate(expense.date)}</span>
                        ${expense.time ? `<span><i class="fas fa-clock"></i> ${expense.time}</span>` : ''}
                        <span><i class="fas fa-tag"></i> ${expense.category}${expense.subcategory ? ' → ' + expense.subcategory : ''}</span>
                        <span><i class="fas fa-credit-card"></i> ${expense.paymentMethod}</span>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

/**
 * Update category breakdown
 */
function updateCategoryBreakdown() {
    const breakdown = expenseTracker.getCategoryBreakdown();
    const container = document.getElementById('categoryBreakdown');
    
    if (!container) return;

    if (breakdown.length === 0) {
        container.innerHTML = `
            <div class="empty-state-small">
                <i class="fas fa-tags"></i>
                <p>No data available</p>
            </div>
        `;
        return;
    }

    container.innerHTML = breakdown.map(item => {
        const expenseLabel = item.count === 1 ? 'expense' : 'expenses';

        return `
        <div class="category-item" data-category="${item.category}">
            <div class="category-header">
                <span class="category-name">
                    <i class="${item.icon}" style="color: ${item.color}"></i>
                    ${item.category}
                </span>
                <span class="category-amount">${Utils.formatCurrency(item.total)}</span>
            </div>
            <div class="category-percentage">${item.percentage}% (${item.count} ${expenseLabel})</div>
            <div class="category-progress">
                <div class="category-progress-fill" style="width: ${item.percentage}%; background: ${item.color}"></div>
            </div>
        </div>
    `;
    }).join('');
}

/**
 * Initialize charts
 */
function initializeCharts() {
    initializeCategoryChart();
    initializeTrendChart();
}

/**
 * Initialize category chart (Pie chart)
 */
function initializeCategoryChart() {
    const canvas = document.getElementById('categoryChart');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const breakdown = expenseTracker.getCategoryBreakdown();

    if (categoryChart) {
        categoryChart.destroy();
    }

    if (breakdown.length === 0) {
        return;
    }

    categoryChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: breakdown.map(item => item.category),
            datasets: [{
                data: breakdown.map(item => item.total),
                backgroundColor: breakdown.map(item => item.color),
                borderWidth: 2,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 10,
                        font: { size: 11 }
                    }
                },
                tooltip: {
                    callbacks: {
                        label: (context) => {
                            const label = context.label || '';
                            const value = Utils.formatCurrency(context.parsed);
                            const percentage = breakdown[context.dataIndex].percentage;
                            return `${label}: ${value} (${percentage}%)`;
                        }
                    }
                }
            }
        }
    });
}

/**
 * Initialize trend chart (Line chart)
 */
function initializeTrendChart() {
    const canvas = document.getElementById('trendChart');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const spendingByDate = expenseTracker.getSpendingByDate();

    if (trendChart) {
        trendChart.destroy();
    }

    if (spendingByDate.length === 0) {
        return;
    }

    trendChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: spendingByDate.map(item => Utils.formatDate(item.date, 'short')),
            datasets: [{
                label: 'Daily Spending',
                data: spendingByDate.map(item => item.total),
                borderColor: '#667eea',
                backgroundColor: 'rgba(102, 126, 234, 0.1)',
                tension: 0.4,
                fill: true,
                borderWidth: 2,
                pointRadius: 3,
                pointHoverRadius: 5
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: (context) => {
                            return `Spent: ${Utils.formatCurrency(context.parsed.y)}`;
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
 * Update charts
 */
function updateCharts() {
    initializeCategoryChart();
    initializeTrendChart();
}

/**
 * Handle add expense form submission
 */
function handleAddExpense(e) {
    e.preventDefault();

    const expenseData = {
        amount: document.getElementById('expenseAmount').value,
        date: document.getElementById('expenseDate').value,
        time: document.getElementById('expenseTime').value,
        category: document.getElementById('expenseCategory').value,
        subcategory: document.getElementById('expenseSubcategory')?.value || '',
        paymentMethod: document.getElementById('expensePayment').value,
        name: document.getElementById('expenseName').value,
        notes: document.getElementById('expenseNotes').value
    };

    if (expenseTracker.addExpense(expenseData)) {
        resetForm();
        updateDashboard();
        
        // Check if now over budget and show warning
        const budgetStatus = expenseTracker.getStatistics().budgetStatus;
        if (budgetStatus.isOverBudget) {
            const overByAmount = Math.abs(budgetStatus.remaining);
            Utils.showToast(
                `⚠️ Over Budget! You've exceeded by ${Utils.formatCurrency(overByAmount)}`,
                'warning'
            );
        }
    }
}

/**
 * Reset form
 */
function resetForm() {
    const form = document.getElementById('expenseForm');
    if (form) {
        form.reset();
        setDefaultDate();
        // Reset subcategory dropdown
        updateSubcategoryDropdown('expenseSubcategory', '');
    }
}

/**
 * Quick add expense from quick action buttons
 */
function quickAddExpense(name, amount, category, subcategory, paymentMethod) {
    const now = new Date();
    const date = now.toISOString().split('T')[0];
    const time = now.toTimeString().slice(0, 5);

    const expenseData = {
        name: name,
        amount: amount,
        category: category,
        subcategory: subcategory || '',
        paymentMethod: paymentMethod || 'Cash',
        date: date,
        time: time,
        notes: `Quick add: ${name}`
    };

    if (expenseTracker.addExpense(expenseData)) {
        updateDashboard();
        // Scroll to recent expenses to show the new entry
        const recentExpenses = document.getElementById('expensesList');
        if (recentExpenses) {
            recentExpenses.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
        
        // Check if now over budget and show warning
        const budgetStatus = expenseTracker.getStatistics().budgetStatus;
        if (budgetStatus.isOverBudget) {
            const overByAmount = Math.abs(budgetStatus.remaining);
            Utils.showToast(
                `⚠️ Over Budget! You've exceeded by ${Utils.formatCurrency(overByAmount)}`,
                'warning'
            );
        }
    }
}

/**
 * Edit expense - uses centralized ExpenseOperations
 */
const editExpense = (id) => dashboardExpenseHandlers.editExpense(id);

/**
 * Update expense - uses centralized ExpenseOperations
 */
function updateExpense() {
    dashboardExpenseHandlers.saveEditedExpense();
}

/**
 * Close edit modal - uses centralized ExpenseOperations
 */
const closeEditModal = () => dashboardExpenseHandlers.closeEditModal();

/**
 * Delete expense - uses centralized ExpenseOperations
 */
const deleteExpense = (id) => dashboardExpenseHandlers.deleteExpense(id);

/**
 * Filter expenses
 */
function filterExpenses() {
    updateExpensesList();
}

/**
 * Search expenses
 */
function searchExpenses() {
    updateExpensesList();
}

function formatMonthKeyLabel(monthKey) {
    const [year, month] = monthKey.split('-').map(Number);
    const date = new Date(year, month - 1, 1);
    return date.toLocaleString('en-US', { month: 'short', year: 'numeric' });
}

function ensureThreeBudgetModalInputs() {
    const previousInput = document.getElementById('budgetInputPrevious');
    const currentInput = document.getElementById('budgetInputCurrent');
    const nextInput = document.getElementById('budgetInputNext');
    if (previousInput && currentInput && nextInput) {
        return;
    }

    const legacyInput = document.getElementById('budgetInput');
    const modalBody = document.querySelector('#budgetModal .modal-body');
    if (!legacyInput || !modalBody) {
        return;
    }

    modalBody.innerHTML = `
        <div class="form-group">
            <label id="budgetPreviousLabel" for="budgetInputPrevious">
                <i class="fas fa-rupee-sign"></i> Previous Month Budget
            </label>
            <input type="number" id="budgetInputPrevious" placeholder="Enter previous month budget" step="100" min="0">
        </div>
        <div class="form-group">
            <label id="budgetCurrentLabel" for="budgetInputCurrent">
                <i class="fas fa-rupee-sign"></i> Current Month Budget
            </label>
            <input type="number" id="budgetInputCurrent" placeholder="Enter current month budget" step="100" min="0">
        </div>
        <div class="form-group">
            <label id="budgetNextLabel" for="budgetInputNext">
                <i class="fas fa-rupee-sign"></i> Next Month Budget
            </label>
            <input type="number" id="budgetInputNext" placeholder="Enter next month budget" step="100" min="0">
        </div>
    `;
}

/**
 * Edit budget
 */
function editBudget() {
    ensureThreeBudgetModalInputs();
    const budgets = expenseTracker.getEditableThreeMonthBudgets();

    const previousLabel = document.getElementById('budgetPreviousLabel');
    const currentLabel = document.getElementById('budgetCurrentLabel');
    const nextLabel = document.getElementById('budgetNextLabel');

    if (previousLabel) previousLabel.textContent = `${formatMonthKeyLabel(budgets.previous.monthKey)} Budget`;
    if (currentLabel) currentLabel.textContent = `${formatMonthKeyLabel(budgets.current.monthKey)} Budget`;
    if (nextLabel) nextLabel.textContent = `${formatMonthKeyLabel(budgets.next.monthKey)} Budget`;

    const previousInput = document.getElementById('budgetInputPrevious');
    const currentInput = document.getElementById('budgetInputCurrent');
    const nextInput = document.getElementById('budgetInputNext');
    const legacyInput = document.getElementById('budgetInput');

    if (previousInput && currentInput && nextInput) {
        previousInput.value = budgets.previous.budget;
        currentInput.value = budgets.current.budget;
        nextInput.value = budgets.next.budget;
    } else if (legacyInput) {
        legacyInput.value = budgets.current.budget;
    }

    document.getElementById('budgetModal').classList.add('active');
}

/**
 * Save budget
 */
/**
 * Validate a budget input field. Returns error message or null.
 */
function validateBudgetInput(input, label) {
    const value = Number(input.value);
    if (input.value.trim() === '' || Number.isNaN(value)) return `${label} cannot be empty`;
    if (value < 0) return `${label} cannot be negative`;
    return null;
}

function saveBudget() {
    const previousInput = document.getElementById('budgetInputPrevious');
    const currentInput = document.getElementById('budgetInputCurrent');
    const nextInput = document.getElementById('budgetInputNext');
    const legacyInput = document.getElementById('budgetInput');

    if (previousInput && currentInput && nextInput) {
        const checks = [
            { input: previousInput, label: 'Previous Month Budget' },
            { input: currentInput,  label: 'Current Month Budget' },
            { input: nextInput,     label: 'Next Month Budget' }
        ];
        for (const { input, label } of checks) {
            const err = validateBudgetInput(input, label);
            if (err) { Utils.showToast(err, 'error'); input.focus(); return; }
        }
        if (expenseTracker.updateThreeMonthBudgets({ previous: previousInput.value, current: currentInput.value, next: nextInput.value })) {
            closeBudgetModal();
            updateDashboard();
        }
        return;
    }

    if (legacyInput) {
        const err = validateBudgetInput(legacyInput, 'Budget amount');
        if (err) { Utils.showToast(err, 'error'); legacyInput.focus(); return; }
        if (expenseTracker.updateBudget(legacyInput.value)) {
            closeBudgetModal();
            updateDashboard();
        }
    }
}

/**
 * Close budget modal
 */
function closeBudgetModal() {
    document.getElementById('budgetModal').classList.remove('active');
}

/**
 * Toggle theme
 */
globalThis.toggleTheme = () => {
    Utils.toggleTheme({ showToast: true });
};

// Load saved theme on page load
document.addEventListener('DOMContentLoaded', () => {
    Utils.applySavedTheme();
});

// Expose functions to global scope for onclick handlers
// Note: toggleSidebar and closeSidebar are already exposed in setupSidebarHandlers
globalThis.editBudget = editBudget;
globalThis.resetForm = resetForm;
globalThis.quickAddExpense = quickAddExpense;
globalThis.closeBudgetModal = closeBudgetModal;
globalThis.saveBudget = saveBudget;
globalThis.closeEditModal = closeEditModal;
globalThis.updateExpense = updateExpense;
globalThis.editExpense = editExpense;
globalThis.deleteExpense = deleteExpense;