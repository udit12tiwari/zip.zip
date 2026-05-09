/**
 * Admin Manager - Full CRUD operations for ExpenseApp Configuration
 * Manages categories, subcategories, payment methods, and settings
 */

class AdminManager {
    passcode = '1234';
    isAuthenticated = false;
    currentTab = 'overview';

    constructor() {
        this.config = this.loadConfig();
        this.saveConfig(); // Auto-save merged config to update localStorage with latest defaults
        this.init();
    }

    init() {
        // Load saved passcode
        const savedPasscode = localStorage.getItem('adminPasscode');
        if (savedPasscode) {
            this.passcode = savedPasscode;
        }

        // Check if already authenticated (session)
        const session = sessionStorage.getItem('adminAuthenticated');
        if (session === 'true') {
            this.authenticateSuccess();
        } else {
            this.setupPasscodeInput();
        }

        this.setupGlobalMenuHandlers();
    }

    setupGlobalMenuHandlers() {
        document.addEventListener('click', (event) => {
            const dropdown = document.getElementById('adminMoreMenu');
            const button = document.getElementById('adminMoreButton');
            if (!dropdown || !button || !dropdown.classList.contains('active')) return;

            const clickedInsideDropdown = dropdown.contains(event.target);
            const clickedButton = button.contains(event.target);
            if (!clickedInsideDropdown && !clickedButton) {
                this.closeMoreMenu();
            }
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape') {
                this.closeMoreMenu();
            }
        });

        window.addEventListener('resize', () => {
            const dropdown = document.getElementById('adminMoreMenu');
            if (dropdown?.classList.contains('active')) {
                this.positionMoreMenu();
            }
        });
    }

    // === PASSCODE & AUTHENTICATION ===
    
    setupPasscodeInput() {
        const inputs = document.querySelectorAll('.passcode-digit');
        inputs.forEach((input, index) => {
            input.addEventListener('input', (e) => this.handlePasscodeInput(e, index));
            input.addEventListener('keydown', (e) => this.handlePasscodeKeydown(e, index));
            input.addEventListener('paste', (e) => this.handlePasscodePaste(e));
        });
    }

    handlePasscodeInput(e, index) {
        const input = e.target;
        const value = input.value;

        if (!/^\d*$/.test(value)) {
            input.value = '';
            return;
        }

        if (value) {
            input.classList.add('filled');
            if (index < 3) {
                document.querySelectorAll('.passcode-digit')[index + 1].focus();
            }
        } else {
            input.classList.remove('filled');
        }

        this.checkPasscode();
    }

    handlePasscodeKeydown(e, index) {
        if (e.key === 'Backspace' && !e.target.value && index > 0) {
            const prevInput = document.querySelectorAll('.passcode-digit')[index - 1];
            prevInput.focus();
            prevInput.value = '';
            prevInput.classList.remove('filled');
        }
        if (e.key === 'Enter') {
            this.checkPasscode();
        }
    }

    handlePasscodePaste(e) {
        e.preventDefault();
        const pasteData = e.clipboardData.getData('text').trim();
        if (/^\d{4}$/.test(pasteData)) {
            const inputs = document.querySelectorAll('.passcode-digit');
            pasteData.split('').forEach((digit, index) => {
                inputs[index].value = digit;
                inputs[index].classList.add('filled');
            });
            this.checkPasscode();
        }
    }

    checkPasscode() {
        const inputs = document.querySelectorAll('.passcode-digit');
        const enteredPasscode = Array.from(inputs).map(input => input.value).join('');

        if (enteredPasscode.length === 4) {
            if (enteredPasscode === this.passcode) {
                this.showStatus('success', 'Access Granted! 🎉');
                setTimeout(() => {
                    this.authenticateSuccess();
                }, 500);
            } else {
                this.showStatus('error', 'Invalid passcode. Try again.');
                this.shakeInputs();
                setTimeout(() => {
                    this.clearPasscode();
                }, 1000);
            }
        }
    }

    showStatus(type, message) {
        const status = document.getElementById('passcodeStatus');
        if (status) {
            status.className = `passcode-status ${type}`;
            status.textContent = message;
        }
    }

    shakeInputs() {
        document.querySelectorAll('.passcode-digit').forEach(input => {
            input.style.animation = 'shake 0.5s';
            setTimeout(() => {
                input.style.animation = '';
            }, 500);
        });
    }

    clearPasscode() {
        const status = document.getElementById('passcodeStatus');
        if (status) {
            status.style.display = 'none';
        }
        document.querySelectorAll('.passcode-digit').forEach(input => {
            input.value = '';
            input.classList.remove('filled');
        });
        document.querySelector('.passcode-digit')?.focus();
    }

    authenticateSuccess() {
        this.isAuthenticated = true;
        sessionStorage.setItem('adminAuthenticated', 'true');
        
        const lockScreen = document.getElementById('passcodeLock');
        const adminContent = document.getElementById('adminContent');
        
        if (lockScreen) lockScreen.style.display = 'none';
        if (adminContent) adminContent.style.display = 'flex';
        
        this.renderAll();
        this.applyAdminNavigationIntent();
    }

    applyAdminNavigationIntent() {
        const hash = globalThis.location.hash || '';
        const hashTab = hash.startsWith('#tab-') ? hash.replace('#tab-', '') : '';
        if (hashTab) {
            this.switchTab(hashTab);
            return;
        }

        const intent = sessionStorage.getItem('customBudgetAdminIntent');
        if (intent) {
            this.switchTab(intent);
            sessionStorage.removeItem('customBudgetAdminIntent');
            return;
        }

        // Default to custom-budgets tab on first load
        this.switchTab('custom-budgets');
    }

    logout() {
        this.isAuthenticated = false;
        sessionStorage.removeItem('adminAuthenticated');
        globalThis.location.reload();
    }

    changePasscode() {
        const newPasscode = prompt('Enter new 4-digit passcode:', this.passcode);
        
        if (newPasscode) {
            if (/^\d{4}$/.test(newPasscode)) {
                this.passcode = newPasscode;
                localStorage.setItem('adminPasscode', newPasscode);
                Utils.showToast('✅ Passcode updated successfully!', 'success');
            } else {
                Utils.showToast('❌ Passcode must be exactly 4 digits.', 'error');
            }
        }
    }

    // === CONFIGURATION MANAGEMENT ===
    
    loadConfig() {
        const savedConfig = localStorage.getItem('adminConfig');
        const storedCustomBudgets = this.getStoredCustomDurationBudgets();
        
        // Always use current CONFIG as base (ensures new defaults are included)
        const defaultConfig = {
            categories: CONFIG.CATEGORIES,
            subcategories: CONFIG.SUBCATEGORIES || {},
            paymentMethods: CONFIG.PAYMENT_METHODS,
            customDurationBudgets: storedCustomBudgets
        };
        
        if (savedConfig) {
            try {
                const parsed = JSON.parse(savedConfig);
                
                // Merge saved config with defaults
                // This preserves user customizations while adding any new defaults
                return {
                    categories: this.mergeCategories(defaultConfig.categories, parsed.categories || []),
                    subcategories: this.mergeSubcategories(defaultConfig.subcategories, parsed.subcategories || {}),
                    paymentMethods: this.mergePaymentMethods(defaultConfig.paymentMethods, parsed.paymentMethods || []),
                    customDurationBudgets: Array.isArray(parsed.customDurationBudgets)
                        ? parsed.customDurationBudgets
                        : storedCustomBudgets
                };
            } catch (error) {
                console.error('Error parsing saved config, using defaults:', error);
                return defaultConfig;
            }
        }
        
        return defaultConfig;
    }

    getStoredCustomDurationBudgets() {
        try {
            const raw = localStorage.getItem(CONFIG.STORAGE_KEYS.CUSTOM_DURATION_BUDGETS);
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }
    
    // Merge categories: Add new defaults, keep existing customizations
    mergeCategories(defaultCategories, savedCategories) {
        const merged = [...defaultCategories];
        
        // Replace with saved versions if they exist (preserves customizations)
        savedCategories.forEach(saved => {
            const index = merged.findIndex(cat => cat.value === saved.value);
            if (index !== -1) {
                merged[index] = saved; // Use saved version (user customization)
            }
        });
        
        return merged;
    }
    
    // Merge subcategories: Add new defaults, keep existing customizations
    mergeSubcategories(defaultSubcategories, savedSubcategories) {
        const merged = { ...defaultSubcategories };
        
        // Override with saved versions (preserves customizations)
        Object.keys(savedSubcategories).forEach(category => {
            merged[category] = savedSubcategories[category];
        });
        
        return merged;
    }
    
    // Merge payment methods: Add new defaults, keep existing customizations  
    mergePaymentMethods(defaultMethods, savedMethods) {
        const merged = [...defaultMethods];
        
        // Replace with saved versions if they exist (preserves customizations)
        savedMethods.forEach(saved => {
            const index = merged.findIndex(method => method.value === saved.value);
            if (index !== -1) {
                merged[index] = saved; // Use saved version (user customization)
            }
        });
        
        return merged;
    }

    saveConfig() {
        // Add lastModified timestamp for sync detection
        this.config.lastModified = new Date().toISOString();
        
        // Save to localStorage
        const configToSave = JSON.stringify(this.config);
        localStorage.setItem('adminConfig', configToSave);
        localStorage.setItem(
            CONFIG.STORAGE_KEYS.CUSTOM_DURATION_BUDGETS,
            JSON.stringify(this.config.customDurationBudgets || [])
        );
        
        // Verify save was successful
        const verification = localStorage.getItem('adminConfig');
        if (verification === configToSave) {
            console.log('✅ Config saved to localStorage successfully');
        } else {
            console.error('❌ Config save verification failed!');
            Utils.showToast('⚠️ Warning: Settings may not persist on refresh', 'warning');
            return;
        }
        
        // Sync with main app CONFIG
        this.syncWithMainApp();
        
        // Broadcast config change to all pages
        if (globalThis.ConfigSync) {
            ConfigSync.broadcastConfigChange('admin-save');
        }
    }

    syncWithMainApp() {
        // Update the main CONFIG object
        if (globalThis.CONFIG) {
            CONFIG.CATEGORIES = this.config.categories;
            CONFIG.SUBCATEGORIES = this.config.subcategories;
            CONFIG.PAYMENT_METHODS = this.config.paymentMethods;
            
            // Also save to appConfig for backward compatibility
            localStorage.setItem('appConfig', JSON.stringify({
                CATEGORIES: CONFIG.CATEGORIES,
                SUBCATEGORIES: CONFIG.SUBCATEGORIES,
                PAYMENT_METHODS: CONFIG.PAYMENT_METHODS,
                CUSTOM_DURATION_BUDGETS: this.config.customDurationBudgets || []
            }));
            
            console.log('✅ Config synced with main app');
        }
        Utils.showToast('✅ Configuration saved & synced', 'success');
    }

    // === TAB MANAGEMENT ===
    
    switchTab(tabName) {
        // Update tab buttons (both in navbar and dropdown)
        document.querySelectorAll('.admin-tab-btn, .dropdown-item').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === tabName);
        });

        // Update tab content
        document.querySelectorAll('.admin-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        document.getElementById(`tab-${tabName}`)?.classList.add('active');

        // Close mobile menu and dropdown if open
        this.closeMobileMenu();
        this.closeMoreMenu();

        this.currentTab = tabName;
        this.renderCurrentTab();
    }

    toggleMobileMenu() {
        const navbar = document.querySelector('.admin-tabs-navbar');
        navbar?.classList.toggle('mobile-open');
    }

    closeMobileMenu() {
        const navbar = document.querySelector('.admin-tabs-navbar');
        navbar?.classList.remove('mobile-open');
    }

    toggleMoreMenu() {
        const dropdown = document.getElementById('adminMoreMenu');
        const button = document.getElementById('adminMoreButton');
        if (!dropdown || !button) return;

        const willOpen = !dropdown.classList.contains('active');
        dropdown.classList.toggle('active');
        button.setAttribute('aria-expanded', willOpen ? 'true' : 'false');

        if (willOpen) {
            this.positionMoreMenu();
        }
    }

    closeMoreMenu() {
        const dropdown = document.getElementById('adminMoreMenu');
        const button = document.getElementById('adminMoreButton');
        dropdown?.classList.remove('active');
        button?.setAttribute('aria-expanded', 'false');
    }

    positionMoreMenu() {
        const dropdown = document.getElementById('adminMoreMenu');
        const button = document.getElementById('adminMoreButton');
        if (!dropdown || !button) return;

        const rect = button.getBoundingClientRect();
        const viewportWidth = window.innerWidth;
        const menuWidth = Math.max(dropdown.offsetWidth, 220);
        const left = Math.max(8, Math.min(rect.right - menuWidth, viewportWidth - menuWidth - 8));

        dropdown.style.top = `${Math.round(rect.bottom + 8)}px`;
        dropdown.style.left = `${Math.round(left)}px`;
    }

    renderAll() {
        this.updateOverviewStats();
        this.renderCategories();
        this.renderSubcategories();
        this.renderPaymentMethods();
        this.renderCustomBudgets();
    }

    renderCurrentTab() {
        switch(this.currentTab) {
            case 'overview':
                this.updateOverviewStats();
                break;
            case 'categories':
                this.renderCategories();
                break;
            case 'subcategories':
                this.renderSubcategories();
                break;
            case 'payments':
                this.renderPaymentMethods();
                break;
            case 'custom-budgets':
                this.renderCustomBudgets();
                this.resetCustomBudgetInlineForm();
                break;
            case 'file-manager':
                this.renderFileList();
                break;
        }
    }

    updateOverviewStats() {
        const totalCat = this.config.categories.length;
        const totalSubcat = Object.values(this.config.subcategories).reduce((sum, arr) => sum + arr.length, 0);
        const totalPay = this.config.paymentMethods.length;

        document.getElementById('totalCategories').textContent = totalCat;
        document.getElementById('totalSubcategories').textContent = totalSubcat;
        document.getElementById('totalPayments').textContent = totalPay;
    }

    // === CATEGORIES CRUD ===
    
    renderCategories() {
        const tbody = document.getElementById('categoriesTableBody');
        if (!tbody) return;

        tbody.innerHTML = this.config.categories.map(cat => `
            <tr>
                <td><i class="${cat.icon}"></i></td>
                <td><strong>${cat.value}</strong></td>
                <td>${cat.label}</td>
                <td><span class="color-badge" style="background: ${cat.color};"></span></td>
                <td>
                    <div class="table-actions">
                        <button class="btn-sm btn-edit" onclick="adminManager.editCategory('${cat.value}')">
                            <i class="fas fa-edit"></i> Edit
                        </button>
                        <button class="btn-sm btn-delete" onclick="adminManager.deleteCategory('${cat.value}')">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    showAddCategoryModal() {
        document.getElementById('categoryModalTitle').textContent = 'Add Category';
        document.getElementById('categoryId').value = '';
        document.getElementById('categoryValue').value = '';
        document.getElementById('categoryLabel').value = '';
        document.getElementById('categoryIcon').value = '';
        document.getElementById('categoryColor').value = '#667eea';
        document.getElementById('categoryModal').classList.add('active');
    }

    editCategory(value) {
        const category = this.config.categories.find(c => c.value === value);
        if (!category) return;

        document.getElementById('categoryModalTitle').textContent = 'Edit Category';
        document.getElementById('categoryId').value = value;
        document.getElementById('categoryValue').value = category.value;
        document.getElementById('categoryLabel').value = category.label;
        document.getElementById('categoryIcon').value = category.icon;
        document.getElementById('categoryColor').value = category.color;
        document.getElementById('categoryModal').classList.add('active');
    }

    saveCategory() {
        const id = document.getElementById('categoryId').value;
        const value = document.getElementById('categoryValue').value.trim();
        const label = document.getElementById('categoryLabel').value.trim();
        const icon = document.getElementById('categoryIcon').value.trim();
        const color = document.getElementById('categoryColor').value;

        if (!value || !label || !icon) {
            Utils.showToast('Please fill all required fields', 'error');
            return;
        }

        if (id) {
            // Update existing
            const index = this.config.categories.findIndex(c => c.value === id);
            if (index !== -1) {
                this.config.categories[index] = { value, label, icon, color };
            }
        } else {
            // Add new
            this.config.categories.push({ value, label, icon, color });
        }

        this.saveConfig();
        this.closeCategoryModal();
        this.renderCategories();
        Utils.showToast(`Category ${id ? 'updated' : 'added'} successfully`, 'success');
    }

    deleteCategory(value) {
        if (!confirm(`Delete category "${value}"? This will also remove its subcategories.`)) return;

        this.config.categories = this.config.categories.filter(c => c.value !== value);
        delete this.config.subcategories[value];
        this.saveConfig();
        this.renderCategories();
        Utils.showToast('Category deleted successfully', 'success');
    }

    closeCategoryModal() {
        document.getElementById('categoryModal').classList.remove('active');
    }

    // === SUBCATEGORIES CRUD ===
    
    renderSubcategories() {
        const tbody = document.getElementById('subcategoriesTableBody');
        if (!tbody) return;

        tbody.innerHTML = Object.entries(this.config.subcategories).map(([parent, subs]) => `
            <tr>
                <td><strong>${parent}</strong></td>
                <td>${subs.join(', ')}</td>
                <td><span class="color-badge" style="background: #667eea; color: white; padding: 4px 12px; border-radius: 12px; font-weight: 600;">${subs.length}</span></td>
                <td>
                    <div class="table-actions">
                        <button class="btn-sm btn-edit" onclick="adminManager.editSubcategory('${parent}')">
                            <i class="fas fa-edit"></i> Edit
                        </button>
                        <button class="btn-sm btn-delete" onclick="adminManager.deleteSubcategory('${parent}')">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    showAddSubcategoryModal() {
        document.getElementById('subcategoryModalTitle').textContent = 'Add Subcategories';
        document.getElementById('subcategoryOldParent').value = '';
        document.getElementById('subcategoryValues').value = '';
        
        // Populate parent dropdown
        const select = document.getElementById('subcategoryParent');
        select.innerHTML = this.config.categories.map(cat => 
            `<option value="${cat.value}">${cat.label}</option>`
        ).join('');
        
        document.getElementById('subcategoryModal').classList.add('active');
    }

    editSubcategory(parent) {
        document.getElementById('subcategoryModalTitle').textContent = 'Edit Subcategories';
        document.getElementById('subcategoryOldParent').value = parent;
        
        const select = document.getElementById('subcategoryParent');
        select.innerHTML = this.config.categories.map(cat => 
            `<option value="${cat.value}" ${cat.value === parent ? 'selected' : ''}>${cat.label}</option>`
        ).join('');
        
        const subs = this.config.subcategories[parent] || [];
        document.getElementById('subcategoryValues').value = subs.join('\n');
        
        document.getElementById('subcategoryModal').classList.add('active');
    }

    saveSubcategory() {
        const oldParent = document.getElementById('subcategoryOldParent').value;
        const parent = document.getElementById('subcategoryParent').value;
        const values = document.getElementById('subcategoryValues').value
            .split('\n')
            .map(v => v.trim())
            .filter(Boolean);

        if (!parent || values.length === 0) {
            Utils.showToast('Please fill all required fields', 'error');
            return;
        }

        // Remove old parent if changed
        if (oldParent && oldParent !== parent) {
            delete this.config.subcategories[oldParent];
        }

        this.config.subcategories[parent] = values;
        this.saveConfig();
        this.closeSubcategoryModal();
        this.renderSubcategories();
        Utils.showToast('Subcategories saved successfully', 'success');
    }

    deleteSubcategory(parent) {
        if (!confirm(`Delete all subcategories for "${parent}"?`)) return;

        delete this.config.subcategories[parent];
        this.saveConfig();
        this.renderSubcategories();
        Utils.showToast('Subcategories deleted successfully', 'success');
    }

    closeSubcategoryModal() {
        document.getElementById('subcategoryModal').classList.remove('active');
    }

    // === PAYMENT METHODS CRUD ===
    
    renderPaymentMethods() {
        const tbody = document.getElementById('paymentsTableBody');
        if (!tbody) return;

        tbody.innerHTML = this.config.paymentMethods.map(pm => `
            <tr>
                <td><i class="${pm.icon}"></i></td>
                <td><strong>${pm.value}</strong></td>
                <td>${pm.label}</td>
                <td>
                    <div class="table-actions">
                        <button class="btn-sm btn-edit" onclick="adminManager.editPayment('${pm.value}')">
                            <i class="fas fa-edit"></i> Edit
                        </button>
                        <button class="btn-sm btn-delete" onclick="adminManager.deletePayment('${pm.value}')">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    showAddPaymentModal() {
        document.getElementById('paymentModalTitle').textContent = 'Add Payment Method';
        document.getElementById('paymentId').value = '';
        document.getElementById('paymentValue').value = '';
        document.getElementById('paymentLabel').value = '';
        document.getElementById('paymentIcon').value = '';
        document.getElementById('paymentModal').classList.add('active');
    }

    editPayment(value) {
        const payment = this.config.paymentMethods.find(p => p.value === value);
        if (!payment) return;

        document.getElementById('paymentModalTitle').textContent = 'Edit Payment Method';
        document.getElementById('paymentId').value = value;
        document.getElementById('paymentValue').value = payment.value;
        document.getElementById('paymentLabel').value = payment.label;
        document.getElementById('paymentIcon').value = payment.icon;
        document.getElementById('paymentModal').classList.add('active');
    }

    savePayment() {
        const id = document.getElementById('paymentId').value;
        const value = document.getElementById('paymentValue').value.trim();
        const label = document.getElementById('paymentLabel').value.trim();
        const icon = document.getElementById('paymentIcon').value.trim();

        if (!value || !label || !icon) {
            Utils.showToast('Please fill all required fields', 'error');
            return;
        }

        if (id) {
            // Update existing
            const index = this.config.paymentMethods.findIndex(p => p.value === id);
            if (index !== -1) {
                this.config.paymentMethods[index] = { value, label, icon };
            }
        } else {
            // Add new
            this.config.paymentMethods.push({ value, label, icon });
        }

        this.saveConfig();
        this.closePaymentModal();
        this.renderPaymentMethods();
        Utils.showToast(`Payment method ${id ? 'updated' : 'added'} successfully`, 'success');
    }

    deletePayment(value) {
        if (!confirm(`Delete payment method "${value}"?`)) return;

        this.config.paymentMethods = this.config.paymentMethods.filter(p => p.value !== value);
        this.saveConfig();
        this.renderPaymentMethods();
        Utils.showToast('Payment method deleted successfully', 'success');
    }

    closePaymentModal() {
        document.getElementById('paymentModal').classList.remove('active');
    }

    // === CUSTOM DURATION BUDGETS (INLINE) ===

    onCustomBudgetModeChange() {
        const mode = document.getElementById('customBudgetMode')?.value || 'date-range';
        const endWrap = document.getElementById('customBudgetEndDateWrap');
        const daysWrap = document.getElementById('customBudgetDaysWrap');

        if (!endWrap || !daysWrap) return;

        if (mode === 'fixed-days') {
            endWrap.style.display = 'none';
            daysWrap.style.display = 'block';
        } else {
            endWrap.style.display = 'block';
            daysWrap.style.display = 'none';
        }
    }

    resetCustomBudgetInlineForm() {
        const editId = document.getElementById('customBudgetEditId');
        const name = document.getElementById('customBudgetName');
        const mode = document.getElementById('customBudgetMode');
        const startDate = document.getElementById('customBudgetStartDate');
        const endDate = document.getElementById('customBudgetEndDate');
        const days = document.getElementById('customBudgetDays');
        const amount = document.getElementById('customBudgetAmount');

        if (editId) editId.value = '';
        if (name) name.value = '';
        if (mode) mode.value = 'date-range';

        const today = new Date();
        const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
        const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);

        const toDateInput = (d) => d.toISOString().split('T')[0];
        if (startDate) startDate.value = toDateInput(monthStart);
        if (endDate) endDate.value = toDateInput(monthEnd);
        if (days) days.value = '30';
        if (amount) amount.value = '';

        this.onCustomBudgetModeChange();
    }

    getCustomBudgetRowStatus(item, todayKey) {
        if (todayKey < item.startDate) return 'upcoming';
        if (todayKey > item.endDate) return 'completed';
        return 'active';
    }

    toDateKey(input) {
        if (!input) return null;
        if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input)) return input;
        const parsed = new Date(input);
        if (Number.isNaN(parsed.getTime())) return null;
        return parsed.toISOString().split('T')[0];
    }

    getDefaultCustomBudgetName(startDateKey) {
        const parsed = new Date(`${startDateKey}T00:00:00`);
        if (Number.isNaN(parsed.getTime())) return 'Custom Budget';
        return `${parsed.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })} Budget`;
    }

    resolveCustomBudgetDates(payload) {
        const mode = payload.mode === 'fixed-days' ? 'fixed-days' : 'date-range';
        const startDate = this.toDateKey(payload.startDate);
        if (!startDate) {
            return { error: 'Start date is required' };
        }

        if (mode === 'fixed-days') {
            const days = Number(payload.days);
            if (Number.isNaN(days) || days <= 0) {
                return { error: 'Days must be greater than 0 for fixed duration' };
            }

            const start = new Date(`${startDate}T00:00:00`);
            const end = new Date(start);
            end.setDate(end.getDate() + Math.floor(days) - 1);
            return {
                mode,
                startDate,
                endDate: end.toISOString().split('T')[0],
                days: Math.floor(days)
            };
        }

        const endDate = this.toDateKey(payload.endDate);
        if (!endDate) {
            return { error: 'End date is required' };
        }
        if (startDate > endDate) {
            return { error: 'End date must be on or after start date' };
        }

        const start = new Date(`${startDate}T00:00:00`);
        const end = new Date(`${endDate}T00:00:00`);
        const days = Math.floor((end - start) / 86400000) + 1;
        return { mode, startDate, endDate, days };
    }

    findOverlappingCustomBudget(startDate, endDate, excludeId = null) {
        const list = Array.isArray(this.config.customDurationBudgets) ? this.config.customDurationBudgets : [];
        return list.find(item => {
            if (excludeId != null && Number(item.id) === Number(excludeId)) return false;
            return startDate <= item.endDate && endDate >= item.startDate;
        }) || null;
    }

    getAllExpensesFromStorage() {
        try {
            const raw = localStorage.getItem(CONFIG.STORAGE_KEYS.EXPENSES);
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }

    getCustomBudgetSpent(item) {
        const expenses = this.getAllExpensesFromStorage();
        const inRange = expenses.filter(expense => {
            const date = this.toDateKey(expense.date);
            if (!date) return false;
            return date >= item.startDate && date <= item.endDate;
        });
        return Utils.calculateTotal(inRange);
    }

    renderCustomBudgets() {
        const tbody = document.getElementById('customBudgetsTableBody');
        if (!tbody) return;

        const filter = document.getElementById('customBudgetStatusFilter')?.value || 'all';
        const budgets = Array.isArray(this.config.customDurationBudgets) ? [...this.config.customDurationBudgets] : [];
        budgets.sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)));

        const todayKey = new Date().toISOString().split('T')[0];
        const filtered = budgets.filter(item => {
            const status = this.getCustomBudgetRowStatus(item, todayKey);
            return filter === 'all' ? true : status === filter;
        });

        if (filtered.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" style="text-align:center; padding:1rem; color: var(--text-muted);">
                        No custom budgets found for selected filter.
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = filtered.map(item => {
            const amount = Number(item.amount) || 0;
            const status = this.getCustomBudgetRowStatus(item, todayKey);

            const spent = this.getCustomBudgetSpent(item);
            const rawRemaining = amount - spent;
            const remaining = Math.abs(rawRemaining) < 0.005 ? 0 : rawRemaining;

            const statusClass = `status-pill status-pill-${status}`;
            const statusLabel = status.charAt(0).toUpperCase() + status.slice(1);

            return `
                <tr>
                    <td><strong>${item.name || 'Custom Budget'}</strong></td>
                    <td>${item.mode === 'fixed-days' ? 'Fixed Days' : 'Date Range'}</td>
                    <td>${item.startDate} → ${item.endDate}</td>
                    <td>${Utils.formatCurrency(amount)}</td>
                    <td>${Utils.formatCurrency(spent)}</td>
                    <td class="${remaining < 0 ? 'money-negative' : ''}">${remaining < 0 ? `- ${Utils.formatCurrency(Math.abs(remaining))}` : Utils.formatCurrency(remaining)}</td>
                    <td><span class="${statusClass}">${statusLabel}</span></td>
                    <td>
                        <div class="table-actions">
                            <button class="btn-sm btn-edit" onclick="adminManager.editCustomBudgetInline(${item.id})">
                                <i class="fas fa-edit"></i> Edit
                            </button>
                            <button class="btn-sm btn-delete" onclick="adminManager.deleteCustomBudgetInline(${item.id})">
                                <i class="fas fa-trash"></i> Delete
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    buildCustomBudgetPayloadFromInlineForm() {
        return {
            name: document.getElementById('customBudgetName')?.value || '',
            mode: document.getElementById('customBudgetMode')?.value || 'date-range',
            startDate: document.getElementById('customBudgetStartDate')?.value || '',
            endDate: document.getElementById('customBudgetEndDate')?.value || '',
            days: document.getElementById('customBudgetDays')?.value || '',
            amount: document.getElementById('customBudgetAmount')?.value || ''
        };
    }

    saveCustomBudgetInline() {
        const editId = document.getElementById('customBudgetEditId')?.value;
        const payload = this.buildCustomBudgetPayloadFromInlineForm();

        const amount = Number(payload.amount);
        if (Number.isNaN(amount) || amount <= 0) {
            Utils.showToast('Budget amount must be greater than 0', 'error');
            return;
        }

        const resolved = this.resolveCustomBudgetDates(payload);
        if (resolved.error) {
            Utils.showToast(resolved.error, 'error');
            return;
        }

        const overlap = this.findOverlappingCustomBudget(resolved.startDate, resolved.endDate, editId ? Number(editId) : null);
        if (overlap) {
            Utils.showToast(`Overlaps with existing budget: ${overlap.name || 'Unnamed'}`, 'error');
            return;
        }

        if (!Array.isArray(this.config.customDurationBudgets)) {
            this.config.customDurationBudgets = [];
        }

        if (editId) {
            const idx = this.config.customDurationBudgets.findIndex(item => Number(item.id) === Number(editId));
            if (idx === -1) {
                Utils.showToast('Custom budget not found', 'error');
                return;
            }
            const existing = this.config.customDurationBudgets[idx];
            this.config.customDurationBudgets[idx] = {
                ...existing,
                name: (payload.name || '').trim() || this.getDefaultCustomBudgetName(resolved.startDate),
                mode: resolved.mode,
                startDate: resolved.startDate,
                endDate: resolved.endDate,
                days: resolved.days,
                amount,
                updatedAt: new Date().toISOString()
            };
        } else {
            this.config.customDurationBudgets.push({
                id: Date.now(),
                name: (payload.name || '').trim() || this.getDefaultCustomBudgetName(resolved.startDate),
                mode: resolved.mode,
                startDate: resolved.startDate,
                endDate: resolved.endDate,
                days: resolved.days,
                amount,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            });
        }

        this.config.customDurationBudgets.sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)));
        this.saveConfig();
        this.renderCustomBudgets();
        this.resetCustomBudgetInlineForm();

        Utils.showToast(`Custom budget ${editId ? 'updated' : 'created'} successfully`, 'success');
    }

    editCustomBudgetInline(id) {
        const targetId = Number(id);
        const item = (this.config.customDurationBudgets || []).find(b => Number(b.id) === targetId);
        if (!item) {
            Utils.showToast('Custom budget not found', 'error');
            return;
        }

        document.getElementById('customBudgetEditId').value = String(item.id);
        document.getElementById('customBudgetName').value = item.name || '';
        document.getElementById('customBudgetMode').value = item.mode || 'date-range';
        document.getElementById('customBudgetStartDate').value = item.startDate || '';
        document.getElementById('customBudgetEndDate').value = item.endDate || '';
        document.getElementById('customBudgetDays').value = item.days || '';
        document.getElementById('customBudgetAmount').value = item.amount || '';
        this.onCustomBudgetModeChange();

        const formTop = document.getElementById('customBudgetName');
        if (formTop) formTop.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    deleteCustomBudgetInline(id) {
        const targetId = Number(id);
        const item = (this.config.customDurationBudgets || []).find(b => Number(b.id) === targetId);
        const label = item?.name || 'this custom budget';

        if (!confirm(`Delete ${label}?`)) return;

        this.config.customDurationBudgets = (this.config.customDurationBudgets || [])
            .filter(b => Number(b.id) !== targetId);
        this.saveConfig();
        this.renderCustomBudgets();
        this.resetCustomBudgetInlineForm();
        Utils.showToast('Custom budget deleted successfully', 'success');
    }

    // === SETTINGS ===
    
    resetToDefaults() {
        if (!confirm('Reset all configuration to defaults? This cannot be undone.')) return;

        this.config = {
            categories: CONFIG.CATEGORIES,
            subcategories: CONFIG.SUBCATEGORIES || {},
            paymentMethods: CONFIG.PAYMENT_METHODS,
            customDurationBudgets: []
        };
        localStorage.removeItem(CONFIG.STORAGE_KEYS.CUSTOM_DURATION_BUDGETS);
        this.saveConfig();
        this.renderAll();
        Utils.showToast('✅ Configuration reset to defaults', 'success');
    }

    clearAllAppData() {
        const firstConfirm = confirm(
            'WARNING: This will permanently delete all expense records and budget data.\n\n' +
            'This action cannot be undone. Do you want to continue?'
        );
        if (!firstConfirm) return;

        const secondConfirm = confirm(
            'Final confirmation:\n\n' +
            'Delete:\n' +
            '- expenseapp_expenses\n' +
            '- expenseapp_budget\n' +
            '- expenseapp_custom_duration_budgets\n' +
            '- expenseapp_last_backup\n\n' +
            'Proceed?'
        );
        if (!secondConfirm) return;

        try {
            localStorage.removeItem(CONFIG.STORAGE_KEYS.EXPENSES);
            localStorage.removeItem(CONFIG.STORAGE_KEYS.BUDGET);
            localStorage.removeItem(CONFIG.STORAGE_KEYS.CUSTOM_DURATION_BUDGETS);
            localStorage.removeItem(CONFIG.STORAGE_KEYS.LAST_BACKUP);
            this.config.customDurationBudgets = [];

            Utils.showToast('All app expense data cleared successfully', 'success');
            this.renderAll();
        } catch (error) {
            console.error('Error clearing app data:', error);
            Utils.showToast('Error clearing app data', 'error');
        }
    }

    // === EXPORT / IMPORT CONFIGURATION ===
    
    /**
     * Export all admin settings including data and appearance
     */
    exportAllSettings() {
        // Gather all settings
        const exportData = {
            version: '1.0.0',
            timestamp: new Date().toISOString(),
            appName: 'ExpenseApp',
            data: {
                categories: this.config.categories,
                subcategories: this.config.subcategories,
                paymentMethods: this.config.paymentMethods,
                customDurationBudgets: this.config.customDurationBudgets || []
            },
            appearance: {
                theme: this.config.theme || null,
                customCSS: this.config.customCSS || null,
                uiSettings: this.config.uiSettings || null
            },
            settings: {
                passcode: this.passcode,
                lastModified: new Date().toISOString()
            }
        };

        // Create JSON blob
        const dataStr = JSON.stringify(exportData, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        
        // Create download link
        const link = document.createElement('a');
        link.href = url;
        const filename = `expenseapp-settings-${new Date().toISOString().split('T')[0]}.json`;
        link.download = filename;
        link.click();
        
        // Cleanup
        URL.revokeObjectURL(url);
        
        Utils.showToast('✅ All settings exported successfully!', 'success');
        
        // Show export details
        setTimeout(() => {
            const stats = [
                `Categories: ${exportData.data.categories.length}`,
                `Subcategories: ${Object.keys(exportData.data.subcategories).length}`,
                `Payment Methods: ${exportData.data.paymentMethods.length}`,
                `Theme: ${exportData.appearance.theme ? 'Yes' : 'No'}`,
                `Custom CSS: ${exportData.appearance.customCSS ? 'Yes' : 'No'}`
            ];
            console.log('📦 Export Summary:', stats.join(', '));
        }, 100);
    }

    /**
     * Import all admin settings from JSON
     */
    async importAllSettings(input) {
        const file = input.files[0];
        if (!file) return;

        // Show loading toast
        Utils.showToast('📥 Importing settings...', 'info');

        try {
            const fileContent = await file.text();
            const imported = JSON.parse(fileContent);

            if (!this.isValidSettingsImport(imported)) {
                Utils.showToast('❌ Invalid settings file format', 'error');
                return;
            }

            if (!this.confirmSettingsImport(imported)) {
                Utils.showToast('Import cancelled', 'info');
                return;
            }

            this.backupCurrentConfig();
            this.applyImportedData(imported);
            this.applyImportedAppearance(imported);
            this.applyImportedPasscode(imported);

            this.saveConfig();
            this.verifyImportPersistence();
            this.syncImportedConfig();
            this.renderAll();

            Utils.showToast('✅ Settings imported and synced across all pages!', 'success');
            this.showImportSummary(imported);
        } catch (error) {
            console.error('Import error:', error);
            Utils.showToast('❌ Error importing settings. File may be corrupted.', 'error');
        } finally {
            input.value = ''; // Reset file input
        }
    }

    isValidSettingsImport(imported) {
        return Boolean(imported?.version && imported?.data);
    }

    confirmSettingsImport(imported) {
        const confirmMsg = `Import settings from ${imported.timestamp || 'unknown date'}?\n\nThis will replace:\n- ${imported.data.categories?.length || 0} categories\n- ${Object.keys(imported.data.subcategories || {}).length} subcategory groups\n- ${imported.data.paymentMethods?.length || 0} payment methods\n- ${imported.data.customDurationBudgets?.length || 0} custom duration budgets\n- Theme and appearance settings`;
        return confirm(confirmMsg);
    }

    backupCurrentConfig() {
        const backup = {
            categories: this.config.categories,
            subcategories: this.config.subcategories,
            paymentMethods: this.config.paymentMethods,
            customDurationBudgets: this.config.customDurationBudgets || [],
            theme: this.config.theme,
            customCSS: this.config.customCSS
        };
        localStorage.setItem('adminConfig_backup_before_import', JSON.stringify(backup));
    }

    applyImportedData(imported) {
        if (!imported.data) return;

        if (imported.data.categories) {
            this.config.categories = imported.data.categories;
        }
        if (imported.data.subcategories) {
            this.config.subcategories = imported.data.subcategories;
        }
        if (imported.data.paymentMethods) {
            this.config.paymentMethods = imported.data.paymentMethods;
        }
        if (Array.isArray(imported.data.customDurationBudgets)) {
            this.config.customDurationBudgets = imported.data.customDurationBudgets;
            localStorage.setItem(
                CONFIG.STORAGE_KEYS.CUSTOM_DURATION_BUDGETS,
                JSON.stringify(this.config.customDurationBudgets)
            );
        }
    }

    applyImportedAppearance(imported) {
        if (!imported.appearance) return;

        if (imported.appearance.theme) {
            this.config.theme = imported.appearance.theme;
            this.applyImportedTheme(imported.appearance.theme);
        }
        if (imported.appearance.customCSS) {
            this.config.customCSS = imported.appearance.customCSS;
            this.applyCustomCSS(imported.appearance.customCSS);
        }
        if (imported.appearance.uiSettings) {
            this.config.uiSettings = imported.appearance.uiSettings;
        }
    }

    applyImportedPasscode(imported) {
        if (!imported.settings?.passcode) return;

        const updatePasscode = confirm('Import also includes a passcode. Update your admin passcode?');
        if (updatePasscode) {
            this.passcode = imported.settings.passcode;
            localStorage.setItem('adminPasscode', this.passcode);
        }
    }

    verifyImportPersistence() {
        setTimeout(() => {
            const verify = localStorage.getItem('adminConfig');
            if (verify) {
                console.log('✅ Import verified: Settings will persist on page refresh');
            } else {
                console.error('❌ Import verification failed: Settings may not persist');
                Utils.showToast('⚠️ Warning: Please check localStorage settings', 'warning');
            }
        }, 200);
    }

    syncImportedConfig() {
        if (!globalThis.ConfigSync) return;

        setTimeout(() => {
            ConfigSync.broadcastConfigChange('admin-import');
            ConfigSync.forceSyncNow();
        }, 100);
    }

    showImportSummary(imported) {
        setTimeout(() => {
            const msg = `Imported & Synced:\n✓ ${imported.data.categories?.length || 0} categories\n✓ ${Object.keys(imported.data.subcategories || {}).length} subcategory groups\n✓ ${imported.data.paymentMethods?.length || 0} payment methods\n✓ ${imported.data.customDurationBudgets?.length || 0} custom duration budgets\n✓ Appearance settings\n\n🔄 All open pages updated automatically\n💾 Backup saved to localStorage`;
            alert(msg);
        }, 500);
    }

    /**
     * Apply imported theme colors
     */
    applyImportedTheme(theme) {
        if (!theme?.colors) return;

        Object.keys(theme.colors).forEach(key => {
            document.documentElement.style.setProperty(`--${key}`, theme.colors[key]);
        });

        Utils.showToast('Theme applied', 'success');
    }

    /**
     * Restore backup before import
     */
    restoreBackup() {
        const backup = localStorage.getItem('adminConfig_backup_before_import');
        if (!backup) {
            Utils.showToast('No backup found', 'error');
            return;
        }

        if (!confirm('Restore configuration from backup?')) return;

        try {
            const restored = JSON.parse(backup);
            this.config = {
                categories: restored.categories,
                subcategories: restored.subcategories,
                paymentMethods: restored.paymentMethods,
                customDurationBudgets: restored.customDurationBudgets || [],
                theme: restored.theme,
                customCSS: restored.customCSS
            };
            localStorage.setItem(
                CONFIG.STORAGE_KEYS.CUSTOM_DURATION_BUDGETS,
                JSON.stringify(this.config.customDurationBudgets)
            );
            this.saveConfig();
            this.renderAll();
            Utils.showToast('✅ Backup restored successfully', 'success');
        } catch (error) {
            console.error('Restore backup error:', error);
            Utils.showToast('❌ Error restoring backup', 'error');
        }
    }

    /**
     * Verify localStorage persistence
     */
    verifyPersistence() {
        const adminConfig = localStorage.getItem('adminConfig');
        
        if (!adminConfig) {
            alert('❌ No settings found in localStorage!\n\nSettings are not saved.');
            return;
        }

        try {
            const parsed = JSON.parse(adminConfig);
            const details = [
                `✅ Settings are saved in localStorage`,
                ``,
                `📊 Saved Data:`,
                `• Categories: ${parsed.categories?.length || 0}`,
                `• Subcategories: ${Object.keys(parsed.subcategories || {}).length} groups`,
                `• Payment Methods: ${parsed.paymentMethods?.length || 0}`,
                `• Custom Duration Budgets: ${parsed.customDurationBudgets?.length || 0}`,
                `• Theme: ${parsed.theme ? 'Yes' : 'No'}`,
                `• Custom CSS: ${parsed.customCSS ? 'Yes' : 'No'}`,
                `• Last Modified: ${parsed.lastModified || 'Unknown'}`,
                ``,
                `💾 Size: ${(new Blob([adminConfig]).size / 1024).toFixed(2)} KB`,
                ``,
                `✅ These settings will persist on page refresh!`
            ].join('\n');
            
            alert(details);
            console.log('📋 Persistence Check:', parsed);
            
        } catch (error) {
            alert('❌ Error reading settings from localStorage!\n\nSettings may be corrupted.');
            console.error('Persistence check error:', error);
        }
    }

    /**
     * Test if settings persist after refresh
     */
    testRefreshPersistence() {
        const confirmMsg = `This will refresh the current page to test if settings persist.\n\nAfter refresh:\n• Check if your custom categories are still there\n• Verify theme colors are preserved\n• Confirm payment methods are intact\n\nProceed with refresh test?`;
        
        if (confirm(confirmMsg)) {
            // Save a test marker
            sessionStorage.setItem('refresh_test_marker', Date.now());
            
            // Refresh the page
            globalThis.location.reload();
        }
    }

    // === FILE MANAGER ===
    
    /**
     * Get all exported/backup files from localStorage
     * 
     * NOTE: This manages localStorage KEYS (what's stored in browser),
     * NOT download filenames. When users export/download, files get names like:
     * - expenseapp-settings-YYYY-MM-DD.json (download name)
     * - expenseapp-config-YYYY-MM-DD.json (download name)
     * - expenses_YYYY-MM-DD.json (download name)
     * 
     * But in localStorage they're stored as:
     * - adminConfig, appConfig (settings/config)
     * - expenseapp_expenses, expenseapp_budget (data)
     * - expenseapp_backup_*, adminConfig_backup_* (backups)
     * - expenseapp_usage_stats (usage tracking)
     * - pg_* (legacy data)
     * - etc.
     */
    getAllStoredFiles() {
        const files = [];
        const filePatterns = [
            // ExpenseApp keys
            { pattern: /^expenseapp_backup_/i, type: 'Auto Backup', icon: 'fa-database', color: '#10b981' },
            { pattern: /^adminConfig_backup/i, type: 'Settings Backup', icon: 'fa-shield-alt', color: '#059669' },
            { pattern: /^pg_backup/i, type: 'Import Backup', icon: 'fa-history', color: '#16a34a' },
            { pattern: /^adminConfig$/i, type: 'Admin Config', icon: 'fa-cog', color: '#667eea' },
            { pattern: /^appConfig$/i, type: 'App Config', icon: 'fa-file-code', color: '#764ba2' },
            { pattern: /^adminPasscode$/i, type: 'Security', icon: 'fa-key', color: '#dc2626' },
            { pattern: /^expenseapp_(expenses|budget|settings|theme|last_backup)$/i, type: 'App Data', icon: 'fa-database', color: '#0891b2' },
            { pattern: /^expenseapp_usage_stats$/i, type: 'Usage Stats', icon: 'fa-chart-line', color: '#06b6d4' },
            { pattern: /(expenses|budget)/i, type: 'Expenses Data', icon: 'fa-receipt', color: '#ef4444' },
            { pattern: /^pg_(expenses|budget|settings|auto_backups)/i, type: 'Legacy Data', icon: 'fa-archive', color: '#78716c' },
            { pattern: /^(theme|lastHealthScore)$/i, type: 'App Settings', icon: 'fa-sliders-h', color: '#8b5cf6' },
            { pattern: /^(app_errors|missed_notifications)$/i, type: 'System Logs', icon: 'fa-bug', color: '#f97316' },
            { pattern: /^(dashboard|budget|savings)/i, type: 'Budget Data', icon: 'fa-wallet', color: '#10b981' },
            { pattern: /^category/i, type: 'Category Data', icon: 'fa-tags', color: '#a855f7' }
        ];

        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            const value = localStorage.getItem(key);
            
            // Try to determine file type
            let fileType = { type: 'Other', icon: 'fa-file', color: '#6b7280' };
            for (const pattern of filePatterns) {
                if (pattern.pattern.test(key)) {
                    fileType = pattern;
                    break;
                }
            }

            // Calculate size
            const size = new Blob([value]).size;
            const sizeKB = (size / 1024).toFixed(2);

            // Try to parse as JSON for preview
            let isJSON = false;
            let preview = value.substring(0, 100);
            try {
                const parsed = JSON.parse(value);
                isJSON = true;
                preview = JSON.stringify(parsed, null, 2).substring(0, 200);
            } catch (error) {
                console.debug('Preview parse skipped (non-JSON value):', error);
                // Not JSON or invalid JSON
            }

            files.push({
                key: key,
                value: value,
                type: fileType.type,
                icon: fileType.icon,
                color: fileType.color,
                size: sizeKB,
                isJSON: isJSON,
                preview: preview,
                lastModified: new Date().toISOString() // localStorage doesn't track this
            });
        }

        // Sort by type then by key
        files.sort((a, b) => {
            if (a.type !== b.type) return a.type.localeCompare(b.type);
            return a.key.localeCompare(b.key);
        });

        return files;
    }

    /**
     * Render file list in the File Manager tab
     */
    renderFileList() {
        const filesGrid = document.getElementById('filesGrid');
        if (!filesGrid) return;

        const files = this.getAllStoredFiles();

        if (files.length === 0) {
            filesGrid.innerHTML = `
                <div style="text-align: center; padding: 3rem; color: var(--text-muted);">
                    <i class="fas fa-folder-open" style="font-size: 4rem; opacity: 0.3; margin-bottom: 1rem;"></i>
                    <p style="font-size: 1.125rem; font-weight: 600;">No files found</p>
                    <p style="font-size: 0.875rem;">Export some settings or create backups to see them here</p>
                </div>
            `;
            return;
        }

        filesGrid.innerHTML = files.map(file => {
            const previewSuffix = file.preview.length >= 200 ? '...' : '';

            return `
            <div class="file-card" style="background: var(--card-bg); border: 2px solid var(--border-color); border-radius: var(--radius-lg); padding: 1.25rem; transition: all 0.2s ease;">
                <div style="display: flex; align-items: flex-start; gap: 1rem; margin-bottom: 1rem;">
                    <div style="width: 48px; height: 48px; border-radius: var(--radius-md); background: ${file.color}; display: flex; align-items: center; justify-content: center; color: white; font-size: 1.25rem; flex-shrink: 0;">
                        <i class="fas ${file.icon}"></i>
                    </div>
                    <div style="flex: 1; min-width: 0;">
                        <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.25rem;">
                            <span style="display: inline-block; padding: 0.25rem 0.625rem; background: ${file.color}; color: white; border-radius: var(--radius-full); font-size: 0.75rem; font-weight: 600; text-transform: uppercase;">${file.type}</span>
                            <span style="color: var(--text-muted); font-size: 0.75rem;">${file.size} KB</span>
                        </div>
                        <h4 style="font-size: 0.9375rem; font-weight: 600; color: var(--text-primary); margin: 0; word-break: break-all;">${file.key}</h4>
                    </div>
                </div>
                
                ${file.isJSON ? `
                <div style="background: var(--bg-secondary); border-radius: var(--radius-md); padding: 0.75rem; margin-bottom: 1rem; max-height: 120px; overflow: auto;">
                    <pre style="margin: 0; font-size: 0.75rem; color: var(--text-muted); white-space: pre-wrap; word-break: break-word;">${file.preview}${previewSuffix}</pre>
                </div>
                ` : ''}

                <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
                    <button class="btn-secondary" onclick='adminManager.viewFile(${JSON.stringify(file.key)})' style="flex: 1; min-width: 100px; font-size: 0.875rem; padding: 0.625rem;">
                        <i class="fas fa-eye"></i> View
                    </button>
                    ${file.isJSON ? `
                    <button class="btn-secondary" onclick='adminManager.editFile(${JSON.stringify(file.key)})' style="flex: 1; min-width: 100px; font-size: 0.875rem; padding: 0.625rem;">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    ` : ''}
                    <button class="btn-secondary" onclick='adminManager.downloadFile(${JSON.stringify(file.key)})' style="flex: 1; min-width: 100px; font-size: 0.875rem; padding: 0.625rem;">
                        <i class="fas fa-download"></i> Download
                    </button>
                    <button class="btn-danger" onclick='adminManager.deleteFile(${JSON.stringify(file.key)})' style="flex: 1; min-width: 100px; font-size: 0.875rem; padding: 0.625rem;">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </div>
            </div>
        `;
        }).join('');

        // Add hover effects with inline style
        const fileCards = filesGrid.querySelectorAll('.file-card');
        fileCards.forEach(card => {
            card.addEventListener('mouseenter', () => {
                card.style.transform = 'translateY(-4px)';
                card.style.boxShadow = '0 8px 24px rgba(0, 0, 0, 0.12)';
                card.style.borderColor = 'var(--primary-color)';
            });
            card.addEventListener('mouseleave', () => {
                card.style.transform = 'translateY(0)';
                card.style.boxShadow = 'none';
                card.style.borderColor = 'var(--border-color)';
            });
        });
    }

    /**
     * Refresh file list
     */
    refreshFileList() {
        this.renderFileList();
        Utils.showToast('✅ File list refreshed', 'success');
    }

    /**
     * View file content (read-only)
     */
    viewFile(key) {
        const value = localStorage.getItem(key);
        if (!value) {
            Utils.showToast('❌ File not found', 'error');
            return;
        }

        let formattedContent = value;
        try {
            const parsed = JSON.parse(value);
            formattedContent = JSON.stringify(parsed, null, 2);
        } catch (error) {
            console.debug('View file as raw text (non-JSON):', error);
            // Not JSON, keep as is
        }

        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.style.display = 'flex';
        modal.innerHTML = `
            <div class="modal-content modal-large">
                <div class="modal-header">
                    <h3><i class="fas fa-file"></i> View File: ${key}</h3>
                    <button class="modal-close" onclick="this.closest('.modal').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <textarea readonly rows="20" style="width: 100%; padding: 1rem; border: 2px solid var(--border-color); border-radius: var(--radius-md); font-family: 'Courier New', monospace; font-size: 0.875rem; background: var(--bg-secondary);">${formattedContent}</textarea>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-primary" onclick="this.closest('.modal').remove()">
                        <i class="fas fa-times"></i> Close
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    }

    /**
     * Edit file content
     */
    editFile(key) {
        const value = localStorage.getItem(key);
        if (!value) {
            Utils.showToast('❌ File not found', 'error');
            return;
        }

        let formattedContent = value;
        try {
            const parsed = JSON.parse(value);
            formattedContent = JSON.stringify(parsed, null, 2);
        } catch (error) {
            console.warn('File editor opened with non-JSON content:', error);
            Utils.showToast('⚠️ File is not valid JSON. Edit carefully!', 'warning');
        }

        document.getElementById('fileEditorTitle').textContent = key;
        document.getElementById('fileEditorName').value = key;
        document.getElementById('fileEditorContent').value = formattedContent;
        
        // Store original key for comparison
        document.getElementById('fileEditorModal').dataset.originalKey = key;
        
        document.getElementById('fileEditorModal').style.display = 'flex';
    }

    /**
     * Close file editor
     */
    closeFileEditor() {
        document.getElementById('fileEditorModal').style.display = 'none';
    }

    /**
     * Validate JSON in file editor
     */
    validateFileJSON() {
        const content = document.getElementById('fileEditorContent').value;
        try {
            JSON.parse(content);
            Utils.showToast('✅ Valid JSON', 'success');
        } catch (e) {
            Utils.showToast(`❌ Invalid JSON: ${e.message}`, 'error');
        }
    }

    /**
     * Save edited file
     */
    saveFileEdit() {
        const originalKey = document.getElementById('fileEditorModal').dataset.originalKey;
        const newKey = document.getElementById('fileEditorName').value.trim();
        const content = document.getElementById('fileEditorContent').value;

        if (!newKey) {
            Utils.showToast('❌ File name cannot be empty', 'error');
            return;
        }

        // Validate JSON
        try {
            JSON.parse(content);
        } catch (error) {
            console.warn('Saving non-JSON content to localStorage:', error);
            if (!confirm('Content is not valid JSON. Save anyway?')) {
                return;
            }
        }

        // If key changed, delete old and create new
        if (originalKey !== newKey) {
            if (localStorage.getItem(newKey)) {
                if (!confirm(`File "${newKey}" already exists. Overwrite?`)) {
                    return;
                }
            }
            localStorage.removeItem(originalKey);
        }

        localStorage.setItem(newKey, content);
        
        this.closeFileEditor();
        this.renderFileList();
        Utils.showToast('✅ File saved successfully', 'success');

        // If it's a config file, trigger sync
        if (newKey.includes('Config') || newKey.includes('config')) {
            if (typeof triggerConfigSync === 'function') {
                triggerConfigSync();
            }
        }
    }

    /**
     * Download file with custom filename editor
     */
    downloadFile(key) {
        const value = localStorage.getItem(key);
        if (!value) {
            Utils.showToast('❌ File not found', 'error');
            return;
        }

        let formattedContent = value;
        let defaultFilename = `${key}`;
        let extension = '.txt';
        
        try {
            const parsed = JSON.parse(value);
            formattedContent = JSON.stringify(parsed, null, 2);
            extension = '.json';
        } catch (error) {
            console.debug('Download as text (non-JSON content):', error);
            // Not JSON, keep as txt
        }

        // Show filename editor modal
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.style.display = 'flex';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 500px;">
                <div class="modal-header">
                    <h3><i class="fas fa-download"></i> Download File</h3>
                    <button class="modal-close" onclick="this.closest('.modal').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="form-group">
                        <label style="display: block; margin-bottom: 0.5rem; font-weight: 600;">File Name:</label>
                        <div style="display: flex; gap: 0.5rem; align-items: center;">
                            <input type="text" id="downloadFilename" value="${defaultFilename}" style="flex: 1; padding: 0.75rem; border: 2px solid var(--border-color); border-radius: var(--radius-md); font-size: 0.875rem;">
                            <span style="font-weight: 600; color: var(--text-muted);">${extension}</span>
                        </div>
                        <small style="display: block; margin-top: 0.5rem; color: var(--text-muted);">
                            <i class="fas fa-info-circle"></i> Choose a descriptive name for your download
                        </small>
                    </div>
                    <div style="margin-top: 1rem; padding: 0.75rem; background: var(--bg-secondary); border-radius: var(--radius-md); font-size: 0.875rem;">
                        <strong>Source:</strong> ${key}<br>
                        <strong>Size:</strong> ${(new Blob([formattedContent]).size / 1024).toFixed(2)} KB<br>
                        <strong>Type:</strong> ${extension === '.json' ? 'JSON' : 'Text'}
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="this.closest('.modal').remove()">
                        <i class="fas fa-times"></i> Cancel
                    </button>
                    <button class="btn btn-primary" onclick='adminManager.confirmDownload(${JSON.stringify(key)}, ${JSON.stringify(extension)}, this.closest(".modal"))'>
                        <i class="fas fa-download"></i> Download
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        
        // Focus and select the filename input
        setTimeout(() => {
            const input = document.getElementById('downloadFilename');
            input.focus();
            input.select();
            
            // Allow Enter key to download
            input.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.confirmDownload(key, extension, modal);
                }
            });
        }, 100);
    }

    /**
     * Confirm and execute download with custom filename
     */
    confirmDownload(key, extension, modal) {
        const value = localStorage.getItem(key);
        if (!value) {
            Utils.showToast('❌ File not found', 'error');
            modal.remove();
            return;
        }

        const filenameInput = document.getElementById('downloadFilename');
        let filename = filenameInput.value.trim();
        
        if (!filename) {
            Utils.showToast('❌ Filename cannot be empty', 'error');
            filenameInput.focus();
            return;
        }

        // Remove any existing extension
        filename = filename.replace(/\.(json|txt)$/i, '');
        
        // Add proper extension
        filename = filename + extension;

        let formattedContent = value;
        try {
            const parsed = JSON.parse(value);
            formattedContent = JSON.stringify(parsed, null, 2);
        } catch (error) {
            console.debug('Confirm download as raw text (non-JSON):', error);
            // Not JSON, keep as is
        }

        const blob = new Blob([formattedContent], { type: 'application/octet-stream' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
        URL.revokeObjectURL(url);
        
        modal.remove();
        Utils.showToast(`✅ Downloaded as: ${filename}`, 'success');
    }

    /**
     * Delete file from localStorage
     */
    deleteFile(key) {
        if (!confirm(`Are you sure you want to delete "${key}"?\n\nThis action cannot be undone.`)) {
            return;
        }

        localStorage.removeItem(key);
        this.renderFileList();
        Utils.showToast('✅ File deleted', 'success');

        // If it's a config file, trigger sync
        if (key.includes('Config') || key.includes('config')) {
            if (typeof triggerConfigSync === 'function') {
                triggerConfigSync();
            }
        }
    }

    // === LEGACY EXPORT / IMPORT (kept for backward compatibility) ===
    
    exportConfig() {
        const dataStr = JSON.stringify(this.config, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `expenseapp-config-${new Date().toISOString().split('T')[0]}.json`;
        link.click();
        URL.revokeObjectURL(url);
        Utils.showToast('✅ Configuration exported', 'success');
    }

    async importConfig(input) {
        const file = input.files[0];
        if (!file) return;

        try {
            const fileContent = await file.text();
            const imported = JSON.parse(fileContent);
            if (imported.categories && imported.paymentMethods) {
                this.config = imported;
                this.saveConfig();
                this.renderAll();
                Utils.showToast('✅ Configuration imported successfully', 'success');
            } else {
                Utils.showToast('❌ Invalid configuration file', 'error');
            }
        } catch (error) {
            console.error('Import configuration error:', error);
            Utils.showToast('❌ Error importing configuration', 'error');
        }
    }
}

// Initialize Admin Manager
let adminManager;

document.addEventListener('DOMContentLoaded', () => {
    adminManager = new AdminManager();
    globalThis.adminManager = adminManager;
});
