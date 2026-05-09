/**
 * Auto-Restore Module - ExpenseApp
 * ─────────────────────────────────────────────────────────────────
 * On first load (empty localStorage), tries to find the latest
 * backup JSON from the json/ folder and loads it into localStorage.
 *
 * Auto-detects backup files by trying date-based filenames going
 * back 30 days — no hardcoded list needed.
 *
 * Works with any static server (python -m http.server, etc.)
 * Runs BEFORE the main app scripts so data is ready when
 * ExpenseTracker initializes.
 */

(function () {
    'use strict';

    const STORAGE_KEY_EXPENSES = 'expenseapp_expenses';
    const STORAGE_KEY_BUDGET   = 'expenseapp_budget';
    const STORAGE_KEY_CUSTOM_BUDGETS = 'expenseapp_custom_duration_budgets';
    const STORAGE_KEY_RESTORED = 'expenseapp_auto_restored';
    const BACKUP_PREFIX = 'json/Expense_App_backup_';
    const DAYS_TO_SEARCH = 30;

    // Skip if data already exists in localStorage
    var existingExpenses = localStorage.getItem(STORAGE_KEY_EXPENSES);
    if (existingExpenses) {
        try {
            var parsed = JSON.parse(existingExpenses);
            if (Array.isArray(parsed) && parsed.length > 0) {
                console.log('[AutoRestore] localStorage already has expenses — skipping.');
                return;
            }
        } catch (_) { /* corrupt data — allow restore */ }
    }

    // Build a list of possible backup filenames from today going back N days
    function buildBackupUrls() {
        var urls = [];
        var now = new Date();
        for (var i = 0; i < DAYS_TO_SEARCH; i++) {
            var d = new Date(now);
            d.setDate(d.getDate() - i);
            var yyyy = d.getFullYear();
            var mm   = String(d.getMonth() + 1).padStart(2, '0');
            var dd   = String(d.getDate()).padStart(2, '0');
            urls.push(BACKUP_PREFIX + yyyy + '-' + mm + '-' + dd + '.json');
        }
        return urls;
    }

    var backupUrls = buildBackupUrls();

    // Try each date (newest first) until one responds with 200
    function tryRestore(index) {
        if (index >= backupUrls.length) {
            console.log('[AutoRestore] No backup file found in last ' + DAYS_TO_SEARCH + ' days.');
            return;
        }

        fetch(backupUrls[index], { cache: 'no-store' })
            .then(function (res) {
                if (!res.ok) {
                    tryRestore(index + 1);
                    return null;
                }
                return res.json();
            })
            .then(function (data) {
                if (!data) return;

                if (!data.expenses || !Array.isArray(data.expenses)) {
                    console.warn('[AutoRestore] Backup format unrecognized in ' + backupUrls[index]);
                    tryRestore(index + 1);
                    return;
                }

                // Write to localStorage
                localStorage.setItem(STORAGE_KEY_EXPENSES, JSON.stringify(data.expenses));
                if (data.monthlyBudgets && typeof data.monthlyBudgets === 'object') {
                    localStorage.setItem(STORAGE_KEY_BUDGET, JSON.stringify({
                        monthlyBudgets: data.monthlyBudgets,
                        version: 2
                    }));
                } else if (data.budget != null) {
                    localStorage.setItem(STORAGE_KEY_BUDGET, data.budget.toString());
                }

                if (Array.isArray(data.customDurationBudgets)) {
                    localStorage.setItem(STORAGE_KEY_CUSTOM_BUDGETS, JSON.stringify(data.customDurationBudgets));
                }

                var count = data.expenses.length;
                console.log('[AutoRestore] Loaded ' + count + ' expenses from ' + backupUrls[index]);
                localStorage.setItem(STORAGE_KEY_RESTORED, new Date().toISOString());

                // Reload once so the main app picks up the data
                if (!sessionStorage.getItem('_autoRestoreReloaded')) {
                    sessionStorage.setItem('_autoRestoreReloaded', '1');
                    window.location.reload();
                }
            })
            .catch(function () {
                tryRestore(index + 1);
            });
    }

    tryRestore(0);
})();
