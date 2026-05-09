/**
 * Backup Page Controller - ExpenseApp
 * Handles backup and restore operations
 */

/**
 * Initialize backup page
 */
document.addEventListener('DOMContentLoaded', () => {
    initializeBackup();
    Utils.updateClock();
    setInterval(() => Utils.updateClock(), 1000);
});

/**
 * Initialize backup
 */
function initializeBackup() {
    Utils.setupSidebarHandlers();
    updateBackupInfo();
}

/**
 * Update backup information
 */
function updateBackupInfo() {
    if (!expenseTracker) {
        setTimeout(updateBackupInfo, 100);
        return;
    }

    const expenses = expenseTracker.getAllExpenses();
    let customBudgets = [];
    if (expenseTracker.getCustomDurationBudgets) {
        customBudgets = expenseTracker.getCustomDurationBudgets();
    } else if (Array.isArray(expenseTracker.customDurationBudgets)) {
        customBudgets = expenseTracker.customDurationBudgets;
    }
    const dataSize = Utils.calculateStorageSize();

    // Update stats
    document.getElementById('dataSize').textContent = Utils.formatFileSize(dataSize);
    document.getElementById('totalExpenses').textContent = expenses.length;
    document.getElementById('totalCustomBudgets').textContent = customBudgets.length;
    
    // Last backup time
    const lastBackup = localStorage.getItem(CONFIG.STORAGE_KEYS.LAST_BACKUP);
    const lastBackupText = lastBackup ? Utils.getRelativeTime(lastBackup) : 'Never';
    document.getElementById('lastBackupTime').textContent = lastBackupText;
    
    // Data status
    const dataStatus = expenses.length > 0 ? 'Protected' : 'No Data';
    document.getElementById('dataStatus').textContent = dataStatus;

    // Update details
    const budgetStatus = expenseTracker.getBudgetStatus();
    document.getElementById('detailExpensesCount').textContent = expenses.length;
    document.getElementById('detailCustomBudgetCount').textContent = customBudgets.length;
    document.getElementById('detailBudget').textContent = Utils.formatCurrency(budgetStatus.budget);
    document.getElementById('detailDataSize').textContent = Utils.formatFileSize(dataSize);
    document.getElementById('appVersion').textContent = CONFIG.VERSION;
}

/**
 * Export backup
 */
function exportBackup() {
    try {
        expenseTracker.exportExpenses();
        
        // Update last backup time
        localStorage.setItem(CONFIG.STORAGE_KEYS.LAST_BACKUP, new Date().toISOString());
        
        updateBackupInfo();
        Utils.showToast('Backup exported successfully', 'success');
    } catch (error) {
        console.error('Error exporting backup:', error);
        Utils.showToast('Error exporting backup', 'error');
    }
}

function getSelectedImportMode() {
    const mergeCheckbox = document.getElementById('mergeModeCheckbox');
    return mergeCheckbox?.checked ? 'merge' : 'replace';
}

function showProcessingPanel(title, message, percent = 0) {
    const overlay = document.getElementById('processingOverlay');
    const titleElement = document.getElementById('processingTitle');
    const messageElement = document.getElementById('processingMessage');
    const progressBar = document.getElementById('processingProgressBar');
    const percentElement = document.getElementById('processingPercent');

    if (!overlay || !titleElement || !messageElement || !progressBar || !percentElement) return;

    const normalizedPercent = Math.max(0, Math.min(100, Math.round(percent)));
    titleElement.textContent = title;
    messageElement.textContent = message;
    progressBar.value = normalizedPercent;
    percentElement.textContent = `${normalizedPercent}%`;
    overlay.classList.add('active');
    overlay.setAttribute('aria-hidden', 'false');
}

function updateProcessingPanel(message, percent) {
    const messageElement = document.getElementById('processingMessage');
    const progressBar = document.getElementById('processingProgressBar');
    const percentElement = document.getElementById('processingPercent');
    if (!messageElement || !progressBar || !percentElement) return;

    const normalizedPercent = Math.max(0, Math.min(100, Math.round(percent)));
    messageElement.textContent = message;
    progressBar.value = normalizedPercent;
    percentElement.textContent = `${normalizedPercent}%`;
}

function hideProcessingPanel() {
    const overlay = document.getElementById('processingOverlay');
    if (!overlay) return;
    overlay.classList.remove('active');
    overlay.setAttribute('aria-hidden', 'true');
}

function getLatestBudgetByExportedAt(parsedBackups) {
    const withBudgets = parsedBackups.filter(backup => backup?.data?.monthlyBudgets && typeof backup.data.monthlyBudgets === 'object');
    if (withBudgets.length === 0) return null;

    withBudgets.sort((a, b) => (b.exportedAtMs || 0) - (a.exportedAtMs || 0));
    return withBudgets[0].data.monthlyBudgets;
}

function getLatestCustomBudgetsByExportedAt(parsedBackups) {
    const withCustomBudgets = parsedBackups.filter(
        backup => Array.isArray(backup?.data?.customDurationBudgets)
    );
    if (withCustomBudgets.length === 0) return null;

    withCustomBudgets.sort((a, b) => (b.exportedAtMs || 0) - (a.exportedAtMs || 0));
    return withCustomBudgets[0].data.customDurationBudgets;
}

function showDuplicateResolutionPopup(stats) {
    const overlay = document.getElementById('duplicateModalOverlay');
    const modal = document.getElementById('duplicateModal');
    const total = document.getElementById('duplicateCountTotal');
    const byId = document.getElementById('duplicateCountById');
    const byTimestamp = document.getElementById('duplicateCountByTimestamp');
    const message = document.getElementById('duplicateModalMessage');
    const preferImportedCheck = document.getElementById('dupPreferImportedCheck');
    const applyChoiceBtn = document.getElementById('applyDuplicateChoiceBtn');
    const cancelBtn = document.getElementById('cancelDuplicateMergeBtn');

    if (!overlay || !modal || !total || !byId || !byTimestamp || !message || !preferImportedCheck || !applyChoiceBtn || !cancelBtn) {
        return Promise.resolve('cancel');
    }

    total.textContent = String(stats.duplicatesTotal);
    byId.textContent = String(stats.duplicatesById);
    byTimestamp.textContent = String(stats.duplicatesByTimestamp);
    message.textContent = `Found ${stats.duplicatesTotal} duplicate expense(s). Choose which version to keep for duplicate matches.`;
    preferImportedCheck.checked = false;

    overlay.classList.add('active');
    overlay.setAttribute('aria-hidden', 'false');
    modal.setAttribute('open', 'true');

    return new Promise((resolve) => {
        const cleanup = () => {
            overlay.classList.remove('active');
            overlay.setAttribute('aria-hidden', 'true');
            modal.removeAttribute('open');
            applyChoiceBtn.removeEventListener('click', onApply);
            cancelBtn.removeEventListener('click', onCancel);
        };

        const onApply = () => {
            cleanup();
            resolve(preferImportedCheck.checked ? 'keepImported' : 'keepExisting');
        };

        const onCancel = () => {
            cleanup();
            resolve('cancel');
        };

        applyChoiceBtn.addEventListener('click', onApply);
        cancelBtn.addEventListener('click', onCancel);
    });
}

function getBackupExportedAtMs(data) {
    const parsed = Date.parse(data?.exportedAt || '');
    return Number.isNaN(parsed) ? 0 : parsed;
}

function parsePossiblyJSONValue(value) {
    if (value == null) return null;
    if (typeof value !== 'string') return value;

    const trimmed = value.trim();
    if (!trimmed) return value;

    try {
        return JSON.parse(trimmed);
    } catch {
        return value;
    }
}

function tryExtractExpensesFromDirectData(data) {
    if (Array.isArray(data.expenses)) {
        return data;
    }

    const stringifiedExpenses = parsePossiblyJSONValue(data.expenses);
    if (Array.isArray(stringifiedExpenses)) {
        return {
            ...data,
            expenses: stringifiedExpenses
        };
    }

    return null;
}

function tryExtractExpensesFromNestedData(data) {
    if (!data.data || typeof data.data !== 'object') {
        return null;
    }

    const nested = parsePossiblyJSONValue(data.data.expenses);
    if (!Array.isArray(nested)) {
        return null;
    }

    return {
        ...data,
        ...data.data,
        expenses: nested
    };
}

function buildBudgetFieldsFromStorageDump(data) {
    const storageBudgetRaw = parsePossiblyJSONValue(data[CONFIG.STORAGE_KEYS.BUDGET] || data.expenseapp_budget);
    const budgetFields = {};

    if (storageBudgetRaw && typeof storageBudgetRaw === 'object') {
        if (storageBudgetRaw.monthlyBudgets && typeof storageBudgetRaw.monthlyBudgets === 'object') {
            budgetFields.monthlyBudgets = storageBudgetRaw.monthlyBudgets;
            return budgetFields;
        }

        budgetFields.monthlyBudgets = storageBudgetRaw;
        return budgetFields;
    }

    if (storageBudgetRaw == null || storageBudgetRaw === '') {
        return budgetFields;
    }

    const numericBudget = Number(storageBudgetRaw);
    if (!Number.isNaN(numericBudget)) {
        budgetFields.budget = numericBudget;
    }

    return budgetFields;
}

function buildCustomBudgetFieldsFromStorageDump(data) {
    const storageCustomRaw = parsePossiblyJSONValue(
        data[CONFIG.STORAGE_KEYS.CUSTOM_DURATION_BUDGETS] || data.expenseapp_custom_duration_budgets
    );

    if (Array.isArray(storageCustomRaw)) {
        return { customDurationBudgets: storageCustomRaw };
    }

    return {};
}

function tryExtractExpensesFromStorageDump(data) {
    const storageExpenses = parsePossiblyJSONValue(data[CONFIG.STORAGE_KEYS.EXPENSES] || data.expenseapp_expenses);
    if (!Array.isArray(storageExpenses)) {
        return null;
    }

    return {
        expenses: storageExpenses,
        exportedAt: data.exportedAt || data.timestamp || new Date().toISOString(),
        ...buildBudgetFieldsFromStorageDump(data),
        ...buildCustomBudgetFieldsFromStorageDump(data)
    };
}

function applyLegacyCustomBudgetFallback(data) {
    if (Array.isArray(data.customDurationBudgets)) {
        return data;
    }

    if (data.data && Array.isArray(data.data.customDurationBudgets)) {
        return {
            ...data,
            customDurationBudgets: data.data.customDurationBudgets
        };
    }

    const fromStorageDump = parsePossiblyJSONValue(
        data[CONFIG.STORAGE_KEYS.CUSTOM_DURATION_BUDGETS] || data.expenseapp_custom_duration_budgets
    );

    if (Array.isArray(fromStorageDump)) {
        return {
            ...data,
            customDurationBudgets: fromStorageDump
        };
    }

    return {
        ...data,
        // Explicit guard for old backup formats where this field did not exist.
        customDurationBudgets: []
    };
}

function normalizeLegacyBackupData(rawData, fileName = 'backup file') {
    const data = parsePossiblyJSONValue(rawData);

    if (Array.isArray(data)) {
        return { expenses: data, customDurationBudgets: [] };
    }

    if (!data || typeof data !== 'object') {
        throw new Error(`Unsupported backup structure in ${fileName}`);
    }

    const directMatch = tryExtractExpensesFromDirectData(data);
    if (directMatch) return applyLegacyCustomBudgetFallback(directMatch);

    const nestedMatch = tryExtractExpensesFromNestedData(data);
    if (nestedMatch) return applyLegacyCustomBudgetFallback(nestedMatch);

    const storageDumpMatch = tryExtractExpensesFromStorageDump(data);
    if (storageDumpMatch) return applyLegacyCustomBudgetFallback(storageDumpMatch);

    throw new Error(`No expenses array found in ${fileName}`);
}

async function parseSelectedBackups(files) {
    const parsedBackups = [];

    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const progress = Math.round(((i + 1) / files.length) * 45);
        updateProcessingPanel(`Reading ${file.name} (${i + 1}/${files.length})`, progress);

        const rawData = await Utils.importFromJSON(file);
        const data = normalizeLegacyBackupData(rawData, file.name);

        parsedBackups.push({
            name: file.name,
            data,
            exportedAtMs: getBackupExportedAtMs(data)
        });
    }

    return parsedBackups;
}

function getLatestBackup(parsedBackups) {
    const sortedByExportDate = [...parsedBackups].sort((a, b) => (b.exportedAtMs || 0) - (a.exportedAtMs || 0));
    return sortedByExportDate[0];
}

function runReplaceImport(parsedBackups, fileCount) {
    updateProcessingPanel('Selecting latest backup file...', 60);
    const selectedBackup = getLatestBackup(parsedBackups);

    hideProcessingPanel();
    if (fileCount > 1 && !confirm(`You selected ${fileCount} files in Replace mode. Only the latest backup (${selectedBackup.name}) will be imported. Continue?`)) {
        return false;
    }

    const normalizedReplaceData = {
        ...selectedBackup.data,
        customDurationBudgets: Array.isArray(selectedBackup.data.customDurationBudgets)
            ? selectedBackup.data.customDurationBudgets
            : []
    };

    return expenseTracker.importExpensesFromData(normalizedReplaceData, { confirmReplace: true });
}

async function runMergeImport(parsedBackups) {
    updateProcessingPanel('Analyzing duplicates (ID then exact timestamp)...', 65);

    const importedExpenses = parsedBackups.flatMap(backup => backup.data.expenses);
    const mergePreview = expenseTracker.previewMerge(importedExpenses);
    let duplicateStrategy = 'keepExisting';

    if (mergePreview.duplicatesTotal > 0) {
        hideProcessingPanel();
        duplicateStrategy = await showDuplicateResolutionPopup(mergePreview);
        if (duplicateStrategy === 'cancel') {
            Utils.showToast('Merge canceled by user', 'info');
            return false;
        }

        showProcessingPanel('Merging Backup Files...', 'Applying duplicate-resolution strategy...', 78);
    }

    const latestBudgets = getLatestBudgetByExportedAt(parsedBackups);
    const latestCustomBudgets = getLatestCustomBudgetsByExportedAt(parsedBackups);
    updateProcessingPanel('Merging expenses and removing duplicates...', 90);

    const mergeResult = expenseTracker.mergeImportedExpenses(importedExpenses, {
        duplicateStrategy,
        monthlyBudgets: latestBudgets,
        customDurationBudgets: latestCustomBudgets
    });

    Utils.showToast(
        `Merge complete: +${mergeResult.addedCount} new, ${mergeResult.duplicatesTotal} duplicate(s) handled.`,
        'success'
    );

    return true;
}

/**
 * Import backup
 */
async function importBackup(event) {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) return;

    const importMode = getSelectedImportMode();

    try {
        showProcessingPanel('Processing Backup Files...', `Reading ${files.length} file(s)...`, 5);
        const parsedBackups = await parseSelectedBackups(files);

        const success = importMode === 'replace'
            ? runReplaceImport(parsedBackups, files.length)
            : await runMergeImport(parsedBackups);

        hideProcessingPanel();

        if (success) {
            updateBackupInfo();
            Utils.showToast('Backup imported successfully. Redirecting to dashboard...', 'success');
            setTimeout(() => {
                globalThis.location.href = 'index.html';
            }, 2000);
        }
    } catch (error) {
        hideProcessingPanel();
        console.error('Error importing backup:', error);
        Utils.showToast('Error importing backup: ' + error.message, 'error');
    }
    
    // Reset file input
    event.target.value = '';
}

/**
 * Toggle theme
 */
globalThis.toggleTheme = () => {
    Utils.toggleTheme({ showToast: true });
};

// Load saved theme
document.addEventListener('DOMContentLoaded', () => {
    Utils.applySavedTheme();
});
