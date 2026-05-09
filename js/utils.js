/**
 * Utility Functions - ExpenseApp
 * Helper functions for common operations
 */

const Utils = {
    /**
     * Format currency in Indian Rupee format
     */
    formatCurrency(amount) {
        const numericAmount = Number.parseFloat(amount);
        const safeAmount = Number.isNaN(numericAmount) ? 0 : numericAmount;
        return `${CONFIG.DEFAULT_CURRENCY}${safeAmount.toLocaleString('en-IN', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })}`;
    },

    /**
     * Format date to readable string
     */
    formatDate(date, format = 'short') {
        const d = new Date(date);
        
        if (format === 'short') {
            return d.toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric'
            });
        } else if (format === 'long') {
            return d.toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'long',
                year: 'numeric'
            });
        } else if (format === 'full') {
            return d.toLocaleString('en-IN', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        }
        
        return d.toLocaleDateString('en-IN');
    },

    /**
     * Format time to readable string
     */
    formatTime(date) {
        const d = new Date(date);
        return d.toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: true
        });
    },

    /**
     * Get today's date in YYYY-MM-DD format
     */
    getTodayDate() {
        const today = new Date();
        return today.toISOString().split('T')[0];
    },

    /**
     * Get start of week date
     */
    getStartOfWeek() {
        const today = new Date();
        const day = today.getDay();
        const diff = today.getDate() - day + (day === 0 ? -6 : 1);
        return new Date(today.setDate(diff));
    },

    /**
     * Get start of month date
     */
    getStartOfMonth() {
        const today = new Date();
        return new Date(today.getFullYear(), today.getMonth(), 1);
    },

    /**
     * Get start of last month date
     */
    getStartOfLastMonth() {
        const today = new Date();
        return new Date(today.getFullYear(), today.getMonth() - 1, 1);
    },

    /**
     * Get end of last month date
     */
    getEndOfLastMonth() {
        const today = new Date();
        return new Date(today.getFullYear(), today.getMonth(), 0);
    },

    /**
     * Check if date is in range
     */
    isDateInRange(date, start, end) {
        const d = new Date(date);
        const s = new Date(start);
        const e = new Date(end);
        return d >= s && d <= e;
    },

    /**
     * Check if date is today
     */
    isToday(date) {
        const d = new Date(date);
        const today = new Date();
        return d.toDateString() === today.toDateString();
    },

    /**
     * Check if date is this week
     */
    isThisWeek(date) {
        const d = new Date(date);
        const startOfWeek = this.getStartOfWeek();
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(endOfWeek.getDate() + 6);
        return d >= startOfWeek && d <= endOfWeek;
    },

    /**
     * Check if date is this month
     */
    isThisMonth(date) {
        const d = new Date(date);
        const today = new Date();
        return d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear();
    },

    /**
     * Check if date is last month
     */
    isLastMonth(date) {
        const d = new Date(date);
        const lastMonth = new Date();
        lastMonth.setMonth(lastMonth.getMonth() - 1);
        return d.getMonth() === lastMonth.getMonth() && d.getFullYear() === lastMonth.getFullYear();
    },

    /**
     * Generate unique ID (numeric like dashboardH)
     */
    generateId() {
        return Date.now();
    },

    /**
     * Debounce function
     */
    debounce(func, wait = 300) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },

    /**
     * Validate amount
     */
    validateAmount(amount) {
        const num = Number.parseFloat(amount);
        return !Number.isNaN(num) && num !== 0 && Math.abs(num) >= CONFIG.VALIDATION.MIN_AMOUNT && Math.abs(num) <= CONFIG.VALIDATION.MAX_AMOUNT;
    },

    /**
     * Validate date
     */
    validateDate(date) {
        const d = new Date(date);
        return d instanceof Date && !Number.isNaN(d.getTime());
    },

    /**
     * Get category config
     */
    getCategoryConfig(categoryValue) {
        return CONFIG.CATEGORIES.find(cat => cat.value === categoryValue) || CONFIG.CATEGORIES[CONFIG.CATEGORIES.length - 1];
    },

    /**
     * Get payment method config
     */
    getPaymentMethodConfig(paymentValue) {
        return CONFIG.PAYMENT_METHODS.find(pm => pm.value === paymentValue) || CONFIG.PAYMENT_METHODS[0];
    },

    /**
     * Calculate percentage
     */
    calculatePercentage(value, total) {
        if (total === 0) return 0;
        return Number(((value / total) * 100).toFixed(1));
    },

    /**
     * Group expenses by category
     */
    groupByCategory(expenses) {
        const grouped = {};
        expenses.forEach(expense => {
            if (!grouped[expense.category]) {
                grouped[expense.category] = [];
            }
            grouped[expense.category].push(expense);
        });
        return grouped;
    },

    /**
     * Group expenses by date
     */
    groupByDate(expenses) {
        const grouped = {};
        expenses.forEach(expense => {
            const date = expense.date.split('T')[0];
            if (!grouped[date]) {
                grouped[date] = [];
            }
            grouped[date].push(expense);
        });
        return grouped;
    },

    /**
     * Sort expenses
     * Uses the actual expense date & time (when it occurred), not the system timestamp (when it was created)
     */
    sortExpenses(expenses, sortBy = 'date-desc') {
        const sorted = [...expenses];
        
        switch (sortBy) {
            case 'date-asc':
                return sorted.sort((a, b) => {
                    // Construct datetime from date + time (e.g., "2025-12-05" + "03:26")
                    const dateA = new Date(a.date + 'T' + (a.time || '00:00'));
                    const dateB = new Date(b.date + 'T' + (b.time || '00:00'));
                    return dateA - dateB;
                });
            case 'date-desc':
                return sorted.sort((a, b) => {
                    // Construct datetime from date + time (e.g., "2025-12-05" + "03:26")
                    const dateA = new Date(a.date + 'T' + (a.time || '00:00'));
                    const dateB = new Date(b.date + 'T' + (b.time || '00:00'));
                    return dateB - dateA;
                });
            case 'amount-asc':
                return sorted.sort((a, b) => a.amount - b.amount);
            case 'amount-desc':
                return sorted.sort((a, b) => b.amount - a.amount);
            case 'category':
                return sorted.sort((a, b) => a.category.localeCompare(b.category));
            case 'name-asc':
                return sorted.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
            case 'name-desc':
                return sorted.sort((a, b) => (b.name || '').localeCompare(a.name || ''));
            default:
                return sorted;
        }
    },

    /**
     * Setup sidebar open/close handlers and expose them globally
     */
    setupSidebarHandlers(options = {}) {
        const sidebarId = options.sidebarId || 'sidebar';
        const overlaySelector = options.overlaySelector || '.sidebar-overlay';
        const activeClass = options.activeClass || 'active';

        const sidebar = document.getElementById(sidebarId);
        if (!sidebar) return;

        globalThis.toggleSidebar = function() {
            const overlay = document.querySelector(overlaySelector);
            sidebar.classList.toggle(activeClass);
            if (overlay) {
                overlay.classList.toggle(activeClass);
            }
        };

        globalThis.closeSidebar = function() {
            const overlay = document.querySelector(overlaySelector);
            sidebar.classList.remove(activeClass);
            if (overlay) {
                overlay.classList.remove(activeClass);
            }
        };
    },

    /**
     * Update header clock widgets if present
     */
    updateClock(timeElementId = 'clockTime', dateElementId = 'clockDate') {
        const now = new Date();

        const clockTime = document.getElementById(timeElementId);
        if (clockTime) {
            clockTime.textContent = this.formatTime(now);
        }

        const clockDate = document.getElementById(dateElementId);
        if (clockDate) {
            clockDate.textContent = this.formatDate(now, 'long');
        }
    },

    /**
     * Apply saved theme from localStorage
     */
    applySavedTheme() {
        const savedTheme = localStorage.getItem(CONFIG.STORAGE_KEYS.THEME) || CONFIG.DEFAULT_THEME;
        document.documentElement.dataset.theme = savedTheme;
        if (typeof applyThemeMode === 'function') {
            applyThemeMode(savedTheme);
        }
        return savedTheme;
    },

    /**
     * Toggle theme and optionally run callbacks
     */
    toggleTheme(options = {}) {
        const showToast = options.showToast !== false;
        const onThemeChanged = typeof options.onThemeChanged === 'function'
            ? options.onThemeChanged
            : null;

        const html = document.documentElement;
        const currentTheme = html.dataset.theme || 'light';
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';

        html.dataset.theme = newTheme;
        if (typeof applyThemeMode === 'function') {
            applyThemeMode(newTheme);
        }
        localStorage.setItem(CONFIG.STORAGE_KEYS.THEME, newTheme);

        if (showToast) {
            this.showToast(`Switched to ${newTheme} theme`, 'success');
        }

        if (onThemeChanged) {
            onThemeChanged(newTheme);
        }

        return newTheme;
    },

    /**
     * Calculate total amount
     */
    calculateTotal(expenses) {
        return expenses.reduce((total, expense) => total + Number.parseFloat(expense.amount), 0);
    },

    /**
     * Calculate average
     */
    calculateAverage(expenses) {
        if (expenses.length === 0) return 0;
        return this.calculateTotal(expenses) / expenses.length;
    },

    /**
     * Export to JSON
     */
    exportToJSON(data, filename) {
        const json = JSON.stringify(data, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
        URL.revokeObjectURL(url);
    },

    /**
     * Import from JSON
     */
    async importFromJSON(file) {
        const parseLenientJSON = (rawText) => {
            const normalizedText = String(rawText || '').replace(/^\uFEFF/, '').trim();
            if (!normalizedText) {
                throw new Error('Empty JSON file');
            }

            const parseAttempts = [
                normalizedText,
                // Legacy/manual files may include trailing commas
                normalizedText.replaceAll(/,\s*([}\]])/g, '$1')
            ];

            let lastError = null;
            for (const candidate of parseAttempts) {
                try {
                    let parsed = JSON.parse(candidate);

                    // Some old exports are JSON-stringified twice
                    if (typeof parsed === 'string') {
                        parsed = JSON.parse(parsed);
                    }

                    return parsed;
                } catch (error) {
                    lastError = error;
                }
            }

            throw lastError || new Error('Invalid JSON format');
        };

        try {
            const text = await file.text();
            return parseLenientJSON(text);
        } catch (error) {
            if (error?.message?.startsWith('Invalid JSON file')) {
                throw error;
            }
            throw new Error(`Invalid JSON file (${error.message})`);
        }
    },

    /**
     * Show toast notification
     */
    showToast(message, type = 'info', duration = CONFIG.UI.TOAST_DURATION) {
        const toast = document.getElementById('toast');
        if (!toast) return;
        
        toast.textContent = message;
        toast.className = `toast ${type} show`;
        
        setTimeout(() => {
            toast.classList.remove('show');
        }, duration);
    },

    /**
     * Format file size
     */
    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
    },

    /**
     * Calculate storage size
     */
    calculateStorageSize() {
        let total = 0;
        for (let key in localStorage) {
            if (localStorage.hasOwnProperty(key)) {
                total += localStorage[key].length + key.length;
            }
        }
        return total;
    },

    /**
     * Deep clone object
     */
    deepClone(obj) {
        return globalThis.structuredClone(obj);
    },

    /**
     * Check if object is empty
     */
    isEmpty(obj) {
        return Object.keys(obj).length === 0;
    },

    /**
     * Truncate text
     */
    truncate(text, length = 50) {
        if (text.length <= length) return text;
        return text.substring(0, length) + '...';
    },

    /**
     * Get relative time (e.g., "2 days ago")
     */
    getRelativeTime(date) {
        const now = new Date();
        const then = new Date(date);
        const diff = now - then;
        
        const seconds = Math.floor(diff / 1000);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);
        
        if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`;
        if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
        if (minutes > 0) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
        return 'Just now';
    }
};

// Register Service Worker once per page load (if supported and in secure context).
(function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;

    const isLocalhost = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    const isSecure = location.protocol === 'https:' || isLocalhost;
    if (!isSecure) return;

    globalThis.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js')
            .catch(error => {
                console.error('[SW] Registration failed:', error);
            });
    });
})();

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Utils;
}
