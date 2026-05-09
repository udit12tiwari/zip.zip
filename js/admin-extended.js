/**
 * Admin Extended Functionality
 * GOD Mode Powers - Complete control over theme, UI, and app settings
 */

// Extend AdminManager with theme and UI customization methods
Object.assign(AdminManager.prototype, {

    showToast(message, type = 'info') {
        Utils.showToast(message, type);
    },
    
    // === THEME CUSTOMIZATION ===
    
    updateThemeColor(colorName, value) {
        const textInput = document.getElementById(`color${colorName.replaceAll(/-./g, x => x[1].toUpperCase()).replace(/^./, x => x.toUpperCase())}Text`);
        if (textInput) {
            textInput.value = value;
        }
        
        // Apply immediately for live preview
        document.documentElement.style.setProperty(`--${colorName}`, value);
    },
    
    saveTheme() {
        const colors = {};
        const colorInputs = document.querySelectorAll('[id^="color"][type="color"]');
        
        colorInputs.forEach(input => {
            const colorName = input.id.replace('color', '').replaceAll(/([A-Z])/g, '-$1').toLowerCase();
            colors[colorName] = input.value;
        });
        
        if (!this.config.theme) this.config.theme = {};
        this.config.theme.colors = colors;
        
        this.saveConfig();
        this.showToast('Theme colors saved successfully!', 'success');
        
        // Apply theme to current page
        Object.keys(colors).forEach(key => {
            document.documentElement.style.setProperty(`--${key}`, colors[key]);
        });
    },
    
    resetTheme() {
        if (!confirm('Reset theme to default colors?')) return;
        
        const defaultTheme = {
            primary: '#667eea',
            secondary: '#764ba2',
            success: '#10b981',
            warning: '#f59e0b',
            danger: '#ef4444',
            info: '#3b82f6',
            background: '#f8fafc',
            surface: '#ffffff',
            border: '#e2e8f0',
            'text-primary': '#1e293b',
            'text-secondary': '#64748b',
            'text-muted': '#94a3b8'
        };
        
        Object.keys(defaultTheme).forEach(key => {
            const inputId = 'color' + key.replaceAll(/-./g, x => x[1].toUpperCase()).replace(/^./, x => x.toUpperCase());
            const input = document.getElementById(inputId);
            const textInput = document.getElementById(inputId + 'Text');
            
            if (input) input.value = defaultTheme[key];
            if (textInput) textInput.value = defaultTheme[key];
            
            document.documentElement.style.setProperty(`--${key}`, defaultTheme[key]);
        });
        
        this.config.theme = { colors: defaultTheme };
        this.saveConfig();
        this.showToast('Theme reset to defaults', 'success');
    },
    
    previewTheme() {
        this.showToast('Live preview is active! Changes apply immediately.', 'info');
    },
    
    // === UI ELEMENTS CUSTOMIZATION ===
    
    updateUIElement(elementName, value) {
        if (!this.config.theme) this.config.theme = {};
        if (!this.config.theme.uiElements) this.config.theme.uiElements = {};
        
        this.config.theme.uiElements[elementName] = value;
        this.saveConfig();
        
        // Apply immediately
        const cssVar = elementName.replaceAll(/([A-Z])/g, '-$1').toLowerCase();
        document.documentElement.style.setProperty(`--${cssVar}`, value);
        
        this.showToast('UI element updated!', 'success');
    },
    
    // === TYPOGRAPHY CUSTOMIZATION ===
    
    updateTypography(propName, value) {
        if (!this.config.theme) this.config.theme = {};
        if (!this.config.theme.typography) this.config.theme.typography = {};
        
        this.config.theme.typography[propName] = value;
        this.saveConfig();
        
        // Apply immediately
        if (propName === 'font-primary') {
            document.body.style.fontFamily = value;
        } else {
            const cssVar = propName.replaceAll(/([A-Z])/g, '-$1').toLowerCase();
            document.documentElement.style.setProperty(`--${cssVar}`, value);
        }
        
        this.showToast('Typography updated!', 'success');
    },
    
    // === APP SETTINGS ===

    normalizeAppSettingValue(value) {
        return typeof value === 'string' && value.trim() !== '' && !Number.isNaN(Number(value))
            ? Number(value)
            : value;
    },

    applySettingToRuntimeConfig(settingName, parsedValue) {
        if (!globalThis.CONFIG) return;

        const parts = settingName.split('.');
        let target = globalThis.CONFIG;

        for (let i = 0; i < parts.length - 1; i++) {
            if (!target[parts[i]]) target[parts[i]] = {};
            target = target[parts[i]];
        }

        target[parts[parts.length - 1]] = parsedValue;

        if (settingName === 'DEFAULT_BUDGET') {
            if (!globalThis.CONFIG.BUDGET_DEFAULTS) {
                globalThis.CONFIG.BUDGET_DEFAULTS = {};
            }
            globalThis.CONFIG.BUDGET_DEFAULTS.current = parsedValue;
        }

        if (settingName === 'BUDGET_DEFAULTS.current') {
            globalThis.CONFIG.DEFAULT_BUDGET = parsedValue;
        }
    },

    storeAppSetting(settingName, parsedValue) {
        if (!this.config.appSettings) this.config.appSettings = {};
        this.config.appSettings[settingName] = parsedValue;
    },
    
    updateAppSetting(settingName, value) {
        const parsedValue = this.normalizeAppSettingValue(value);
        this.applySettingToRuntimeConfig(settingName, parsedValue);
        this.storeAppSetting(settingName, parsedValue);
        
        this.saveConfig();
        this.showToast('App setting updated!', 'success');
    },

    loadAppSettingsValues() {
        if (!globalThis.CONFIG) return;

        this.ensureThreeBudgetInputs();

        const previousBudgetInput = document.getElementById('defaultBudgetPrevious');
        const currentBudgetInput = document.getElementById('defaultBudgetCurrent');
        const nextBudgetInput = document.getElementById('defaultBudgetNext');

        if (previousBudgetInput) {
            previousBudgetInput.value = Number(globalThis.CONFIG.BUDGET_DEFAULTS?.previous ?? globalThis.CONFIG.DEFAULT_BUDGET);
        }

        if (currentBudgetInput) {
            currentBudgetInput.value = Number(globalThis.CONFIG.BUDGET_DEFAULTS?.current ?? globalThis.CONFIG.DEFAULT_BUDGET);
        }

        if (nextBudgetInput) {
            nextBudgetInput.value = Number(globalThis.CONFIG.BUDGET_DEFAULTS?.next ?? globalThis.CONFIG.DEFAULT_BUDGET);
        }
    },

    ensureThreeBudgetInputs() {
        const existingPrevious = document.getElementById('defaultBudgetPrevious');
        if (existingPrevious) return;

        const legacyInput = document.getElementById('defaultBudget');
        if (!legacyInput) return;

        const legacySettingItem = legacyInput.closest('.setting-item');
        const legacySettingsRow = legacySettingItem?.closest('.settings-row');
        if (!legacySettingItem || !legacySettingsRow) return;

        const currentBudget = Number(globalThis.CONFIG?.BUDGET_DEFAULTS?.current ?? globalThis.CONFIG?.DEFAULT_BUDGET ?? 10000);
        const previousBudget = Number(globalThis.CONFIG?.BUDGET_DEFAULTS?.previous ?? currentBudget);
        const nextBudget = Number(globalThis.CONFIG?.BUDGET_DEFAULTS?.next ?? currentBudget);

        const currencySettingItem = legacySettingsRow.querySelector('.setting-item:last-child');

        legacySettingItem.innerHTML = `
            <label for="defaultBudgetPrevious">Previous Month Default</label>
            <input type="number" id="defaultBudgetPrevious" value="${previousBudget}" onchange="adminManager.updateAppSetting('BUDGET_DEFAULTS.previous', this.value)">
        `;

        const currentSettingItem = document.createElement('div');
        currentSettingItem.className = 'setting-item';
        currentSettingItem.innerHTML = `
            <label for="defaultBudgetCurrent">Current Month Default</label>
            <input type="number" id="defaultBudgetCurrent" value="${currentBudget}" onchange="adminManager.updateAppSetting('BUDGET_DEFAULTS.current', this.value)">
        `;

        if (currencySettingItem) {
            currencySettingItem.before(currentSettingItem);
        } else {
            legacySettingsRow.appendChild(currentSettingItem);
        }

        const nextSettingsRow = document.createElement('div');
        nextSettingsRow.className = 'settings-row';
        nextSettingsRow.innerHTML = `
            <div class="setting-item">
                <label for="defaultBudgetNext">Next Month Default</label>
                <input type="number" id="defaultBudgetNext" value="${nextBudget}" onchange="adminManager.updateAppSetting('BUDGET_DEFAULTS.next', this.value)">
            </div>
        `;

        legacySettingsRow.after(nextSettingsRow);
    },
    
    // === FEATURE TOGGLES ===
    
    toggleFeature(featureName, enabled) {
        if (!this.config.features) this.config.features = {};
        this.config.features[featureName] = enabled;
        
        // Update CONFIG if it exists
        if (globalThis.CONFIG?.FEATURES) {
            globalThis.CONFIG.FEATURES[featureName] = enabled;
        }
        
        this.saveConfig();
        this.showToast(`Feature "${featureName}" ${enabled ? 'enabled' : 'disabled'}!`, 'success');
    },
    
    // === TEXT LABELS ===
    
    updateLabel(labelName, value) {
        if (!this.config.labels) this.config.labels = {};
        this.config.labels[labelName] = value;
        
        // Update CONFIG if it exists
        if (globalThis.CONFIG?.LABELS) {
            globalThis.CONFIG.LABELS[labelName] = value;
        }
        
        this.saveConfig();
        this.showToast('Label updated!', 'success');
    },
    
    // === CUSTOM CSS ===
    
    showCustomCSSEditor() {
        const modal = document.getElementById('customCSSModal');
        const editor = document.getElementById('customCSSEditor');
        
        // Load existing custom CSS
        editor.value = this.config.customCSS || '';
        
        modal.classList.add('active');
    },
    
    closeCustomCSSModal() {
        const modal = document.getElementById('customCSSModal');
        modal.classList.remove('active');
    },
    
    saveCustomCSS() {
        const editor = document.getElementById('customCSSEditor');
        const css = editor.value;
        
        this.config.customCSS = css;
        this.saveConfig();
        
        // Apply CSS immediately
        this.applyCustomCSS(css);
        
        this.showToast('Custom CSS saved and applied!', 'success');
        this.closeCustomCSSModal();
    },
    
    applyCustomCSS(css) {
        let styleElement = document.getElementById('custom-admin-css');
        if (!styleElement) {
            styleElement = document.createElement('style');
            styleElement.id = 'custom-admin-css';
            document.head.appendChild(styleElement);
        }
        styleElement.textContent = css;
    },
    
    clearCustomCSS() {
        if (!confirm('Clear all custom CSS?')) return;
        
        const editor = document.getElementById('customCSSEditor');
        editor.value = '';
        this.showToast('Custom CSS cleared', 'info');
    },
    
    validateCSS() {
        const editor = document.getElementById('customCSSEditor');
        const css = editor.value;
        
        // Basic validation - check for common syntax errors
        const hasMismatchedBraces = (css.match(/{/g) || []).length !== (css.match(/}/g) || []).length;
        const hasMismatchedParens = (css.match(/\(/g) || []).length !== (css.match(/\)/g) || []).length;
        
        if (hasMismatchedBraces || hasMismatchedParens) {
            this.showToast('CSS validation failed: Mismatched brackets', 'error');
            return false;
        }
        
        this.showToast('CSS validation passed!', 'success');
        return true;
    },
    
    // === DEVELOPER MODE ===
    
    toggleDeveloperMode(enabled) {
        if (!this.config.appSettings) this.config.appSettings = {};
        this.config.appSettings.developerMode = enabled;
        this.saveConfig();
        
        if (enabled) {
            console.log('%c🛠️ Developer Mode Enabled', 'font-size: 16px; color: #667eea; font-weight: bold;');
            console.log('Current Config:', this.config);
            this.showToast('Developer mode enabled - Check console', 'info');
        } else {
            this.showToast('Developer mode disabled', 'info');
        }
    },
    
    // === EXTENDED SAVE/EXPORT ===
    
    saveConfig() {
        // Include all new configurations
        const fullConfig = {
            categories: this.config.categories,
            subcategories: this.config.subcategories,
            paymentMethods: this.config.paymentMethods,
            theme: this.config.theme || {},
            features: this.config.features || {},
            labels: this.config.labels || {},
            customCSS: this.config.customCSS || '',
            appSettings: this.config.appSettings || {},
            customDurationBudgets: this.config.customDurationBudgets || []
        };
        
        localStorage.setItem('adminConfig', JSON.stringify(fullConfig));
        localStorage.setItem(
            CONFIG.STORAGE_KEYS.CUSTOM_DURATION_BUDGETS,
            JSON.stringify(this.config.customDurationBudgets || [])
        );
        
        // Sync with main app CONFIG
        this.syncWithMainApp();
    },
    
    exportConfig() {
        const fullConfig = {
            categories: this.config.categories,
            subcategories: this.config.subcategories,
            paymentMethods: this.config.paymentMethods,
            theme: this.config.theme || {},
            features: this.config.features || {},
            labels: this.config.labels || {},
            customCSS: this.config.customCSS || '',
            appSettings: this.config.appSettings || {},
            exportedAt: new Date().toISOString(),
            version: globalThis.CONFIG ? globalThis.CONFIG.VERSION : '1.0.0'
        };
        
        const blob = new Blob([JSON.stringify(fullConfig, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `expenseapp-full-config-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        
        this.showToast('Full configuration exported!', 'success');
    },
    
    async importConfig(input) {
        const file = input.files[0];
        if (!file) return;

        try {
            const imported = JSON.parse(await file.text());

            if (!imported.categories || !imported.subcategories || !imported.paymentMethods) {
                throw new Error('Invalid configuration file');
            }

            this.config = {
                categories: imported.categories,
                subcategories: imported.subcategories,
                paymentMethods: imported.paymentMethods,
                theme: imported.theme || {},
                features: imported.features || {},
                labels: imported.labels || {},
                customCSS: imported.customCSS || '',
                appSettings: imported.appSettings || {},
                customDurationBudgets: imported.customDurationBudgets || this.config.customDurationBudgets || []
            };

            this.saveConfig();
            this.showToast('Full configuration imported successfully!', 'success');

            setTimeout(() => {
                location.reload();
            }, 1500);
        } catch (error) {
            this.showToast('Failed to import configuration: ' + error.message, 'error');
        }
    },
    
    resetToDefaults() {
        if (!confirm('⚠️ This will reset EVERYTHING to defaults including theme, UI settings, features, and all data. Continue?')) {
            return;
        }
        
        if (!confirm('Are you ABSOLUTELY sure? This cannot be undone!')) {
            return;
        }
        
        // Clear all admin config
        localStorage.removeItem('adminConfig');
        
        this.showToast('All settings reset to defaults. Reloading...', 'success');
        
        setTimeout(() => {
            location.reload();
        }, 1500);
    },
    
    // === LOAD THEME VALUES ON TAB SWITCH ===
    
    loadThemeValues() {
        const theme = this.config.theme || {};
        const colors = theme.colors || {};
        const uiElements = theme.uiElements || {};
        const typography = theme.typography || {};
        
        // Load colors
        Object.keys(colors).forEach(key => {
            const inputId = 'color' + key.replaceAll(/-./g, x => x[1].toUpperCase()).replace(/^./, x => x.toUpperCase());
            const input = document.getElementById(inputId);
            const textInput = document.getElementById(inputId + 'Text');
            
            if (input) input.value = colors[key];
            if (textInput) textInput.value = colors[key];
        });
        
        // Load UI elements
        Object.keys(uiElements).forEach(key => {
            const inputId = key.charAt(0).toLowerCase() + key.slice(1);
            const input = document.getElementById(inputId);
            if (input) input.value = uiElements[key];
        });
        
        // Load typography
        Object.keys(typography).forEach(key => {
            const inputId = 'font' + key.replaceAll(/-./g, x => x[1].toUpperCase()).replace(/^./, x => x.toUpperCase());
            const input = document.getElementById(inputId);
            if (input) input.value = typography[key];
        });
    }
});

// Initialize theme values when switching to theme tab
const originalSwitchTab = AdminManager.prototype.switchTab;
AdminManager.prototype.switchTab = function(tabName) {
    originalSwitchTab.call(this, tabName);
    
    if (tabName === 'theme') {
        this.loadThemeValues();
    }

    if (tabName === 'app-settings') {
        this.ensureThreeBudgetInputs();
        this.loadAppSettingsValues();
    }
};

document.addEventListener('DOMContentLoaded', () => {
    if (globalThis.adminManager && typeof globalThis.adminManager.ensureThreeBudgetInputs === 'function') {
        globalThis.adminManager.ensureThreeBudgetInputs();
    }
});

console.log('✅ Admin Extended Functionality Loaded - GOD Mode Active!');
