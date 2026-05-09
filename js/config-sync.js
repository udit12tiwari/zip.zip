/**
 * Config Sync Module - Real-time Configuration Synchronization
 * Ensures settings changes in admin panel sync across all open pages
 * Version: 1.0.0
 */

const ConfigSync = {
    /**
     * Sync event name
     */
    SYNC_EVENT: 'expenseapp-config-sync',
    
    /**
     * Last sync timestamp
     */
    lastSyncTime: null,

    /**
     * Initialize config sync listeners
     */
    init() {
        // Listen for localStorage changes from other tabs/windows
        globalThis.addEventListener('storage', (e) => this.handleStorageChange(e));
        
        // Listen for custom config sync events in same tab
        globalThis.addEventListener(this.SYNC_EVENT, (e) => this.handleConfigSync(e));
        
        // Check for config changes on focus (when user returns to tab)
        globalThis.addEventListener('focus', () => this.checkForConfigUpdates());
        
        console.log('✅ ConfigSync initialized');
    },

    /**
     * Handle localStorage changes from other tabs
     */
    handleStorageChange(e) {
        // Check if adminConfig or appConfig changed
        if (e.key === 'adminConfig' || e.key === 'appConfig') {
            console.log('🔄 Config change detected from another tab:', e.key);
            this.reloadConfig();
        }
    },

    /**
     * Handle custom config sync events
     */
    handleConfigSync(e) {
        console.log('🔄 Config sync event received:', e.detail);
        this.reloadConfig();
    },

    /**
     * Check for config updates (called on focus)
     */
    checkForConfigUpdates() {
        const currentTime = Date.now();
        
        // Don't check too frequently (throttle to once per 2 seconds)
        if (this.lastSyncTime && (currentTime - this.lastSyncTime) < 2000) {
            return;
        }
        
        this.lastSyncTime = currentTime;
        
        // Check if config was modified
        const adminConfig = localStorage.getItem('adminConfig');
        if (adminConfig) {
            try {
                const parsed = JSON.parse(adminConfig);
                if (parsed.lastModified) {
                    // If config has lastModified timestamp, check if it's newer
                    const lastModified = new Date(parsed.lastModified).getTime();
                    if (!this._lastKnownModification || lastModified > this._lastKnownModification) {
                        this._lastKnownModification = lastModified;
                        console.log('🔄 Config update detected via timestamp');
                        this.reloadConfig();
                    }
                }
            } catch (error) {
                console.error('Error checking config updates:', error);
            }
        }
    },

    /**
     * Reload configuration from localStorage and update page
     */
    reloadConfig() {
        try {
            const adminConfig = localStorage.getItem('adminConfig');
            if (!adminConfig) return;

            const parsed = JSON.parse(adminConfig);
            this.applyParsedConfig(parsed);
            this.refreshPageElements();
            this.showSyncToast();
        } catch (error) {
            console.error('Error reloading config:', error);
        }
    },

    applyParsedConfig(parsed) {
        if (!globalThis.CONFIG) return;

        this.applyConfigCollections(parsed);
        this.applyThemeSection(parsed.theme);

        if (parsed.customCSS) {
            this.applyCustomCSS(parsed.customCSS);
        }
    },

    applyConfigCollections(parsed) {
        if (parsed.categories) {
            CONFIG.CATEGORIES = parsed.categories;
        }

        if (parsed.subcategories) {
            CONFIG.SUBCATEGORIES = parsed.subcategories;
        }

        if (parsed.paymentMethods) {
            CONFIG.PAYMENT_METHODS = parsed.paymentMethods;
        }
    },

    applyThemeSection(theme) {
        if (theme?.colors) {
            this.applyThemeColors(theme.colors);
        }
    },

    showSyncToast() {
        if (typeof Utils !== 'undefined') {
            Utils.showToast('⚡ Settings updated across pages', 'success');
        }
    },

    /**
     * Refresh page-specific UI elements
     */
    refreshPageElements() {
        const currentPage = document.body.dataset.page;
        
        console.log('🔄 Refreshing page elements for:', currentPage);

        const pageRefreshMap = {
            dashboard: () => this.refreshDashboardPage(),
            allexpense: () => this.refreshAllExpensePage(),
            analytics: () => this.refreshAnalyticsPage(),
            backup: () => this.refreshBackupPage(),
            admin: () => this.refreshAdminPage()
        };

        const refreshHandler = pageRefreshMap[currentPage];
        if (refreshHandler) {
            refreshHandler();
        }
    },

    refreshDashboardPage() {
        if (typeof populateCategoryDropdowns === 'function') {
            populateCategoryDropdowns();
        }
        if (typeof updateDashboard === 'function') {
            updateDashboard();
        }
    },

    refreshAllExpensePage() {
        if (typeof populateCategoryFilters === 'function') {
            populateCategoryFilters();
        }
        if (typeof populatePaymentFilters === 'function') {
            populatePaymentFilters();
        }
        if (typeof populateEditFormDropdowns === 'function') {
            populateEditFormDropdowns();
        }
        if (typeof loadData === 'function') {
            loadData();
        }
    },

    refreshAnalyticsPage() {
        if (typeof refreshAnalyticsElements === 'function') {
            refreshAnalyticsElements();
        }
    },

    refreshBackupPage() {
        if (typeof initializeBackup === 'function') {
            initializeBackup();
            return;
        }
        if (typeof updateBackupInfo === 'function') {
            updateBackupInfo();
        }
    },

    refreshAdminPage() {
        if (typeof adminManager !== 'undefined' && typeof adminManager.renderAll === 'function') {
            adminManager.renderAll();
        }
    },

    /**
     * Apply theme colors
     */
    applyThemeColors(colors) {
        if (!colors) return;

        const modeVars = new Set(['background', 'surface', 'text-primary', 'text-secondary', 'text-muted', 'border', 'shadow']);
        const isDarkMode = document.documentElement.dataset.theme === 'dark';
        
        Object.keys(colors).forEach(key => {
            if (isDarkMode && modeVars.has(key)) {
                document.documentElement.style.removeProperty(`--${key}`);
                return;
            }
            document.documentElement.style.setProperty(`--${key}`, colors[key]);
        });
        
        console.log('🎨 Theme colors applied');
    },

    /**
     * Apply custom CSS
     */
    applyCustomCSS(css) {
        if (!css) return;
        
        let styleElement = document.getElementById('custom-synced-css');
        if (!styleElement) {
            styleElement = document.createElement('style');
            styleElement.id = 'custom-synced-css';
            document.head.appendChild(styleElement);
        }
        styleElement.textContent = css;
        
        console.log('🎨 Custom CSS applied');
    },

    /**
     * Broadcast config change to current tab
     * (Called from admin panel after import/save)
     */
    broadcastConfigChange(source = 'unknown') {
        const event = new CustomEvent(this.SYNC_EVENT, {
            detail: {
                source: source,
                timestamp: new Date().toISOString()
            }
        });
        globalThis.dispatchEvent(event);
        
        // Also update localStorage timestamp to trigger other tabs
        const adminConfig = localStorage.getItem('adminConfig');
        if (adminConfig) {
            try {
                const parsed = JSON.parse(adminConfig);
                parsed.lastModified = new Date().toISOString();
                localStorage.setItem('adminConfig', JSON.stringify(parsed));
            } catch (error) {
                console.error('Error broadcasting config change:', error);
            }
        }
        
        console.log(`📡 Config change broadcasted from ${source}`);
    },

    /**
     * Force immediate sync (manual trigger)
     */
    forceSyncNow() {
        console.log('🔄 Force sync triggered');
        this.reloadConfig();
    }
};

// Auto-initialize on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => ConfigSync.init());
} else {
    ConfigSync.init();
}

// Make available globally
globalThis.ConfigSync = ConfigSync;
