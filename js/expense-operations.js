/**
 * Expense Operations - Centralized expense UI operations
 * Handles edit/delete operations for all pages
 * Version: 1.0.0
 */

const ExpenseOperations = {
    /**
     * Current expense being edited
     */
    currentExpenseId: null,

    getDeleteConfirmationMessage(expense, confirmMessage, showDetails) {
        if (confirmMessage) return confirmMessage;
        if (!showDetails) return 'Are you sure you want to delete this expense?';
        return `Are you sure you want to delete "${expense.name}" (₹${expense.amount})?`;
    },

    /**
     * Edit expense - unified for all pages
     * @param {string|number} id - Expense ID
     * @param {object} options - Configuration options
     */
    editExpense(id, options = {}) {
        const {
            modalId = 'editExpenseModal',
            formPrefix = 'editExpense',
            onSuccess = null,
            subcategoryDropdownUpdater = null
        } = options;

        const expense = expenseTracker.getExpenseById(id);
        if (!expense) {
            Utils.showToast('Expense not found', 'error');
            return false;
        }

        this.currentExpenseId = id;

        // Populate form fields
        const fields = {
            [`${formPrefix}Id`]: expense.id,
            [`${formPrefix}Amount`]: expense.amount,
            [`${formPrefix}Date`]: expense.date,
            [`${formPrefix}Time`]: expense.time || '00:00',
            [`${formPrefix}Name`]: expense.name || '',
            [`${formPrefix}Category`]: expense.category,
            [`${formPrefix}Payment`]: expense.paymentMethod,
            [`${formPrefix}Notes`]: expense.notes || ''
        };

        // Set all field values
        Object.entries(fields).forEach(([field, value]) => {
            const element = document.getElementById(field);
            if (element) element.value = value;
        });

        // Handle subcategory dropdown
        if (subcategoryDropdownUpdater) {
            subcategoryDropdownUpdater(expense.category);
            setTimeout(() => {
                const subcategoryField = document.getElementById(`${formPrefix}Subcategory`);
                if (subcategoryField && expense.subcategory) {
                    subcategoryField.value = expense.subcategory;
                }
            }, 10);
        }

        // Show modal
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.add('active');
        }

        // Call success callback if provided
        if (onSuccess) onSuccess(expense);

        return true;
    },

    /**
     * Save edited expense - unified for all pages
     * @param {object} options - Configuration options
     */
    saveEditedExpense(options = {}) {
        const {
            formPrefix = 'editExpense',
            onSuccess = null,
            onError = null
        } = options;

        const id = Number.parseInt(document.getElementById(`${formPrefix}Id`).value, 10);
        
        // Gather expense data
        const expenseData = {
            amount: Number.parseFloat(document.getElementById(`${formPrefix}Amount`).value),
            date: document.getElementById(`${formPrefix}Date`).value,
            time: document.getElementById(`${formPrefix}Time`).value,
            category: document.getElementById(`${formPrefix}Category`).value,
            subcategory: document.getElementById(`${formPrefix}Subcategory`)?.value || '',
            paymentMethod: document.getElementById(`${formPrefix}Payment`).value,
            name: document.getElementById(`${formPrefix}Name`).value,
            notes: document.getElementById(`${formPrefix}Notes`)?.value || ''
        };

        // Update via expense tracker
        if (expenseTracker.updateExpense(id, expenseData)) {
            this.closeEditModal(options);

            // Check if over budget after edit and warn
            const budgetStatus = expenseTracker.getStatistics().budgetStatus;
            if (budgetStatus.isOverBudget) {
                const overByAmount = Math.abs(budgetStatus.remaining);
                Utils.showToast(
                    `⚠️ Over Budget! You've exceeded by ${Utils.formatCurrency(overByAmount)}`,
                    'warning'
                );
            }

            // Call success callback
            if (onSuccess) {
                onSuccess(id, expenseData);
            }
            
            return true;
        } else {
            // Call error callback
            if (onError) {
                onError(id, expenseData);
            }
            
            return false;
        }
    },

    /**
     * Close edit modal - unified for all pages
     * @param {object} options - Configuration options
     */
    closeEditModal(options = {}) {
        const {
            modalId = 'editExpenseModal',
            formId = 'editExpenseForm',
            onClose = null
        } = options;

        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.remove('active');
        }

        const form = document.getElementById(formId);
        if (form) {
            form.reset();
        }

        this.currentExpenseId = null;

        // Call close callback if provided
        if (onClose) onClose();
    },

    /**
     * Delete expense - unified for all pages
     * @param {string|number} id - Expense ID
     * @param {object} options - Configuration options
     */
    deleteExpense(id, options = {}) {
        const {
            confirmMessage = null,
            showDetails = true,
            onSuccess = null,
            onError = null,
            onCancel = null
        } = options;

        const expense = expenseTracker.getExpenseById(id);
        if (!expense) {
            Utils.showToast('Expense not found', 'error');
            if (onError) onError(id, 'Expense not found');
            return false;
        }

        const message = this.getDeleteConfirmationMessage(expense, confirmMessage, showDetails);

        // Confirm deletion
        if (!confirm(message)) {
            if (onCancel) onCancel(id);
            return false;
        }

        if (!expenseTracker.deleteExpense(id)) {
            if (onError) onError(id, 'Delete failed');
            return false;
        }

        if (onSuccess) onSuccess(id, expense);
        return true;
    },

    /**
     * Create page-specific edit/delete/close handlers from shared options
     * @param {object} config - Handler configuration
     */
    createPageHandlers(config = {}) {
        const {
            modalId = 'editExpenseModal',
            formPrefix = 'editExpense',
            formId = 'editExpenseForm',
            subcategoryDropdownUpdater = null,
            deleteShowDetails = true,
            onSaveSuccess = null,
            onDeleteSuccess = null
        } = config;

        return {
            editExpense: (id) => this.editExpense(id, {
                modalId,
                formPrefix,
                subcategoryDropdownUpdater,
                onSuccess: null
            }),

            saveEditedExpense: () => this.saveEditedExpense({
                formPrefix,
                onSuccess: onSaveSuccess
            }),

            closeEditModal: () => this.closeEditModal({
                modalId,
                formId
            }),

            deleteExpense: (id) => this.deleteExpense(id, {
                showDetails: deleteShowDetails,
                onSuccess: onDeleteSuccess
            })
        };
    },

    /**
     * Batch delete expenses
     * @param {Array} ids - Array of expense IDs
     * @param {object} options - Configuration options
     */
    batchDelete(ids, options = {}) {
        const {
            confirmMessage = `Are you sure you want to delete ${ids.length} expense(s)?`,
            onProgress = null,
            onComplete = null
        } = options;

        if (!confirm(confirmMessage)) {
            return { success: false, deleted: 0, failed: 0 };
        }

        let deleted = 0;
        let failed = 0;

        ids.forEach((id, index) => {
            if (expenseTracker.deleteExpense(id)) {
                deleted++;
            } else {
                failed++;
            }

            // Progress callback
            if (onProgress) {
                onProgress(index + 1, ids.length, deleted, failed);
            }
        });

        // Complete callback
        if (onComplete) {
            onComplete(deleted, failed);
        }

        const failedText = failed > 0 ? `, ${failed} failed` : '';
        Utils.showToast(`Deleted ${deleted} expense(s)${failedText}`, deleted > 0 ? 'success' : 'error');

        return { success: deleted > 0, deleted, failed };
    }
};

// Make available globally
globalThis.ExpenseOperations = ExpenseOperations;
