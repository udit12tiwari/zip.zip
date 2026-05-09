/**
 * Expense Tracker Module - ExpenseApp
 * Core functionality for expense management
 */

class ExpenseTracker {
    constructor() {
        this.expenses = [];
        this.budget = CONFIG.DEFAULT_BUDGET;
        this.monthlyBudgets = {};
        this.customDurationBudgets = [];
        this.currentFilter = {
            period: 'month',
            category: null,
            searchTerm: ''
        };
        this.init();
    }

    /**
     * Initialize the expense tracker
     */
    init() {
        this.loadData();
        this.setupAutoSave();
        this.setupAutoBackup();
    }

    /**
     * Load data from localStorage
     */
    loadData() {
        try {
            // Load expenses
            const savedExpenses = localStorage.getItem(CONFIG.STORAGE_KEYS.EXPENSES);
            if (savedExpenses) {
                this.expenses = JSON.parse(savedExpenses);
            }

            // Load custom duration budgets
            const savedCustomBudgets = localStorage.getItem(CONFIG.STORAGE_KEYS.CUSTOM_DURATION_BUDGETS);
            if (savedCustomBudgets) {
                const parsedCustomBudgets = JSON.parse(savedCustomBudgets);
                this.customDurationBudgets = Array.isArray(parsedCustomBudgets) ? parsedCustomBudgets : [];
            }

            // Load budget
            const savedBudget = localStorage.getItem(CONFIG.STORAGE_KEYS.BUDGET);
            const legacyBudget = this.parseStoredBudget(savedBudget);

            this.ensureMonthlyBudgets(legacyBudget);
            this.syncCurrentBudgetValue();
        } catch (error) {
            console.error('Error loading data:', error);
            Utils.showToast('Error loading data', 'error');
        }
    }

    parseStoredBudget(savedBudget) {
        if (!savedBudget) return null;

        let parsedBudget = null;
        try {
            parsedBudget = JSON.parse(savedBudget);
        } catch {
            parsedBudget = null;
        }

        if (parsedBudget && typeof parsedBudget === 'object' && !Array.isArray(parsedBudget)) {
            if (parsedBudget.monthlyBudgets && typeof parsedBudget.monthlyBudgets === 'object') {
                this.monthlyBudgets = parsedBudget.monthlyBudgets;
            } else {
                this.monthlyBudgets = parsedBudget;
            }
            return null;
        }

        const numericBudget = Number.parseFloat(savedBudget);
        if (Number.isNaN(numericBudget)) return null;

        return numericBudget;
    }

    /**
     * Save data to localStorage
     */
    saveData() {
        try {
            this.ensureMonthlyBudgets();
            this.syncCurrentBudgetValue();

            localStorage.setItem(CONFIG.STORAGE_KEYS.EXPENSES, JSON.stringify(this.expenses));
            localStorage.setItem(CONFIG.STORAGE_KEYS.BUDGET, JSON.stringify({
                monthlyBudgets: this.monthlyBudgets,
                version: 2
            }));
            localStorage.setItem(CONFIG.STORAGE_KEYS.CUSTOM_DURATION_BUDGETS, JSON.stringify(this.customDurationBudgets));
            return true;
        } catch (error) {
            console.error('Error saving data:', error);
            Utils.showToast('Error saving data', 'error');
            return false;
        }
    }

    /**
     * Setup auto-save
     */
    setupAutoSave() {
        if (CONFIG.AUTO_SAVE_ENABLED) {
            setInterval(() => {
                this.saveData();
            }, CONFIG.AUTO_SAVE_INTERVAL);
        }
    }

    /**
     * Setup auto-backup (timed)
     * Downloads a backup JSON automatically based on CONFIG.BACKUP settings.
     * Checks on init and then every BACKUP_INTERVAL (default 24h).
     * Skips if a backup was already taken within the interval.
     */
    setupAutoBackup() {
        if (!CONFIG.BACKUP?.AUTO_BACKUP_ENABLED) return;

        const interval = CONFIG.BACKUP.AUTO_BACKUP_INTERVAL || 86400000; // 24h default

        const checkAndBackup = () => {
            // Only backup if there are expenses
            if (!this.expenses || this.expenses.length === 0) return;

            const lastBackup = localStorage.getItem(CONFIG.STORAGE_KEYS.LAST_BACKUP);
            const now = Date.now();

            if (lastBackup) {
                const elapsed = now - new Date(lastBackup).getTime();
                if (elapsed < interval) {
                    const remaining = Math.round((interval - elapsed) / 60000);
                    console.log(`[AutoBackup] Next backup in ~${remaining} min`);
                    return; // Too soon since last backup
                }
            }

            // Time for a backup
            console.log('[AutoBackup] Triggering automatic backup...');
            this.exportExpenses();
            localStorage.setItem(CONFIG.STORAGE_KEYS.LAST_BACKUP, new Date().toISOString());

            if (typeof Utils !== 'undefined' && Utils.showToast) {
                Utils.showToast('Auto-backup saved ✓', 'success');
            }
        };

        // Check once shortly after page load (5 sec delay to let UI settle)
        setTimeout(checkAndBackup, 5000);

        // Then check periodically (every 30 min — actual backup only fires if interval elapsed)
        setInterval(checkAndBackup, 1800000); // 30 minutes
    }

    /**
     * Add new expense
     */
    addExpense(expenseData) {
        try {
            // Validate data
            if (!this.validateExpenseData(expenseData)) {
                return false;
            }

            const expense = {
                id: Utils.generateId(),
                name: expenseData.name || '',
                amount: Number.parseFloat(expenseData.amount),
                category: expenseData.category,
                subcategory: expenseData.subcategory || '',
                paymentMethod: expenseData.paymentMethod || 'Cash',
                date: expenseData.date,
                time: expenseData.time || '00:00',
                notes: expenseData.notes || '',
                timestamp: new Date(expenseData.date + 'T' + (expenseData.time || '00:00')).toISOString()
            };

            this.expenses.push(expense);
            this.saveData();
            
            // Track usage for smart ordering
            if (typeof trackUsage === 'function') {
                trackUsage('category', expense.category, expense.subcategory);
                trackUsage('payment', expense.paymentMethod);
            }
            
            Utils.showToast('Expense added successfully', 'success');
            return true;
        } catch (error) {
            console.error('Error adding expense:', error);
            Utils.showToast('Error adding expense', 'error');
            return false;
        }
    }

    /**
     * Update existing expense
     */
    updateExpense(id, expenseData) {
        try {
            const numId = Number(id);
            const index = this.expenses.findIndex(e => e.id === numId);
            if (index === -1) {
                Utils.showToast('Expense not found', 'error');
                return false;
            }

            // Validate data
            if (!this.validateExpenseData(expenseData)) {
                return false;
            }

            this.expenses[index] = {
                ...this.expenses[index],
                name: expenseData.name,
                amount: Number.parseFloat(expenseData.amount),
                date: expenseData.date,
                time: expenseData.time || '00:00',
                category: expenseData.category,
                subcategory: expenseData.subcategory || '',
                paymentMethod: expenseData.paymentMethod,
                notes: expenseData.notes,
                timestamp: new Date(expenseData.date + 'T' + (expenseData.time || '00:00')).toISOString(),
                updatedAt: new Date().toISOString()
            };

            this.saveData();
            Utils.showToast('Expense updated successfully', 'success');
            return true;
        } catch (error) {
            console.error('Error updating expense:', error);
            Utils.showToast('Error updating expense', 'error');
            return false;
        }
    }

    /**
     * Delete expense
     */
    deleteExpense(id) {
        try {
            const numId = Number(id);
            const index = this.expenses.findIndex(e => e.id === numId);
            if (index === -1) {
                Utils.showToast('Expense not found', 'error');
                return false;
            }

            this.expenses.splice(index, 1);
            this.saveData();
            Utils.showToast('Expense deleted successfully', 'success');
            return true;
        } catch (error) {
            console.error('Error deleting expense:', error);
            Utils.showToast('Error deleting expense', 'error');
            return false;
        }
    }

    /**
     * Get expense by ID
     */
    getExpenseById(id) {
        const numId = Number(id);
        return this.expenses.find(e => e.id === numId);
    }

    /**
     * Get all expenses
     */
    getAllExpenses() {
        return [...this.expenses];
    }

    /**
     * Get filtered expenses
     */
    getFilteredExpenses(filter = this.currentFilter) {
        let filtered = [...this.expenses];

        // Filter by time period
        if (filter.period) {
            filtered = this.filterByPeriod(filtered, filter.period);
        }

        // Filter by category
        if (filter.category) {
            filtered = filtered.filter(e => e.category === filter.category);
        }

        // Filter by search term
        if (filter.searchTerm) {
            const term = filter.searchTerm.toLowerCase();
            filtered = filtered.filter(e => 
                e.name.toLowerCase().includes(term) ||
                e.category.toLowerCase().includes(term) ||
                e.notes.toLowerCase().includes(term)
            );
        }

        return Utils.sortExpenses(filtered, 'date-desc');
    }

    /**
     * Filter expenses by time period
     */
    filterByPeriod(expenses, period) {
        switch (period) {
            case 'today':
                return expenses.filter(e => Utils.isToday(e.date));
            
            case 'week':
                return expenses.filter(e => Utils.isThisWeek(e.date));
            
            case 'month':
                return expenses.filter(e => Utils.isThisMonth(e.date));
            
            case 'lastMonth':
                return expenses.filter(e => Utils.isLastMonth(e.date));
            
            case 'all':
            default:
                return expenses;
        }
    }

    getCurrentMonthKey(referenceDate = new Date()) {
        const year = referenceDate.getFullYear();
        const month = String(referenceDate.getMonth() + 1).padStart(2, '0');
        return `${year}-${month}`;
    }

    shiftMonthKey(monthKey, offset) {
        const [year, month] = monthKey.split('-').map(Number);
        const shifted = new Date(year, month - 1 + offset, 1);
        return this.getCurrentMonthKey(shifted);
    }

    getMonthKeyForExpense(expense) {
        if (!expense) {
            return this.getCurrentMonthKey();
        }

        if (expense.date) {
            const dateTime = `${expense.date}T${expense.time || '00:00'}`;
            const parsed = new Date(dateTime);
            if (!Number.isNaN(parsed.getTime())) {
                return this.getCurrentMonthKey(parsed);
            }

            const dateOnly = new Date(expense.date);
            if (!Number.isNaN(dateOnly.getTime())) {
                return this.getCurrentMonthKey(dateOnly);
            }
        }

        if (expense.timestamp) {
            const timestampDate = new Date(expense.timestamp);
            if (!Number.isNaN(timestampDate.getTime())) {
                return this.getCurrentMonthKey(timestampDate);
            }
        }

        return this.getCurrentMonthKey();
    }

    getMonthTotal(monthKey) {
        const monthExpenses = this.expenses.filter(expense => this.getMonthKeyForExpense(expense) === monthKey);
        return Utils.calculateTotal(monthExpenses);
    }

    getDefaultBudgetForOffset(offset) {
        if (offset < 0) return Number(CONFIG.BUDGET_DEFAULTS?.previous ?? CONFIG.DEFAULT_BUDGET);
        if (offset > 0) return Number(CONFIG.BUDGET_DEFAULTS?.next ?? CONFIG.DEFAULT_BUDGET);
        return Number(CONFIG.BUDGET_DEFAULTS?.current ?? CONFIG.DEFAULT_BUDGET);
    }

    ensureMonthlyBudgets(legacyCurrentBudget = null) {
        if (!this.monthlyBudgets || typeof this.monthlyBudgets !== 'object') {
            this.monthlyBudgets = {};
        }

        const currentKey = this.getCurrentMonthKey();
        const previousKey = this.shiftMonthKey(currentKey, -1);
        const nextKey = this.shiftMonthKey(currentKey, 1);

        if (this.monthlyBudgets[previousKey] == null) {
            this.monthlyBudgets[previousKey] = this.getDefaultBudgetForOffset(-1);
        }

        if (this.monthlyBudgets[currentKey] == null) {
            this.monthlyBudgets[currentKey] = legacyCurrentBudget == null
                ? this.getDefaultBudgetForOffset(0)
                : legacyCurrentBudget;
        }

        if (this.monthlyBudgets[nextKey] == null) {
            this.monthlyBudgets[nextKey] = this.getDefaultBudgetForOffset(1);
        }
    }

    getMonthlyBaseBudget(monthKey) {
        const value = Number(this.monthlyBudgets?.[monthKey]);
        if (!Number.isNaN(value) && value >= 0) {
            return value;
        }
        return Number(CONFIG.DEFAULT_BUDGET);
    }

    calculateMonthlyRollup(targetMonthKey) {
        this.ensureMonthlyBudgets();

        const expenseMonthKeys = this.expenses.map(expense => this.getMonthKeyForExpense(expense));
        const configuredMonthKeys = Object.keys(this.monthlyBudgets || {});
        const allKeys = [...expenseMonthKeys, ...configuredMonthKeys, targetMonthKey];

        const earliestKey = allKeys.length > 0
            ? [...allKeys].sort((a, b) => a.localeCompare(b))[0]
            : targetMonthKey;

        let carryForward = 0;
        let currentKey = earliestKey;

        while (currentKey <= targetMonthKey) {
            const baseBudget = this.getMonthlyBaseBudget(currentKey);
            const effectiveBudget = baseBudget + carryForward;
            const spent = this.getMonthTotal(currentKey);
            const remaining = effectiveBudget - spent;
            const nextCarryForward = Math.max(0, remaining);

            if (currentKey === targetMonthKey) {
                return {
                    monthKey: currentKey,
                    baseBudget,
                    carryForward,
                    effectiveBudget,
                    spent,
                    remaining
                };
            }

            carryForward = nextCarryForward;
            currentKey = this.shiftMonthKey(currentKey, 1);
        }

        return {
            monthKey: targetMonthKey,
            baseBudget: this.getMonthlyBaseBudget(targetMonthKey),
            carryForward: 0,
            effectiveBudget: this.getMonthlyBaseBudget(targetMonthKey),
            spent: this.getMonthTotal(targetMonthKey),
            remaining: this.getMonthlyBaseBudget(targetMonthKey) - this.getMonthTotal(targetMonthKey)
        };
    }

    getEditableThreeMonthBudgets() {
        this.ensureMonthlyBudgets();

        const currentKey = this.getCurrentMonthKey();
        const previousKey = this.shiftMonthKey(currentKey, -1);
        const nextKey = this.shiftMonthKey(currentKey, 1);

        return {
            previous: { monthKey: previousKey, budget: this.getMonthlyBaseBudget(previousKey) },
            current: { monthKey: currentKey, budget: this.getMonthlyBaseBudget(currentKey) },
            next: { monthKey: nextKey, budget: this.getMonthlyBaseBudget(nextKey) }
        };
    }

    updateThreeMonthBudgets(budgets) {
        try {
            this.ensureMonthlyBudgets();

            const previousBudget = Number(budgets?.previous);
            const currentBudget = Number(budgets?.current);
            const nextBudget = Number(budgets?.next);

            const isInvalid = [previousBudget, currentBudget, nextBudget].some(value => Number.isNaN(value) || value < 0);
            if (isInvalid) {
                Utils.showToast('Invalid budget amount', 'error');
                return false;
            }

            const currentKey = this.getCurrentMonthKey();
            const previousKey = this.shiftMonthKey(currentKey, -1);
            const nextKey = this.shiftMonthKey(currentKey, 1);

            this.monthlyBudgets[previousKey] = previousBudget;
            this.monthlyBudgets[currentKey] = currentBudget;
            this.monthlyBudgets[nextKey] = nextBudget;

            this.saveData();
            Utils.showToast('Monthly budgets updated successfully', 'success');
            return true;
        } catch (error) {
            console.error('Error updating three-month budget:', error);
            Utils.showToast('Error updating budget', 'error');
            return false;
        }
    }

    toDateKey(input) {
        if (!input) return null;

        if (typeof input === 'string') {
            if (/^\d{4}-\d{2}-\d{2}$/.test(input)) {
                return input;
            }

            const parsedStringDate = new Date(input);
            if (!Number.isNaN(parsedStringDate.getTime())) {
                return parsedStringDate.toISOString().split('T')[0];
            }
            return null;
        }

        const parsedDate = new Date(input);
        if (Number.isNaN(parsedDate.getTime())) return null;
        return parsedDate.toISOString().split('T')[0];
    }

    getDefaultCustomBudgetName(startDateKey) {
        const parsed = new Date(`${startDateKey}T00:00:00`);
        if (Number.isNaN(parsed.getTime())) {
            return 'Custom Budget';
        }

        const monthLabel = parsed.toLocaleDateString('en-IN', {
            month: 'long',
            year: 'numeric'
        });
        return `${monthLabel} Budget`;
    }

    findOverlappingCustomBudget(startDate, endDate, excludeId = null) {
        const startKey = this.toDateKey(startDate);
        const endKey = this.toDateKey(endDate);
        if (!startKey || !endKey) return null;

        return this.customDurationBudgets.find(budget => {
            if (excludeId != null && Number(budget.id) === Number(excludeId)) {
                return false;
            }
            const budgetStart = this.toDateKey(budget.startDate);
            const budgetEnd = this.toDateKey(budget.endDate);
            if (!budgetStart || !budgetEnd) return false;

            return startKey <= budgetEnd && endKey >= budgetStart;
        }) || null;
    }

    resolveCustomBudgetDates(input) {
        const mode = input?.mode === 'fixed-days' ? 'fixed-days' : 'date-range';
        const startDate = this.toDateKey(input?.startDate);

        if (!startDate) {
            return { error: 'Start date is required' };
        }

        if (mode === 'fixed-days') {
            const days = Number(input?.days);
            if (Number.isNaN(days) || days <= 0) {
                return { error: 'Days must be greater than 0 for fixed duration' };
            }

            const start = new Date(`${startDate}T00:00:00`);
            const end = new Date(start);
            end.setDate(end.getDate() + Math.floor(days) - 1);
            const endDate = end.toISOString().split('T')[0];

            return {
                mode,
                startDate,
                endDate,
                days: Math.floor(days)
            };
        }

        const endDate = this.toDateKey(input?.endDate);
        if (!endDate) {
            return { error: 'End date is required' };
        }
        if (startDate > endDate) {
            return { error: 'End date must be on or after start date' };
        }

        const start = new Date(`${startDate}T00:00:00`);
        const end = new Date(`${endDate}T00:00:00`);
        const days = Math.floor((end - start) / 86400000) + 1;

        return {
            mode,
            startDate,
            endDate,
            days
        };
    }

    addCustomDurationBudget(payload) {
        const amount = Number(payload?.amount);
        if (Number.isNaN(amount) || amount <= 0) {
            Utils.showToast('Budget amount must be greater than 0', 'error');
            return false;
        }

        const resolved = this.resolveCustomBudgetDates(payload || {});
        if (resolved.error) {
            Utils.showToast(resolved.error, 'error');
            return false;
        }

        const overlap = this.findOverlappingCustomBudget(resolved.startDate, resolved.endDate);
        if (overlap) {
            Utils.showToast(`Overlaps with existing custom budget: ${overlap.name || 'Unnamed'}`, 'error');
            return false;
        }

        const now = new Date().toISOString();
        const name = (payload?.name || '').trim() || this.getDefaultCustomBudgetName(resolved.startDate);
        const budget = {
            id: Date.now(),
            name,
            mode: resolved.mode,
            startDate: resolved.startDate,
            endDate: resolved.endDate,
            days: resolved.days,
            amount,
            createdAt: now,
            updatedAt: now
        };

        this.customDurationBudgets.push(budget);
        this.customDurationBudgets.sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)));
        this.saveData();
        return true;
    }

    updateCustomDurationBudget(id, payload) {
        const targetId = Number(id);
        const index = this.customDurationBudgets.findIndex(item => Number(item.id) === targetId);
        if (index === -1) {
            Utils.showToast('Custom budget not found', 'error');
            return false;
        }

        const amount = Number(payload?.amount);
        if (Number.isNaN(amount) || amount <= 0) {
            Utils.showToast('Budget amount must be greater than 0', 'error');
            return false;
        }

        const resolved = this.resolveCustomBudgetDates(payload || {});
        if (resolved.error) {
            Utils.showToast(resolved.error, 'error');
            return false;
        }

        const overlap = this.findOverlappingCustomBudget(resolved.startDate, resolved.endDate, targetId);
        if (overlap) {
            Utils.showToast(`Overlaps with existing custom budget: ${overlap.name || 'Unnamed'}`, 'error');
            return false;
        }

        const existing = this.customDurationBudgets[index];
        this.customDurationBudgets[index] = {
            ...existing,
            name: (payload?.name || '').trim() || this.getDefaultCustomBudgetName(resolved.startDate),
            mode: resolved.mode,
            startDate: resolved.startDate,
            endDate: resolved.endDate,
            days: resolved.days,
            amount,
            updatedAt: new Date().toISOString()
        };

        this.customDurationBudgets.sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)));
        this.saveData();
        return true;
    }

    deleteCustomDurationBudget(id) {
        const targetId = Number(id);
        const before = this.customDurationBudgets.length;
        this.customDurationBudgets = this.customDurationBudgets.filter(item => Number(item.id) !== targetId);

        if (this.customDurationBudgets.length === before) {
            Utils.showToast('Custom budget not found', 'error');
            return false;
        }

        this.saveData();
        return true;
    }

    getCustomDurationBudgets() {
        return [...this.customDurationBudgets].sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)));
    }

    getCustomBudgetForDate(dateInput = new Date()) {
        const dateKey = this.toDateKey(dateInput);
        if (!dateKey) return null;

        const budget = this.customDurationBudgets.find(item => {
            const start = this.toDateKey(item.startDate);
            const end = this.toDateKey(item.endDate);
            if (!start || !end) return false;
            return dateKey >= start && dateKey <= end;
        });

        return budget || null;
    }

    getCustomBudgetSpent(budget) {
        if (!budget) return 0;

        const start = this.toDateKey(budget.startDate);
        const end = this.toDateKey(budget.endDate);
        if (!start || !end) return 0;

        const inRange = this.expenses.filter(expense => {
            const expenseDate = this.toDateKey(expense.date);
            if (!expenseDate) return false;
            return expenseDate >= start && expenseDate <= end;
        });

        return Utils.calculateTotal(inRange);
    }

    getCustomBudgetStatusForBudget(budget, referenceDate = new Date()) {
        if (!budget) return null;

        const referenceDateKey = this.toDateKey(referenceDate);
        const start = this.toDateKey(budget.startDate);
        const end = this.toDateKey(budget.endDate);
        const isActive = !!referenceDateKey && !!start && !!end && referenceDateKey >= start && referenceDateKey <= end;

        const spent = this.getCustomBudgetSpent(budget);
        const amount = Number(budget.amount) || 0;
        const rawRemaining = amount - spent;
        const remaining = Math.abs(rawRemaining) < 0.005 ? 0 : rawRemaining;
        const percentage = amount > 0 ? Utils.calculatePercentage(spent, amount) : 0;

        return {
            id: budget.id,
            name: budget.name,
            mode: budget.mode,
            startDate: budget.startDate,
            endDate: budget.endDate,
            days: budget.days,
            amount,
            spent,
            remaining,
            percentage: Number.parseFloat(percentage),
            isOverBudget: remaining < 0,
            isActive
        };
    }

    getLatestCustomBudget() {
        const budgets = this.getCustomDurationBudgets();
        if (budgets.length === 0) return null;

        return [...budgets].sort((a, b) => {
            const endDiff = String(b.endDate || '').localeCompare(String(a.endDate || ''));
            if (endDiff !== 0) return endDiff;
            const startDiff = String(b.startDate || '').localeCompare(String(a.startDate || ''));
            if (startDiff !== 0) return startDiff;
            return Number(b.id || 0) - Number(a.id || 0);
        })[0];
    }

    getCustomBudgetStatus(dateInput = new Date()) {
        const budget = this.getCustomBudgetForDate(dateInput);
        return this.getCustomBudgetStatusForBudget(budget, dateInput);
    }

    getActiveCustomBudgetStatus(referenceDate = new Date()) {
        return this.getCustomBudgetStatus(referenceDate);
    }

    getPreferredCustomBudgetStatus(referenceDate = new Date()) {
        const active = this.getActiveCustomBudgetStatus(referenceDate);
        if (active) return active;

        const latest = this.getLatestCustomBudget();
        return this.getCustomBudgetStatusForBudget(latest, referenceDate);
    }

    syncCurrentBudgetValue() {
        const status = this.getBudgetStatus();
        this.budget = status.budget;
    }

    /**
     * Get expenses for current month
     */
    getCurrentMonthExpenses() {
        const currentMonthKey = this.getCurrentMonthKey();
        return this.expenses.filter(expense => this.getMonthKeyForExpense(expense) === currentMonthKey);
    }

    /**
     * Calculate total for filtered expenses
     */
    calculateTotal(expenses = null) {
        const expensesToCalculate = expenses || this.getCurrentMonthExpenses();
        return Utils.calculateTotal(expensesToCalculate);
    }

    /**
     * Calculate average daily spending
     */
    calculateAverageDailySpending() {
        const monthExpenses = this.getCurrentMonthExpenses();
        if (monthExpenses.length === 0) return 0;

        const total = this.calculateTotal(monthExpenses);

        // Count unique days that actually have spending
        const uniqueDays = new Set(
            monthExpenses
                .map(e => new Date(e.date))
                .filter(d => !Number.isNaN(d.getTime()))
                .map(d => d.toISOString().split('T')[0])
        );
        const numDays = Math.max(1, uniqueDays.size);

        return total / numDays;
    }

    /**
     * Get category breakdown
     */
    getCategoryBreakdown(expenses = null) {
        const expensesToAnalyze = expenses || this.getCurrentMonthExpenses();
        const grouped = Utils.groupByCategory(expensesToAnalyze);
        const total = this.calculateTotal(expensesToAnalyze);

        const breakdown = [];
        for (const [category, categoryExpenses] of Object.entries(grouped)) {
            const categoryTotal = Utils.calculateTotal(categoryExpenses);
            const percentage = Utils.calculatePercentage(categoryTotal, total);
            const config = Utils.getCategoryConfig(category);

            breakdown.push({
                category,
                total: categoryTotal,
                count: categoryExpenses.length,
                percentage: Number.parseFloat(percentage),
                color: config.color,
                icon: config.icon
            });
        }

        return breakdown.sort((a, b) => b.total - a.total);
    }

    /**
     * Get spending by date
     */
    getSpendingByDate(expenses = null) {
        const expensesToAnalyze = expenses || this.getCurrentMonthExpenses();
        const grouped = Utils.groupByDate(expensesToAnalyze);
        
        const result = [];
        for (const [date, dateExpenses] of Object.entries(grouped)) {
            result.push({
                date,
                total: Utils.calculateTotal(dateExpenses),
                count: dateExpenses.length
            });
        }

        return result.sort((a, b) => new Date(a.date) - new Date(b.date));
    }

    /**
     * Get budget status
     */
    getBudgetStatus() {
        const currentMonthKey = this.getCurrentMonthKey();
        const previousMonthKey = this.shiftMonthKey(currentMonthKey, -1);
        const nextMonthKey = this.shiftMonthKey(currentMonthKey, 1);
        const rollup = this.calculateMonthlyRollup(currentMonthKey);
        const effectiveBudget = rollup.effectiveBudget;
        const rawRemaining = rollup.remaining;
        const remaining = Math.abs(rawRemaining) < 0.005 ? 0 : rawRemaining;
        const percentage = Utils.calculatePercentage(rollup.spent, effectiveBudget);

        return {
            monthKey: currentMonthKey,
            budget: effectiveBudget,
            baseBudget: rollup.baseBudget,
            carryForward: rollup.carryForward,
            spent: rollup.spent,
            remaining,
            percentage: Number.parseFloat(percentage),
            isOverBudget: remaining < 0,
            monthlyBudgets: {
                previous: {
                    monthKey: previousMonthKey,
                    budget: this.getMonthlyBaseBudget(previousMonthKey)
                },
                current: {
                    monthKey: currentMonthKey,
                    budget: this.getMonthlyBaseBudget(currentMonthKey)
                },
                next: {
                    monthKey: nextMonthKey,
                    budget: this.getMonthlyBaseBudget(nextMonthKey)
                }
            }
        };
    }

    /**
     * Update budget
     */
    updateBudget(newBudget) {
        const editableBudgets = this.getEditableThreeMonthBudgets();
        return this.updateThreeMonthBudgets({
            previous: editableBudgets.previous.budget,
            current: newBudget,
            next: editableBudgets.next.budget
        });
    }

    /**
     * Validate expense data
     */
    validateExpenseData(data) {
        // Validate amount
        if (!Utils.validateAmount(data.amount)) {
            Utils.showToast('Invalid amount', 'error');
            return false;
        }

        // Validate date
        if (!Utils.validateDate(data.date)) {
            Utils.showToast('Invalid date', 'error');
            return false;
        }

        // Validate category
        if (!data.category) {
            Utils.showToast('Please select a category', 'error');
            return false;
        }

        // Validate name length
        if (data.name && data.name.length > CONFIG.VALIDATION.MAX_NAME_LENGTH) {
            Utils.showToast('Name is too long', 'error');
            return false;
        }

        // Validate notes length
        if (data.notes && data.notes.length > CONFIG.VALIDATION.MAX_NOTES_LENGTH) {
            Utils.showToast('Notes are too long', 'error');
            return false;
        }

        return true;
    }

    /**
     * Clear all expenses
     */
    clearAllExpenses() {
        if (confirm('Are you sure you want to delete all expenses? This action cannot be undone.')) {
            this.expenses = [];
            this.saveData();
            Utils.showToast('All expenses cleared', 'success');
            return true;
        }
        return false;
    }

    /**
     * Export expenses to JSON
     */
    exportExpenses() {
        this.syncCurrentBudgetValue();

        const data = {
            expenses: this.expenses,
            budget: this.budget,
            monthlyBudgets: this.monthlyBudgets,
            customDurationBudgets: this.customDurationBudgets,
            exportedAt: new Date().toISOString(),
            version: CONFIG.VERSION
        };

        const filename = `${CONFIG.BACKUP.FILENAME_PREFIX}${new Date().toISOString().split('T')[0]}.json`;
        Utils.exportToJSON(data, filename);
        Utils.showToast('Expenses exported successfully', 'success');
    }

    /**
     * Resolve canonical timestamp used for merge deduplication
     */
    resolveExpenseTimestamp(expense) {
        if (!expense || typeof expense !== 'object') return null;

        if (expense.timestamp) {
            const parsedTimestamp = new Date(expense.timestamp);
            if (!Number.isNaN(parsedTimestamp.getTime())) {
                return parsedTimestamp.toISOString();
            }
        }

        if (expense.date) {
            const withTime = new Date(`${expense.date}T${expense.time || '00:00'}`);
            if (!Number.isNaN(withTime.getTime())) {
                return withTime.toISOString();
            }

            const dateOnly = new Date(expense.date);
            if (!Number.isNaN(dateOnly.getTime())) {
                return dateOnly.toISOString();
            }
        }

        return null;
    }

    /**
     * Normalize expense shape before merge/replace import
     */
    normalizeImportedExpense(expense) {
        const normalized = { ...expense };
        const normalizedTimestamp = this.resolveExpenseTimestamp(normalized);
        if (normalizedTimestamp) {
            normalized.timestamp = normalizedTimestamp;
        }
        return normalized;
    }

    buildMergeIndexes(expenses) {
        const idIndex = new Map();
        const timestampIndex = new Map();

        expenses.forEach((expense, index) => {
            if (expense.id !== undefined && expense.id !== null && expense.id !== '') {
                const idKey = `id:${expense.id}`;
                if (!idIndex.has(idKey)) {
                    idIndex.set(idKey, index);
                }
            }

            const timestamp = this.resolveExpenseTimestamp(expense);
            if (timestamp) {
                const tsKey = `ts:${timestamp}`;
                if (!timestampIndex.has(tsKey)) {
                    timestampIndex.set(tsKey, index);
                }
            }
        });

        return { idIndex, timestampIndex };
    }

    findDuplicateIndex(expense, indexes) {
        if (expense.id !== undefined && expense.id !== null && expense.id !== '') {
            const idKey = `id:${expense.id}`;
            if (indexes.idIndex.has(idKey)) {
                return { index: indexes.idIndex.get(idKey), matchType: 'id' };
            }
        }

        const timestamp = this.resolveExpenseTimestamp(expense);
        if (timestamp) {
            const tsKey = `ts:${timestamp}`;
            if (indexes.timestampIndex.has(tsKey)) {
                return { index: indexes.timestampIndex.get(tsKey), matchType: 'timestamp' };
            }
        }

        return { index: -1, matchType: null };
    }

    addExpenseToIndexes(expense, index, indexes) {
        if (expense.id !== undefined && expense.id !== null && expense.id !== '') {
            indexes.idIndex.set(`id:${expense.id}`, index);
        }

        const timestamp = this.resolveExpenseTimestamp(expense);
        if (timestamp) {
            indexes.timestampIndex.set(`ts:${timestamp}`, index);
        }
    }

    /**
     * Preview merge to count duplicates before user chooses resolution strategy
     */
    previewMerge(importedExpenses) {
        const normalizedImportedExpenses = (importedExpenses || []).map(expense => this.normalizeImportedExpense(expense));
        const working = [...this.expenses];
        const indexes = this.buildMergeIndexes(working);

        const stats = {
            importedCount: normalizedImportedExpenses.length,
            duplicatesTotal: 0,
            duplicatesById: 0,
            duplicatesByTimestamp: 0,
            uniqueToAdd: 0
        };

        for (const expense of normalizedImportedExpenses) {
            const duplicate = this.findDuplicateIndex(expense, indexes);
            if (duplicate.index !== -1) {
                stats.duplicatesTotal += 1;
                if (duplicate.matchType === 'id') {
                    stats.duplicatesById += 1;
                } else if (duplicate.matchType === 'timestamp') {
                    stats.duplicatesByTimestamp += 1;
                }
                continue;
            }

            working.push(expense);
            this.addExpenseToIndexes(expense, working.length - 1, indexes);
            stats.uniqueToAdd += 1;
        }

        return stats;
    }

    /**
     * Merge imported expenses into existing data with duplicate strategy
     */
    mergeImportedExpenses(importedExpenses, options = {}) {
        const duplicateStrategy = options.duplicateStrategy === 'keepImported' ? 'keepImported' : 'keepExisting';
        const normalizedImportedExpenses = (importedExpenses || []).map(expense => this.normalizeImportedExpense(expense));

        const mergedExpenses = [...this.expenses];
        let indexes = this.buildMergeIndexes(mergedExpenses);

        const stats = {
            importedCount: normalizedImportedExpenses.length,
            addedCount: 0,
            duplicatesTotal: 0,
            duplicatesById: 0,
            duplicatesByTimestamp: 0,
            strategy: duplicateStrategy
        };

        for (const expense of normalizedImportedExpenses) {
            const duplicate = this.findDuplicateIndex(expense, indexes);
            if (duplicate.index !== -1) {
                stats.duplicatesTotal += 1;
                if (duplicate.matchType === 'id') {
                    stats.duplicatesById += 1;
                } else if (duplicate.matchType === 'timestamp') {
                    stats.duplicatesByTimestamp += 1;
                }

                if (duplicateStrategy === 'keepImported') {
                    mergedExpenses[duplicate.index] = expense;
                    indexes = this.buildMergeIndexes(mergedExpenses);
                }
                continue;
            }

            mergedExpenses.push(expense);
            this.addExpenseToIndexes(expense, mergedExpenses.length - 1, indexes);
            stats.addedCount += 1;
        }

        this.expenses = mergedExpenses;

        if (options.monthlyBudgets && typeof options.monthlyBudgets === 'object') {
            this.monthlyBudgets = options.monthlyBudgets;
        }

        if (Array.isArray(options.customDurationBudgets)) {
            this.customDurationBudgets = options.customDurationBudgets;
        }

        this.saveData();
        return stats;
    }

    /**
     * Replace current expenses from parsed import data
     */
    importExpensesFromData(data, options = {}) {
        if (!data.expenses || !Array.isArray(data.expenses)) {
            throw new Error('Invalid data format');
        }

        const shouldConfirm = options.confirmReplace !== false;
        if (shouldConfirm && !confirm(`Import ${data.expenses.length} expense(s)? This will replace your current data.`)) {
            return false;
        }

        this.expenses = data.expenses.map(expense => this.normalizeImportedExpense(expense));

        if (data.monthlyBudgets && typeof data.monthlyBudgets === 'object') {
            this.monthlyBudgets = data.monthlyBudgets;
        } else if (data.budget != null) {
            this.ensureMonthlyBudgets(Number(data.budget));
        }

        if (Array.isArray(data.customDurationBudgets)) {
            this.customDurationBudgets = data.customDurationBudgets;
        }

        this.saveData();
        Utils.showToast('Expenses imported successfully', 'success');
        return true;
    }

    /**
     * Import expenses from JSON
     */
    async importExpenses(file) {
        try {
            const data = await Utils.importFromJSON(file);
            return this.importExpensesFromData(data, { confirmReplace: true });
        } catch (error) {
            console.error('Error importing expenses:', error);
            Utils.showToast('Error importing expenses: ' + error.message, 'error');
            return false;
        }
    }

    /**
     * Get statistics
     */
    getStatistics() {
        const allExpenses = this.getAllExpenses();
        const monthExpenses = this.getCurrentMonthExpenses();

        return {
            totalExpenses: allExpenses.length,
            monthExpenses: monthExpenses.length,
            totalAmount: this.calculateTotal(allExpenses),
            monthAmount: this.calculateTotal(monthExpenses),
            averageExpense: Utils.calculateAverage(allExpenses),
            averageMonthExpense: Utils.calculateAverage(monthExpenses),
            averageDailySpending: this.calculateAverageDailySpending(),
            budgetStatus: this.getBudgetStatus(),
            customBudgetStatus: this.getPreferredCustomBudgetStatus(),
            categoryBreakdown: this.getCategoryBreakdown()
        };
    }
}

// Initialize expense tracker globally
let expenseTracker;

document.addEventListener('DOMContentLoaded', () => {
    expenseTracker = new ExpenseTracker();
});
