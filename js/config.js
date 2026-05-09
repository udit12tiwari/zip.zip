/**
 * Configuration File - ExpenseApp
 * Global constants and settings
 */

const CONFIG = {
    // Application Info
    APP_NAME: 'ExpenseApp',
    VERSION: '4.5.0',
    
    // Storage Keys
    STORAGE_KEYS: {
        EXPENSES: 'expenseapp_expenses',
        BUDGET: 'expenseapp_budget',
        CUSTOM_DURATION_BUDGETS: 'expenseapp_custom_duration_budgets',
        THEME: 'expenseapp_theme',
        LAST_BACKUP: 'expenseapp_last_backup',
        SETTINGS: 'expenseapp_settings'
    },
    
    // Default Values
    DEFAULT_BUDGET: 10000,
    BUDGET_DEFAULTS: {
        previous: 10000,
        current: 10000,
        next: 10000
    },
    DEFAULT_CURRENCY: '₹',
    DEFAULT_THEME: 'light',
    
    // Auto-Save Settings
    AUTO_SAVE_ENABLED: true,
    AUTO_SAVE_INTERVAL: 30000, // 30 seconds
    
    // Categories Configuration
    CATEGORIES: [
        { value: 'Food', label: '🍔 Food', color: '#ef4444', icon: 'fas fa-utensils' },
        { value: 'Housing', label: '🏠 Housing', color: '#10b981', icon: 'fas fa-home' },
        { value: 'Utilities', label: '💡 Utilities', color: '#f59e0b', icon: 'fas fa-bolt' },
        { value: 'Groceries', label: '🛒 Groceries', color: '#22c55e', icon: 'fas fa-shopping-cart' },
        { value: 'Healthcare', label: '🏥 Healthcare', color: '#10b981', icon: 'fas fa-heartbeat' },
        { value: 'Transport', label: '🚗 Travel', color: '#3b82f6', icon: 'fas fa-car' },
        { value: 'Entertainment', label: '🎬 Entertainment', color: '#ec4899', icon: 'fas fa-film' },
        { value: 'Shopping', label: '🛍️ Shopping', color: '#8b5cf6', icon: 'fas fa-shopping-bag' },
        { value: 'Maintenance', label: '🔧 Maintenance', color: '#f97316', icon: 'fas fa-tools' },
        { value: 'Family', label: '👨‍👩‍👧 Family', color: '#06b6d4', icon: 'fas fa-users' },
        { value: 'Vehicle', label: '🚗 Vehicle', color: '#14b8a6', icon: 'fas fa-car' },
        { value: 'Debt', label: '💸 Debt', color: '#dc2626', icon: 'fas fa-hand-holding-usd' },
        { value: 'Loan', label: '💰 Loan', color: '#65a30d', icon: 'fas fa-money-bill-wave' },
        { value: 'Investment', label: '💼 Investment', color: '#84cc16', icon: 'fas fa-chart-line' },
        { value: 'Savings', label: '🐷 Savings', color: '#059669', icon: 'fas fa-piggy-bank' },
        { value: 'Cashback', label: '🎁 Cashback', color: '#84cc16', icon: 'fas fa-gift' },
        { value: 'Other', label: '📌 Other', color: '#64748b', icon: 'fas fa-ellipsis-h' }
    ],
    
    // Payment Methods
    PAYMENT_METHODS: [
        { value: 'Cash', label: '💵 Cash', icon: 'fas fa-money-bill-wave' },
        { value: 'Credit Card', label: '💳 Credit Card', icon: 'fas fa-credit-card' },
        { value: 'Debit Card', label: '💳 Debit Card', icon: 'fas fa-credit-card' },
        { value: 'UPI', label: '📱 UPI', icon: 'fas fa-mobile-alt' },
        { value: 'Net Banking', label: '🏦 Net Banking', icon: 'fas fa-university' }
    ],
    
    // Chart Colors
    CHART_COLORS: [
        '#667eea', '#f093fb', '#4facfe', '#43e97b', '#fa709a',
        '#ffd93d', '#6bcf7f', '#4d96ff', '#c471ed', '#ff6b6b',
        '#a8e6cf', '#ffd3b6', '#ffaaa5', '#ff8b94', '#a8dadc'
    ],
    
    // Time Periods for Filtering
    TIME_PERIODS: {
        ALL: 'all',
        TODAY: 'today',
        WEEK: 'week',
        MONTH: 'month',
        LAST_MONTH: 'lastMonth',
        CUSTOM: 'custom'
    },
    
    // Date Format
    DATE_FORMAT: {
        DISPLAY: 'DD MMM YYYY',
        INPUT: 'YYYY-MM-DD',
        FULL: 'DD MMMM YYYY, hh:mm A'
    },
    
    // Backup Settings
    BACKUP: {
        AUTO_BACKUP_ENABLED: true,
        AUTO_BACKUP_INTERVAL: 86400000, // 24 hours in milliseconds
        MAX_BACKUPS: 10,
        FILENAME_PREFIX: 'Expense_App_backup_'
    },
    
    // Validation Rules
    VALIDATION: {
        MIN_AMOUNT: 0.01,
        MAX_AMOUNT: 10000000,
        MAX_NAME_LENGTH: 200,
        MAX_NOTES_LENGTH: 500
    },
    
    // UI Settings
    UI: {
        TOAST_DURATION: 3000,
        ANIMATION_DURATION: 300,
        ITEMS_PER_PAGE: 50,
        RECENT_EXPENSES_LIMIT: 10
    },

    // Theme Configuration (customizable from admin)
    THEME: {
        COLORS: {
            primary: '#667eea',
            secondary: '#764ba2',
            success: '#10b981',
            warning: '#f59e0b',
            danger: '#ef4444',
            info: '#3b82f6',
            background: '#f8fafc',
            surface: '#ffffff',
            border: '#e2e8f0',
            textPrimary: '#1e293b',
            textSecondary: '#64748b',
            textMuted: '#94a3b8'
        },
        UI_ELEMENTS: {
            buttonRadius: '8px',
            buttonSize: 'medium',
            buttonShadow: 'sm',
            cardRadius: '12px',
            cardShadow: 'sm',
            cardPadding: 'md',
            inputRadius: '8px',
            inputBorder: '1px'
        },
        TYPOGRAPHY: {
            fontPrimary: 'Inter, sans-serif',
            fontSizeBase: '16px',
            headingScale: '1.25',
            fontWeightNormal: '400',
            fontWeightBold: '700'
        }
    },

    // Feature Flags (customizable from admin)
    FEATURES: {
        categoryChart: true,
        trendChart: true,
        quickStats: true,
        subcategories: true,
        notes: true,
        tags: false,
        backup: true,
        csvExport: true
    },

    // Text Labels (customizable from admin)
    LABELS: {
        APP_NAME: 'ExpenseApp',
        APP_TAGLINE: 'Track your expenses with ease',
        LABEL_CATEGORY: 'Category',
        LABEL_SUBCATEGORY: 'Subcategory',
        LABEL_AMOUNT: 'Amount',
        LABEL_DATE: 'Date',
        LABEL_NAME: 'Name',
        LABEL_ADD_BTN: 'Add Expense',
        LABEL_SAVE_BTN: 'Save',
        LABEL_CANCEL_BTN: 'Cancel',
        LABEL_DELETE_BTN: 'Delete'
    },

    // Custom CSS from admin
    CUSTOM_CSS: '',

    // Subcategories Configuration (optional - loaded from admin)
    SUBCATEGORIES: {
        'Food': ['Breakfast', 'Lunch', 'Dinner', 'Snacks', 'Fast Food', 'Restaurants', 'Dining Out', 'Coffee/Tea'],
        'Housing': ['Rent/EMI', 'Property Tax', 'Home Insurance', 'Maintenance Fee'],
        'Utilities': ['Electricity', 'Water', 'Gas', 'Internet', 'Phone/Mobile', 'Cable TV'],
        'Groceries': ['Fresh Produce', 'Packaged Items', 'Dairy', 'Meat/Fish', 'Beverages', 'Household Items'],
        'Healthcare': ['Medicine', 'Doctor Visit', 'Lab Tests', 'Insurance'],
        'Transport': ['Auto', 'Cab', 'Bike Taxi', 'Bus', 'Train', 'Fuel', 'Parking', 'Toll'],
        'Entertainment': ['Movies', 'Gaming', 'Streaming Services', 'Events'],
        'Shopping': ['Clothing', 'Electronics', 'Accessories', 'Home Items'],
        'Maintenance': ['Home Repairs', 'Cleaning Supplies', 'Furniture', 'Appliances', 'Garden'],
        'Family': ['Education', 'Kids Activities', 'School Fees', 'Books', 'Tuition', 'Daycare'],
        'Vehicle': ['Fuel', 'Service/Repair', 'Insurance', 'Registration', 'Accessories'],
        'Debt': ['Lent to Friend', 'Lent to Family', 'Personal Loan Given', 'Business Loan Given', 'Advance Payment'],
        'Loan': ['Borrowed from Friend', 'Borrowed from Family', 'Personal Loan Taken', 'Credit Card Payment', 'EMI Payment'],
        'Investment': ['Mutual Funds', 'Stocks', 'Fixed Deposit', 'Gold', 'Real Estate', 'SIP'],
        'Savings': ['Emergency Fund', 'Retirement', 'Education Fund', 'Vacation Fund', 'General Savings'],
        'Cashback': ['Refund', 'Reward Points', 'Discount', 'Coupon'],
        'Other': ['Miscellaneous', 'Personal Care', 'Pets', 'Charity', 'Bank Fees']
    }
};

// Load admin configuration if available
function loadAdminConfig() {
    try {
        const adminConfig = localStorage.getItem('adminConfig');
        if (!adminConfig) {
            console.log('ℹ️ No saved admin config found, using defaults');
            return;
        }

        const parsed = JSON.parse(adminConfig);
        applyParsedAdminConfig(parsed);

        applyTheme();
        const savedTheme = localStorage.getItem(CONFIG.STORAGE_KEYS.THEME) || CONFIG.DEFAULT_THEME;
        applyThemeMode(savedTheme);
        console.log('✅ Admin config loaded and applied successfully');
    } catch (error) {
        console.error('❌ Error loading admin config:', error);
    }
}

const THEME_MODE_CSS_VARIABLES = [
    'background',
    'surface',
    'text-primary',
    'text-secondary',
    'text-muted',
    'border',
    'shadow'
];

function applyThemeMode(themeMode) {
    const root = document.documentElement;

    if (themeMode === 'dark') {
        THEME_MODE_CSS_VARIABLES.forEach(cssVar => {
            root.style.removeProperty(`--${cssVar}`);
        });
        return;
    }

    const colors = CONFIG.THEME?.COLORS || {};
    THEME_MODE_CSS_VARIABLES.forEach(cssVar => {
        const camelCaseKey = cssVar.replaceAll(/-./g, token => token[1].toUpperCase());
        const value = colors[cssVar] ?? colors[camelCaseKey];
        if (value) {
            root.style.setProperty(`--${cssVar}`, value);
        }
    });
}

function applyParsedAdminConfig(parsed) {
    console.log('📥 Loading saved admin config from localStorage');

    if (parsed.categories && Array.isArray(parsed.categories)) {
        CONFIG.CATEGORIES = [...parsed.categories];
        console.log(`✅ Loaded ${CONFIG.CATEGORIES.length} categories from localStorage (exact match)`);
    }

    if (parsed.subcategories && typeof parsed.subcategories === 'object') {
        CONFIG.SUBCATEGORIES = { ...parsed.subcategories };
        console.log('✅ Loaded subcategories from localStorage (exact match)');
    }

    if (parsed.paymentMethods && Array.isArray(parsed.paymentMethods)) {
        CONFIG.PAYMENT_METHODS = [...parsed.paymentMethods];
        console.log(`✅ Loaded ${CONFIG.PAYMENT_METHODS.length} payment methods from localStorage (exact match)`);
    }

    applyThemeConfig(parsed.theme);

    if (parsed.features && typeof parsed.features === 'object') {
        CONFIG.FEATURES = { ...parsed.features };
    }

    if (parsed.labels && typeof parsed.labels === 'object') {
        CONFIG.LABELS = { ...parsed.labels };
    }

    if (parsed.customCSS && typeof parsed.customCSS === 'string') {
        CONFIG.CUSTOM_CSS = parsed.customCSS;
        applyCustomCSS(parsed.customCSS);
        console.log('✅ Applied custom CSS from localStorage');
    }

    applyStoredAppSettings(parsed.appSettings);
}

function applyThemeConfig(theme) {
    if (!theme || typeof theme !== 'object') return;

    if (theme.colors) {
        CONFIG.THEME.COLORS = { ...theme.colors };
        console.log('✅ Loaded theme colors from localStorage');
    }

    if (theme.uiElements) {
        CONFIG.THEME.UI_ELEMENTS = { ...theme.uiElements };
    }

    if (theme.typography) {
        CONFIG.THEME.TYPOGRAPHY = { ...theme.typography };
    }
}

function applyStoredAppSettings(appSettings) {
    if (!appSettings || typeof appSettings !== 'object') return;

    Object.entries(appSettings).forEach(([settingName, settingValue]) => {
        applyConfigSettingByPath(settingName, settingValue);
    });
    console.log('✅ Applied app settings from localStorage');
}

function applyConfigSettingByPath(settingName, value) {
    if (!settingName || typeof settingName !== 'string') return;

    const normalizedValue = typeof value === 'string' && value.trim() !== '' && !Number.isNaN(Number(value))
        ? Number(value)
        : value;

    const parts = settingName.split('.');
    let target = CONFIG;

    for (let i = 0; i < parts.length - 1; i++) {
        const key = parts[i];
        if (typeof target[key] !== 'object' || target[key] === null) {
            target[key] = {};
        }
        target = target[key];
    }

    const finalKey = parts.at(-1);
    target[finalKey] = normalizedValue;

    if (settingName === 'DEFAULT_BUDGET') {
        CONFIG.BUDGET_DEFAULTS.current = Number(normalizedValue) || CONFIG.BUDGET_DEFAULTS.current;
    }

    if (settingName === 'BUDGET_DEFAULTS.current') {
        CONFIG.DEFAULT_BUDGET = Number(normalizedValue) || CONFIG.DEFAULT_BUDGET;
    }
}

// Apply custom CSS to the page
function applyCustomCSS(css) {
    if (!css) return;
    
    let styleElement = document.getElementById('custom-admin-css');
    if (!styleElement) {
        styleElement = document.createElement('style');
        styleElement.id = 'custom-admin-css';
        document.head.appendChild(styleElement);
    }
    styleElement.textContent = css;
}

// Apply theme colors and styles
function applyTheme() {
    const root = document.documentElement;
    const theme = CONFIG.THEME;
    
    // Apply colors
    if (theme.COLORS) {
        Object.keys(theme.COLORS).forEach(key => {
            const cssVar = key.replaceAll(/([A-Z])/g, '-$1').toLowerCase();
            if (THEME_MODE_CSS_VARIABLES.includes(cssVar)) {
                return;
            }
            root.style.setProperty(`--${cssVar}`, theme.COLORS[key]);
        });
    }
    
    // Apply UI elements
    if (theme.UI_ELEMENTS) {
        Object.keys(theme.UI_ELEMENTS).forEach(key => {
            const cssVar = key.replaceAll(/([A-Z])/g, '-$1').toLowerCase();
            root.style.setProperty(`--${cssVar}`, theme.UI_ELEMENTS[key]);
        });
    }
    
    // Apply typography
    if (theme.TYPOGRAPHY) {
        if (theme.TYPOGRAPHY.fontPrimary) {
            document.body.style.fontFamily = theme.TYPOGRAPHY.fontPrimary;
        }
        if (theme.TYPOGRAPHY.fontSizeBase) {
            root.style.setProperty('--font-size-base', theme.TYPOGRAPHY.fontSizeBase);
        }
    }

    const currentTheme = document.documentElement.dataset.theme || CONFIG.DEFAULT_THEME;
    applyThemeMode(currentTheme);
}

// ============================================
// USAGE TRACKING & SMART ORDERING
// ============================================

/**
 * Get usage statistics from localStorage
 */
function getUsageStats() {
    try {
        const stats = localStorage.getItem('expenseapp_usage_stats');
        if (stats) {
            return JSON.parse(stats);
        }
    } catch (error) {
        console.error('Error loading usage stats:', error);
    }
    return {
        categories: {},
        subcategories: {},
        paymentMethods: {},
        lastUpdated: new Date().toISOString()
    };
}

/**
 * Save usage statistics to localStorage
 */
function saveUsageStats(stats) {
    try {
        stats.lastUpdated = new Date().toISOString();
        localStorage.setItem('expenseapp_usage_stats', JSON.stringify(stats));
    } catch (error) {
        console.error('Error saving usage stats:', error);
    }
}

/**
 * Track usage when an item is used
 */
function trackUsage(type, value, subcategory = null) {
    const stats = getUsageStats();
    
    if (type === 'category' && value) {
        stats.categories[value] = (stats.categories[value] || 0) + 1;
        
        // Track subcategory if provided
        if (subcategory) {
            const subKey = `${value}:${subcategory}`;
            stats.subcategories[subKey] = (stats.subcategories[subKey] || 0) + 1;
        }
    } else if (type === 'payment' && value) {
        stats.paymentMethods[value] = (stats.paymentMethods[value] || 0) + 1;
    }
    
    saveUsageStats(stats);
}

/**
 * Sort array by usage count (most used first)
 */
function sortByUsage(array, usageStats, keepOtherAtEnd = true) {
    const sorted = [...array];
    
    // Separate 'Other' if needed
    let otherItem = null;
    let otherIndex = -1;
    
    if (keepOtherAtEnd) {
        otherIndex = sorted.findIndex(item => item.value === 'Other');
        if (otherIndex !== -1) {
            otherItem = sorted.splice(otherIndex, 1)[0];
        }
    }
    
    // Sort by usage count (descending)
    sorted.sort((a, b) => {
        const usageA = usageStats[a.value] || 0;
        const usageB = usageStats[b.value] || 0;
        
        if (usageA === usageB) {
            // If same usage, maintain alphabetical order
            return a.label.localeCompare(b.label);
        }
        
        return usageB - usageA; // Most used first
    });
    
    // Add 'Other' back at the end
    if (otherItem) {
        sorted.push(otherItem);
    }
    
    return sorted;
}

/**
 * Get sorted categories by usage
 */
function getSortedCategories() {
    const stats = getUsageStats();
    return sortByUsage(CONFIG.CATEGORIES, stats.categories, true);
}

/**
 * Get sorted subcategories for a category
 */
function getSortedSubcategories(category) {
    if (!category || !CONFIG.SUBCATEGORIES[category]) {
        return [];
    }
    
    const stats = getUsageStats();
    const subcategoryStats = {};
    
    // Extract usage stats for this category's subcategories
    Object.keys(stats.subcategories).forEach(key => {
        if (key.startsWith(category + ':')) {
            const subName = key.split(':')[1];
            subcategoryStats[subName] = stats.subcategories[key];
        }
    });
    
    // Convert subcategories to array format and sort
    const subcategoryArray = CONFIG.SUBCATEGORIES[category].map(sub => ({
        value: sub,
        label: sub
    }));
    
    return sortByUsage(subcategoryArray, subcategoryStats, true);
}

/**
 * Get sorted payment methods by usage
 */
function getSortedPaymentMethods() {
    const stats = getUsageStats();
    return sortByUsage(CONFIG.PAYMENT_METHODS, stats.paymentMethods, true);
}

// Initialize on load
loadAdminConfig();

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CONFIG;
}

globalThis.applyThemeMode = applyThemeMode;
