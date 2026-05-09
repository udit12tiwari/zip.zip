/**
 * All Expenses Page JavaScript - ExpenseApp
 * Handles filtering, sorting, viewing, and exporting expenses
 */

// Global variables (expenseTracker is declared in expense-tracker.js)
let currentFilters = {
    period: 'all',
    categories: [], // Array to support multiple category selections
    payments: [], // Array to support multiple payment selections
    search: '',
    minAmount: null,
    maxAmount: null,
    customDateStart: null,
    customDateEnd: null
};
let currentSort = 'date-desc';
let currentView = 'list';
let selectedExportFormat = 'json';
let allExpenseBudgetView = 'auto'; // 'auto' | 'monthly' | 'custom'

const allExpenseHandlers = ExpenseOperations.createPageHandlers({
    modalId: 'editExpenseModal',
    formPrefix: 'editExpense',
    formId: 'editExpenseForm',
    subcategoryDropdownUpdater: updateEditSubcategoryDropdown,
    deleteShowDetails: true,
    onSaveSuccess: () => loadData(),
    onDeleteSuccess: () => loadData()
});

/**
 * Initialize the page
 */
document.addEventListener('DOMContentLoaded', () => {
    // Initialize clock
    Utils.updateClock();
    setInterval(() => Utils.updateClock(), 1000);
    
    // Wait for expenseTracker to be initialized
    if (typeof expenseTracker === 'undefined') {
        setTimeout(() => {
            initializeFilters();
            loadData();
            populateEditFormDropdowns();
        }, 100);
    } else {
        initializeFilters();
        loadData();
        populateEditFormDropdowns();
    }
});

/**
 * Initialize filters
 */
function initializeFilters() {
    // Setup sidebar toggle/close handlers (consistent with other pages)
    Utils.setupSidebarHandlers();

    // Populate category filters
    populateCategoryFilters();
    
    // Populate payment filters
    populatePaymentFilters();

    // Setup budget view toggle
    setupAllExpenseBudgetViewToggle();
}

/**
 * Populate edit form dropdowns
 */
function populateEditFormDropdowns() {
    // Populate category dropdown
    const categorySelect = document.getElementById('editExpenseCategory');
    if (categorySelect && CONFIG.CATEGORIES) {
        categorySelect.innerHTML = '<option value="">Select Category</option>';
        
        // Get categories sorted by usage (most used first)
        const sortedCategories = typeof getSortedCategories === 'function' 
            ? getSortedCategories() 
            : CONFIG.CATEGORIES;
        
        sortedCategories.forEach(cat => {
            const option = document.createElement('option');
            option.value = cat.value;
            option.textContent = cat.label;
            categorySelect.appendChild(option);
        });
    }
    
    // Populate payment dropdown
    const paymentSelect = document.getElementById('editExpensePayment');
    if (paymentSelect && CONFIG.PAYMENT_METHODS) {
        paymentSelect.innerHTML = '<option value="">Select Payment</option>';
        
        // Get payment methods sorted by usage (most used first)
        const sortedPaymentMethods = typeof getSortedPaymentMethods === 'function'
            ? getSortedPaymentMethods()
            : CONFIG.PAYMENT_METHODS;
        
        sortedPaymentMethods.forEach(method => {
            const option = document.createElement('option');
            option.value = method.value;
            option.textContent = method.label;
            paymentSelect.appendChild(option);
        });
    }
    
    // Setup category change handler for edit form
    if (categorySelect) {
        categorySelect.addEventListener('change', function() {
            updateEditSubcategoryDropdown(this.value);
        });
    }
}

/**
 * Update subcategory dropdown in edit form
 */
function updateEditSubcategoryDropdown(category) {
    const subcategorySelect = document.getElementById('editExpenseSubcategory');
    if (!subcategorySelect) return;
    
    subcategorySelect.innerHTML = '<option value="">Select Subcategory (Optional)</option>';
    
    if (category && CONFIG.SUBCATEGORIES?.[category]) {
        // Get subcategories sorted by usage (most used first)
        const sortedSubcategories = typeof getSortedSubcategories === 'function'
            ? getSortedSubcategories(category)
            : CONFIG.SUBCATEGORIES[category].map(sub => ({ value: sub, label: sub }));
        
        sortedSubcategories.forEach(subcat => {
            const option = document.createElement('option');
            option.value = subcat.value || subcat;
            option.textContent = subcat.label || subcat;
            subcategorySelect.appendChild(option);
        });
    }
}

/**
 * Populate category filters
 */
function populateCategoryFilters() {
    const container = document.getElementById('categoryFilters');
    if (!container) return;

    container.querySelectorAll('.chip-btn:not([data-category="all"])').forEach(btn => btn.remove());
    
    CONFIG.CATEGORIES.forEach(category => {
        const button = document.createElement('button');
        button.className = 'chip-btn';
        button.dataset.category = category.value;
        button.onclick = () => applyCategoryFilter(category.value);
        button.innerHTML = `<i class="${category.icon}"></i> ${category.value}`;
        container.appendChild(button);
    });
}

/**
 * Populate payment filters
 */
function populatePaymentFilters() {
    const container = document.getElementById('paymentFilters');
    if (!container) return;

    container.querySelectorAll('.chip-btn:not([data-payment="all"])').forEach(btn => btn.remove());
    
    CONFIG.PAYMENT_METHODS.forEach(method => {
        const button = document.createElement('button');
        button.className = 'chip-btn';
        button.dataset.payment = method.value;
        button.onclick = () => applyPaymentFilter(method.value);
        button.innerHTML = `<i class="${method.icon}"></i> ${method.value}`;
        container.appendChild(button);
    });
}

/**
 * Load and display data
 */
function loadData() {
    syncAllExpenseBudgetViewUI();
    updateStatistics();
    displayExpenses();
}

function formatNotesPreview(notes, maxLength) {
    if (!notes) return '';

    const hasOverflow = notes.length > maxLength;
    const suffix = hasOverflow ? '...' : '';
    return `${notes.substring(0, maxLength)}${suffix}`;
}

/**
 * Update statistics
 */
function updateStatistics() {
    const expenses = getFilteredExpenses();
    
    const totalExpenses = expenses.length;
    const totalAmount = expenses.reduce((sum, exp) => sum + exp.amount, 0);
    const avgExpense = totalExpenses > 0 ? totalAmount / totalExpenses : 0;
    const highestExpense = totalExpenses > 0 ? Math.max(...expenses.map(e => e.amount)) : 0;
    
    document.getElementById('totalExpenses').textContent = totalExpenses;
    document.getElementById('totalAmount').textContent = Utils.formatCurrency(totalAmount);
    document.getElementById('avgExpense').textContent = Utils.formatCurrency(avgExpense);
    document.getElementById('highestExpense').textContent = Utils.formatCurrency(highestExpense);
}

/**
 * Get filtered expenses
 */
function getFilteredExpenses() {
    let expenses = expenseTracker.getAllExpenses();

    // When in custom budget view mode, restrict to budget date range
    if (allExpenseBudgetView === 'custom') {
        const customStatus = expenseTracker.getPreferredCustomBudgetStatus();
        if (customStatus) {
            expenses = expenses.filter(exp => {
                const d = (exp.date || '').split('T')[0];
                return d >= customStatus.startDate && d <= customStatus.endDate;
            });
        }
    } else if (currentFilters.period !== 'all') {
        expenses = filterByPeriod(expenses, currentFilters.period);
    }
    
    // Filter by custom date range
    if (currentFilters.customDateStart && currentFilters.customDateEnd) {
        expenses = expenses.filter(exp => {
            const expDate = new Date(exp.date);
            const startDate = new Date(currentFilters.customDateStart);
            const endDate = new Date(currentFilters.customDateEnd);
            return expDate >= startDate && expDate <= endDate;
        });
    }
    
    // Filter by categories (multiple selection support)
    if (currentFilters.categories.length > 0) {
        expenses = expenses.filter(exp => currentFilters.categories.includes(exp.category));
    }
    
    // Filter by payment methods (multiple selection support)
    if (currentFilters.payments.length > 0) {
        expenses = expenses.filter(exp => currentFilters.payments.includes(exp.paymentMethod));
    }
    
    // Filter by amount range
    if (currentFilters.minAmount !== null) {
        expenses = expenses.filter(exp => exp.amount >= currentFilters.minAmount);
    }
    if (currentFilters.maxAmount !== null) {
        expenses = expenses.filter(exp => exp.amount <= currentFilters.maxAmount);
    }
    
    // Filter by search term
    if (currentFilters.search) {
        const term = currentFilters.search.toLowerCase();
        expenses = expenses.filter(exp => 
            exp.name?.toLowerCase().includes(term) ||
            exp.category.toLowerCase().includes(term) ||
            exp.subcategory?.toLowerCase().includes(term) ||
            exp.notes?.toLowerCase().includes(term)
        );
    }
    
    // Sort expenses (uses shared Utils.sortExpenses)
    expenses = Utils.sortExpenses(expenses, currentSort);
    
    return expenses;
}

/**
 * Filter by period
 */
function filterByPeriod(expenses, period) {
    switch (period) {
        case 'today':
            return expenses.filter(exp => Utils.isToday(new Date(exp.date)));
        case 'week':
            return expenses.filter(exp => Utils.isThisWeek(new Date(exp.date)));
        case 'month':
            return expenses.filter(exp => Utils.isThisMonth(new Date(exp.date)));
        case 'lastMonth':
            return expenses.filter(exp => Utils.isLastMonth(new Date(exp.date)));
        default:
            return expenses;
    }
}

/**
 * Display expenses
 */
function displayExpenses() {
    const expenses = getFilteredExpenses();
    const container = document.getElementById('expensesList');
    const countElement = document.getElementById('expenseCount');
    
    if (!container) return;
    
    countElement.textContent = expenses.length;
    
    if (expenses.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-inbox"></i>
                <p>No expenses found</p>
                <small>Try adjusting your filters or add new expenses</small>
            </div>
        `;
        return;
    }
    
    // Render based on current view
    if (currentView === 'list') {
        renderListView(expenses, container);
    } else if (currentView === 'table') {
        renderTableView(expenses, container);
    } else if (currentView === 'grid') {
        renderGridView(expenses, container);
    }
    
    // Add event delegation for action buttons
    attachExpenseActionHandlers(container);
}

/**
 * Attach event handlers for expense action buttons
 */
function attachExpenseActionHandlers(container) {
    // Remove existing listeners (if any) and add new ones
    container.querySelectorAll('.expense-action-btn').forEach(btn => {
        btn.onclick = function(e) {
            e.preventDefault();
            e.stopPropagation();
            
            const action = this.dataset.action;
            const id = Number.parseInt(this.dataset.id, 10);
            
            if (action === 'edit') {
                editExpense(id);
            } else if (action === 'delete') {
                deleteExpense(id);
            }
        };
    });
}

/**
 * Render list view
 */
function renderListView(expenses, container) {
    container.className = 'expenses-list-view';
    container.innerHTML = expenses.map(expense => {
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
                        ${expense.notes ? `<span><i class="fas fa-sticky-note"></i> ${formatNotesPreview(expense.notes, 50)}</span>` : ''}
                    </div>
                </div>
                <div class="expense-actions">
                    <button class="expense-action-btn edit" data-action="edit" data-id="${expense.id}" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="expense-action-btn delete" data-action="delete" data-id="${expense.id}" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

/**
 * Render table view
 */
function renderTableView(expenses, container) {
    container.className = 'expenses-table-view';
    container.innerHTML = `
        <table class="expenses-table">
            <thead>
                <tr>
                    <th>Date</th>
                    <th>Time</th>
                    <th>Name</th>
                    <th>Amount</th>
                    <th>Category</th>
                    <th>Payment</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
                ${expenses.map(expense => {
                    const categoryConfig = Utils.getCategoryConfig(expense.category);
                    return `
                        <tr data-id="${expense.id}">
                            <td>${Utils.formatDate(expense.date)}</td>
                            <td>${expense.time || '--:--'}</td>
                            <td>
                                <div style="display: flex; align-items: center; gap: 0.5rem;">
                                    <i class="${categoryConfig.icon}" style="color: ${categoryConfig.color}"></i>
                                    <span>${expense.name || expense.category}</span>
                                </div>
                            </td>
                            <td style="font-weight: 600; color: var(--primary-color);">${Utils.formatCurrency(expense.amount)}</td>
                            <td>${expense.category}${expense.subcategory ? ' → ' + expense.subcategory : ''}</td>
                            <td>${expense.paymentMethod}</td>
                            <td>
                                <div style="display: flex; gap: 0.5rem;">
                                    <button class="expense-action-btn edit" data-action="edit" data-id="${expense.id}" title="Edit">
                                        <i class="fas fa-edit"></i>
                                    </button>
                                    <button class="expense-action-btn delete" data-action="delete" data-id="${expense.id}" title="Delete">
                                        <i class="fas fa-trash"></i>
                                    </button>
                                </div>
                            </td>
                        </tr>
                    `;
                }).join('')}
            </tbody>
        </table>
    `;
}

/**
 * Render grid view
 */
function renderGridView(expenses, container) {
    container.className = 'expenses-grid-view';
    container.innerHTML = expenses.map(expense => {
        const categoryConfig = Utils.getCategoryConfig(expense.category);
        return `
            <div class="expense-card" data-id="${expense.id}">
                <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 1rem;">
                    <div style="display: flex; align-items: center; gap: 0.75rem;">
                        <div class="expense-icon" style="border-color: ${categoryConfig.color}; width: 40px; height: 40px;">
                            <i class="${categoryConfig.icon}" style="color: ${categoryConfig.color}; font-size: 1.125rem;"></i>
                        </div>
                        <div>
                            <div style="font-weight: 600; color: var(--text-primary);">${expense.name || expense.category}</div>
                            <div style="font-size: 0.8125rem; color: var(--text-muted);">${Utils.formatDate(expense.date)}${expense.time ? ' ' + expense.time : ''}</div>
                        </div>
                    </div>
                    <div style="font-size: 1.25rem; font-weight: 700; color: var(--primary-color);">
                        ${Utils.formatCurrency(expense.amount)}
                    </div>
                </div>
                <div style="display: flex; flex-direction: column; gap: 0.5rem; margin-bottom: 1rem; font-size: 0.8125rem; color: var(--text-muted);">
                    <div><i class="fas fa-tag" style="width: 16px;"></i> ${expense.category}${expense.subcategory ? ' → ' + expense.subcategory : ''}</div>
                    <div><i class="fas fa-credit-card" style="width: 16px;"></i> ${expense.paymentMethod}</div>
                    ${expense.notes ? `<div><i class="fas fa-sticky-note" style="width: 16px;"></i> ${formatNotesPreview(expense.notes, 40)}</div>` : ''}
                </div>
                <div style="display: flex; gap: 0.5rem;">
                    <button class="expense-action-btn edit" data-action="edit" data-id="${expense.id}" style="flex: 1;" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="expense-action-btn delete" data-action="delete" data-id="${expense.id}" style="flex: 1;" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

/**
 * Apply time filter
 */
function applyTimeFilter(period) {
    currentFilters.period = period;
    
    // Update UI
    document.querySelectorAll('.filter-btn[data-period]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.period === period);
    });
    
    // Hide custom date if not selected
    if (period !== 'custom') {
        document.getElementById('customDateRow').style.display = 'none';
        currentFilters.customDateStart = null;
        currentFilters.customDateEnd = null;
    }
    
    applyFilters();
}

/**
 * Toggle custom date range
 */
function toggleCustomDate() {
    const customRow = document.getElementById('customDateRow');
    const isVisible = customRow.style.display !== 'none';
    
    if (isVisible) {
        customRow.style.display = 'none';
        currentFilters.period = 'all';
        currentFilters.customDateStart = null;
        currentFilters.customDateEnd = null;
        document.querySelector('.filter-btn[data-period="all"]').classList.add('active');
        document.querySelector('.filter-btn[data-period="custom"]').classList.remove('active');
    } else {
        customRow.style.display = 'block';
        currentFilters.period = 'custom';
        document.querySelectorAll('.filter-btn[data-period]').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.period === 'custom');
        });
        
        // Set date values if inputs have values
        const startDate = document.getElementById('startDate').value;
        const endDate = document.getElementById('endDate').value;
        if (startDate) currentFilters.customDateStart = startDate;
        if (endDate) currentFilters.customDateEnd = endDate;
    }
    
    applyFilters();
}

/**
 * Apply category filter (supports multiple selections)
 */
function applyCategoryFilter(category) {
    if (category === 'all') {
        // Clear all category filters
        currentFilters.categories = [];
        document.querySelectorAll('.chip-btn[data-category]').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.category === 'all');
        });
    } else {
        // Toggle category in array
        const index = currentFilters.categories.indexOf(category);
        if (index > -1) {
            // Remove category
            currentFilters.categories.splice(index, 1);
        } else {
            // Add category
            currentFilters.categories.push(category);
        }
        
        // Update UI
        const allBtn = document.querySelector('.chip-btn[data-category="all"]');
        const categoryBtn = document.querySelector(`.chip-btn[data-category="${category}"]`);
        
        // Toggle this button
        if (categoryBtn) {
            categoryBtn.classList.toggle('active');
        }
        
        // Update "All" button - active only if no categories selected
        if (allBtn) {
            allBtn.classList.toggle('active', currentFilters.categories.length === 0);
        }
    }
    
    applyFilters();
}

/**
 * Apply payment filter (supports multiple selections)
 */
function applyPaymentFilter(payment) {
    if (payment === 'all') {
        // Clear all payment filters
        currentFilters.payments = [];
        document.querySelectorAll('.chip-btn[data-payment]').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.payment === 'all');
        });
    } else {
        // Toggle payment in array
        const index = currentFilters.payments.indexOf(payment);
        if (index > -1) {
            // Remove payment
            currentFilters.payments.splice(index, 1);
        } else {
            // Add payment
            currentFilters.payments.push(payment);
        }
        
        // Update UI
        const allBtn = document.querySelector('.chip-btn[data-payment="all"]');
        const paymentBtn = document.querySelector(`.chip-btn[data-payment="${payment}"]`);
        
        // Toggle this button
        if (paymentBtn) {
            paymentBtn.classList.toggle('active');
        }
        
        // Update "All" button - active only if no payments selected
        if (allBtn) {
            allBtn.classList.toggle('active', currentFilters.payments.length === 0);
        }
    }
    
    applyFilters();
}

/**
 * Apply all filters
 */
function applyFilters() {
    // Update search filter
    const searchInput = document.getElementById('searchInput');
    currentFilters.search = searchInput.value.trim();
    
    // Update amount filters
    const minAmount = document.getElementById('minAmount').value;
    const maxAmount = document.getElementById('maxAmount').value;
    currentFilters.minAmount = minAmount ? Number.parseFloat(minAmount) : null;
    currentFilters.maxAmount = maxAmount ? Number.parseFloat(maxAmount) : null;
    
    // Update custom date filters
    if (currentFilters.period === 'custom') {
        const startDate = document.getElementById('startDate').value;
        const endDate = document.getElementById('endDate').value;
        currentFilters.customDateStart = startDate || null;
        currentFilters.customDateEnd = endDate || null;
    }
    
    // Show/hide clear search button
    const clearBtn = document.querySelector('.search-clear');
    if (clearBtn) {
        clearBtn.style.display = currentFilters.search ? 'flex' : 'none';
    }
    
    // Update display
    updateStatistics();
    displayExpenses();
}

/**
 * Clear search
 */
function clearSearch() {
    document.getElementById('searchInput').value = '';
    applyFilters();
}

/**
 * Reset filters
 */
function resetFilters() {
    currentFilters = {
        period: 'all',
        categories: [],
        payments: [],
        search: '',
        minAmount: null,
        maxAmount: null,
        customDateStart: null,
        customDateEnd: null
    };
    
    // Reset UI
    document.getElementById('searchInput').value = '';
    document.getElementById('minAmount').value = '';
    document.getElementById('maxAmount').value = '';
    document.getElementById('startDate').value = '';
    document.getElementById('endDate').value = '';
    document.getElementById('customDateRow').style.display = 'none';
    
    document.querySelectorAll('.filter-btn[data-period]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.period === 'all');
    });
    
    document.querySelectorAll('.chip-btn[data-category]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.category === 'all');
    });
    
    document.querySelectorAll('.chip-btn[data-payment]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.payment === 'all');
    });
    
    applyFilters();
}

/**
 * Handle sort change
 */
function handleSortChange() {
    const select = document.getElementById('sortSelect');
    currentSort = select.value;
    displayExpenses();
}

/**
 * Change view
 */
function changeView(view) {
    currentView = view;
    
    // Update UI
    document.querySelectorAll('.view-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.view === view);
    });
    
    displayExpenses();
}

/**
 * Edit expense
 */
/**
 * Edit expense - uses centralized ExpenseOperations
 */
const editExpense = (id) => allExpenseHandlers.editExpense(id);

/**
 * Save edited expense - uses centralized ExpenseOperations
 */
function saveEditedExpense() {
    allExpenseHandlers.saveEditedExpense();
}

/**
 * Close edit modal - uses centralized ExpenseOperations
 */
const closeEditModal = () => allExpenseHandlers.closeEditModal();

/**
 * Delete expense - uses centralized ExpenseOperations
 */
const deleteExpense = (id) => allExpenseHandlers.deleteExpense(id);

/**
 * Setup budget view toggle for All Expenses page
 */
function setupAllExpenseBudgetViewToggle() {
    const monthlyBtn = document.getElementById('allExpBudgetViewMonthlyBtn');
    const customBtn = document.getElementById('allExpBudgetViewCustomBtn');
    if (!monthlyBtn || !customBtn) return;

    monthlyBtn.addEventListener('click', () => {
        allExpenseBudgetView = 'monthly';
        syncAllExpenseBudgetViewUI();
        loadData();
    });

    customBtn.addEventListener('click', () => {
        const preferredCustomStatus = expenseTracker.getPreferredCustomBudgetStatus();
        if (!preferredCustomStatus) {
            const changeExisting = confirm(
                'No custom budget found.\nPress OK to edit an existing budget, or Cancel to add a new one.'
            );
            sessionStorage.setItem('customBudgetAdminIntent', changeExisting ? 'edit' : 'add');
            globalThis.location.href = 'admin.html#tab-custom-budgets';
            return;
        }
        allExpenseBudgetView = 'custom';
        syncAllExpenseBudgetViewUI();
        loadData();
    });

    syncAllExpenseBudgetViewUI();
}

function applyAllExpCustomContext(activeCustomStatus, contextEl, budgetExportBtn) {
    if (contextEl) {
        const suffix = activeCustomStatus.isActive ? '' : ' (Latest)';
        contextEl.textContent = `${activeCustomStatus.name}${suffix} | ${activeCustomStatus.startDate} → ${activeCustomStatus.endDate}`;
        contextEl.style.display = '';
    }
    if (budgetExportBtn) budgetExportBtn.style.display = '';
    document.querySelectorAll('.filter-btn[data-period]').forEach(btn => {
        btn.disabled = true;
        btn.style.opacity = '0.5';
        btn.title = 'Period filter disabled in custom budget mode';
    });
}

function applyAllExpMonthlyContext(contextEl, budgetExportBtn) {
    if (contextEl) contextEl.style.display = 'none';
    if (budgetExportBtn) budgetExportBtn.style.display = 'none';
    document.querySelectorAll('.filter-btn[data-period]').forEach(btn => {
        btn.disabled = false;
        btn.style.opacity = '';
        btn.title = '';
    });
}

/**
 * Sync budget view toggle UI state
 */
function syncAllExpenseBudgetViewUI() {
    const monthlyBtn = document.getElementById('allExpBudgetViewMonthlyBtn');
    const customBtn = document.getElementById('allExpBudgetViewCustomBtn');
    if (!monthlyBtn || !customBtn) return;

    const activeCustomStatus = expenseTracker.getPreferredCustomBudgetStatus();

    // Resolve 'auto' on first call
    if (allExpenseBudgetView === 'auto') {
        allExpenseBudgetView = activeCustomStatus ? 'custom' : 'monthly';
    }

    // If custom mode but no active budget, fall back to monthly
    if (allExpenseBudgetView === 'custom' && !activeCustomStatus) {
        allExpenseBudgetView = 'monthly';
    }

    // Show/hide custom button
    customBtn.style.display = activeCustomStatus ? '' : 'none';

    // Update button active states
    monthlyBtn.classList.toggle('active', allExpenseBudgetView === 'monthly');
    monthlyBtn.setAttribute('aria-pressed', allExpenseBudgetView === 'monthly' ? 'true' : 'false');
    customBtn.classList.toggle('active', allExpenseBudgetView === 'custom');
    customBtn.setAttribute('aria-pressed', allExpenseBudgetView === 'custom' ? 'true' : 'false');

    const contextEl = document.getElementById('allExpBudgetViewContext');
    const budgetExportBtn = document.getElementById('budgetExportBtn');

    if (allExpenseBudgetView === 'custom' && activeCustomStatus) {
        applyAllExpCustomContext(activeCustomStatus, contextEl, budgetExportBtn);
    } else {
        applyAllExpMonthlyContext(contextEl, budgetExportBtn);
    }
}

/**
 * Export expenses (quick export)
 */
function exportExpenses() {
    // Full export — all expenses regardless of active filters or budget view
    const allExpenses = expenseTracker.getAllExpenses();
    const budgetStatus = expenseTracker.getBudgetStatus();
    const exportData = {
        expenses: allExpenses,
        budget: budgetStatus.budget,
        monthlyBudgets: expenseTracker.monthlyBudgets,
        customDurationBudgets: expenseTracker.customDurationBudgets || [],
        exportedAt: new Date().toISOString(),
        version: CONFIG.VERSION
    };

    const dataStr = JSON.stringify(exportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `expenses_full_${Utils.getTodayDate()}.json`;
    link.click();
    URL.revokeObjectURL(url);

    Utils.showToast('Full export downloaded successfully', 'success');
}

/**
 * Export expenses for the active custom budget period
 */
function exportBudgetExpenses() {
    const activeCustomStatus = expenseTracker.getPreferredCustomBudgetStatus();
    if (!activeCustomStatus) {
        Utils.showToast('No custom budget to export', 'warning');
        return;
    }

    const allExpenses = expenseTracker.getAllExpenses();
    const periodExpenses = allExpenses.filter(exp => {
        const d = (exp.date || '').split('T')[0];
        return d >= activeCustomStatus.startDate && d <= activeCustomStatus.endDate;
    });

    const exportData = {
        budget: {
            name: activeCustomStatus.name,
            startDate: activeCustomStatus.startDate,
            endDate: activeCustomStatus.endDate,
            amount: activeCustomStatus.amount,
            spent: activeCustomStatus.spent,
            remaining: activeCustomStatus.remaining
        },
        expenses: periodExpenses,
        exportedAt: new Date().toISOString(),
        version: CONFIG.VERSION
    };

    const dataStr = JSON.stringify(exportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `budget_${activeCustomStatus.startDate}_to_${activeCustomStatus.endDate}.json`;
    link.click();
    URL.revokeObjectURL(url);

    Utils.showToast(`Budget export: ${periodExpenses.length} expenses downloaded`, 'success');
}

/**
 * Open export modal
 */
function openExportModal() {
    document.getElementById('exportModal').classList.add('active');
}

/**
 * Close export modal
 */
function closeExportModal() {
    document.getElementById('exportModal').classList.remove('active');
}

/**
 * Select export format
 */
function selectFormat(format) {
    selectedExportFormat = format;
    
    document.querySelectorAll('.format-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.format === format);
    });
}

/**
 * Generate preview
 */
function generatePreview() {
    const expenses = getFilteredExpenses();
    const selectedFields = getSelectedFields();
    
    let preview = '';
    
    if (selectedExportFormat === 'json') {
        const exportData = expenses.map(exp => {
            const filtered = {};
            selectedFields.forEach(field => {
                filtered[field] = exp[field];
            });
            return filtered;
        });
        preview = JSON.stringify(exportData, null, 2);
    } else if (selectedExportFormat === 'csv') {
        // CSV preview
        const headers = selectedFields.join(',');
        const rows = expenses.map(exp => 
            selectedFields.map(field => {
                const value = exp[field] || '';
                return typeof value === 'string' && value.includes(',') ? `"${value}"` : value;
            }).join(',')
        );
        preview = headers + '\n' + rows.join('\n');
    } else if (selectedExportFormat === 'excel') {
        preview = 'Excel format will be generated on download.\nFields: ' + selectedFields.join(', ');
    }
    
    document.getElementById('exportPreview').innerHTML = `<pre><code>${preview.substring(0, 1000)}${preview.length > 1000 ? '\n... (preview truncated)' : ''}</code></pre>`;
}

/**
 * Get selected fields
 */
function getSelectedFields() {
    const fields = [];
    const checkboxes = document.querySelectorAll('.field-checkboxes input[type="checkbox"]');
    
    checkboxes.forEach(checkbox => {
        if (checkbox.checked) {
            const field = checkbox.id.replace('field_', '');
            fields.push(field);
        }
    });
    
    return fields;
}

/**
 * Execute export
 */
function executeExport() {
    const expenses = getFilteredExpenses();
    const selectedFields = getSelectedFields();
    
    if (selectedFields.length === 0) {
        Utils.showToast('Please select at least one field to export', 'warning');
        return;
    }
    
    const exportData = expenses.map(exp => {
        const filtered = {};
        selectedFields.forEach(field => {
            filtered[field] = exp[field];
        });
        return filtered;
    });
    
    let dataStr, mimeType, filename;
    
    if (selectedExportFormat === 'json') {
        dataStr = JSON.stringify(exportData, null, 2);
        mimeType = 'application/json';
        filename = `expenses_custom_${Utils.getTodayDate()}.json`;
    } else if (selectedExportFormat === 'csv') {
        const headers = selectedFields.join(',');
        const rows = exportData.map(exp => 
            selectedFields.map(field => {
                const value = exp[field] || '';
                return typeof value === 'string' && value.includes(',') ? `"${value}"` : value;
            }).join(',')
        );
        dataStr = headers + '\n' + rows.join('\n');
        mimeType = 'text/csv';
        filename = `expenses_custom_${Utils.getTodayDate()}.csv`;
    } else if (selectedExportFormat === 'excel') {
        // For Excel, we'll use CSV format with .xlsx extension
        // In a production app, you'd use a library like SheetJS
        const headers = selectedFields.join(',');
        const rows = exportData.map(exp => 
            selectedFields.map(field => {
                const value = exp[field] || '';
                return typeof value === 'string' && value.includes(',') ? `"${value}"` : value;
            }).join(',')
        );
        dataStr = headers + '\n' + rows.join('\n');
        mimeType = 'text/csv';
        filename = `expenses_custom_${Utils.getTodayDate()}.xlsx`;
    }
    
    const dataBlob = new Blob([dataStr], { type: mimeType });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
    
    Utils.showToast(`Exported ${expenses.length} expenses as ${selectedExportFormat.toUpperCase()}`, 'success');
    closeExportModal();
}

// Theme toggle function
globalThis.toggleTheme = () => {
    Utils.toggleTheme({ showToast: false });
};

/**
 * Toggle filter pill dropdown
 */
function toggleFilterDropdown(name) {
    const pill = document.getElementById('filterPill' + name.charAt(0).toUpperCase() + name.slice(1));
    if (!pill) return;
    const wasOpen = pill.classList.contains('open');
    // Close all dropdowns first
    closeAllFilterDropdowns();
    // Toggle the clicked one
    if (!wasOpen) {
        pill.classList.add('open');
    }
}

/**
 * Close all filter dropdowns
 */
function closeAllFilterDropdowns() {
    document.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('open'));
}

// Close dropdowns when clicking outside
document.addEventListener('click', function(e) {
    if (!e.target.closest('.filter-pill')) {
        closeAllFilterDropdowns();
    }
});

/**
 * Handle "More" button overflow
 * Moves pills that don't fit in a single line into the "More" dropdown
 */
function handleFilterOverflow() {
    const bar = document.querySelector('.filter-bar');
    const morePill = document.getElementById('filterPillMore');
    const moreDropdown = document.getElementById('dropdown-more');
    if (!bar || !morePill || !moreDropdown) return;

    // Get all regular pills (not the "more" pill)
    const pills = Array.from(bar.querySelectorAll('.filter-pill:not(.filter-pill-more)'));

    // Reset: move any pills back from the More dropdown to the bar
    pills.forEach(pill => {
        pill.style.display = '';
        if (pill.parentElement === moreDropdown) {
            morePill.before(pill);
        }
    });
    morePill.style.display = 'none';
    moreDropdown.innerHTML = '';

    // Measure the bar
    const barRect = bar.getBoundingClientRect();
    const barTop = barRect.top;
    const overflowPills = [];

    pills.forEach(pill => {
        const pillRect = pill.getBoundingClientRect();
        // If pill top is significantly below the bar top, it has wrapped
        if (pillRect.top > barTop + 10) {
            overflowPills.push(pill);
        }
    });

    if (overflowPills.length > 0) {
        morePill.style.display = '';
        overflowPills.forEach(pill => {
            // Clone the pill button as a simple entry in More dropdown
            const clone = pill.cloneNode(true);
            clone.style.display = '';
            clone.classList.remove('filter-pill');
            clone.classList.add('more-dropdown-item');
            // Make the pill button look like a dropdown item
            const btn = clone.querySelector('.pill-btn');
            if (btn) {
                btn.style.borderRadius = 'var(--radius-md)';
                btn.style.width = '100%';
                btn.style.justifyContent = 'flex-start';
            }
            // Move the dropdown to appear relative to the More menu
            const dropdown = clone.querySelector('.pill-dropdown');
            if (dropdown) {
                dropdown.style.position = 'static';
                dropdown.style.boxShadow = 'none';
                dropdown.style.border = 'none';
                dropdown.style.padding = '0.5rem 0 0 0';
                dropdown.style.display = 'none';
                dropdown.style.minWidth = 'unset';
            }
            moreDropdown.appendChild(clone);
            pill.style.display = 'none';
        });

        // Attach toggle events to cloned items
        moreDropdown.querySelectorAll('.more-dropdown-item .pill-btn').forEach(btn => {
            btn.addEventListener('click', function(e) {
                e.stopPropagation();
                const dropdown = this.parentElement.querySelector('.pill-dropdown');
                if (dropdown) {
                    const isVisible = dropdown.style.display === 'block';
                    // Close all nested dropdowns
                    moreDropdown.querySelectorAll('.pill-dropdown').forEach(d => d.style.display = 'none');
                    dropdown.style.display = isVisible ? 'none' : 'block';
                }
            });
        });
    }
}

// Run overflow check on load and resize
globalThis.addEventListener('load', () => setTimeout(handleFilterOverflow, 100));
globalThis.addEventListener('resize', handleFilterOverflow);
// Expose all functions to global scope for onclick handlers
globalThis.editExpense = editExpense;
globalThis.deleteExpense = deleteExpense;
globalThis.saveEditedExpense = saveEditedExpense;
globalThis.closeEditModal = closeEditModal;
globalThis.applyTimeFilter = applyTimeFilter;
globalThis.toggleCustomDate = toggleCustomDate;
globalThis.applyCategoryFilter = applyCategoryFilter;
globalThis.applyPaymentFilter = applyPaymentFilter;
globalThis.clearSearch = clearSearch;
globalThis.resetFilters = resetFilters;
globalThis.changeView = changeView;
globalThis.exportExpenses = exportExpenses;
globalThis.openExportModal = openExportModal;
globalThis.closeExportModal = closeExportModal;
globalThis.selectFormat = selectFormat;
globalThis.generatePreview = generatePreview;
globalThis.executeExport = executeExport;
globalThis.toggleFilterDropdown = toggleFilterDropdown;
globalThis.closeAllFilterDropdowns = closeAllFilterDropdowns;
globalThis.handleFilterOverflow = handleFilterOverflow;
globalThis.handleSortChange = handleSortChange;
globalThis.applyFilters = applyFilters;

document.addEventListener('DOMContentLoaded', () => Utils.applySavedTheme());

globalThis.addEventListener('storage', (event) => {
    if (event.key === CONFIG.STORAGE_KEYS.THEME) {
        Utils.applySavedTheme();
    }
});

globalThis.addEventListener('focus', () => Utils.applySavedTheme());