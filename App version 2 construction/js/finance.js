// Imports removed. Using global functions from db.js

let currentProjectId = null;
let currentProject = null;
let currentTransactions = [];

const STAGES = [
    "Planning & Approval",
    "Foundation",
    "Plinth & Basement",
    "Superstructure (Walls)",
    "Roofing",
    "Electrical & Plumbing",
    "Plastering",
    "Flooring",
    "Painting",
    "Finishing & Handover"
];

document.addEventListener('DOMContentLoaded', () => {
    // 1. Get Project ID from URL
    const urlParams = new URLSearchParams(window.location.search);
    currentProjectId = urlParams.get('id');

    if (!currentProjectId) {
        alert("No project specified. Returning to dashboard.");
        window.location.href = 'dashboard.html';
        return;
    }

    // 2. Load Project
    loadPageData();

    // 3. Attach Listeners
    document.getElementById('cashInForm').addEventListener('submit', handleCashIn);
    document.getElementById('cashOutForm').addEventListener('submit', handleCashOut);

    // 4. Populate Stages
    populateStages();

    // 6. Currency to Words Listeners
    setupCurrencyInput('cashInAmount', 'cashInWords');
    setupCurrencyInput('cashOutAmount', 'cashOutWords');
});

function setupCurrencyInput(inputId, displayId) {
    const input = document.getElementById(inputId);
    const display = document.getElementById(displayId);
    if (input && display) {
        input.addEventListener('input', (e) => {
            const val = Math.round(parseFloat(e.target.value));
            if (val > 0) {
                display.textContent = convertToIndianCurrency(val);
            } else {
                display.textContent = '';
            }
        });
    }
}

// Indian Currency to Words Logic
function convertToIndianCurrency(num) {
    const a = ['', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ', 'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen '];
    const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

    if ((num = num.toString()).length > 9) return 'overflow';

    const n = ('000000000' + num).substr(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
    if (!n) return;

    let str = '';
    str += (n[1] != 0) ? (a[Number(n[1])] || b[n[1][0]] + ' ' + a[n[1][1]]) + 'Crore ' : '';
    str += (n[2] != 0) ? (a[Number(n[2])] || b[n[2][0]] + ' ' + a[n[2][1]]) + 'Lakh ' : '';
    str += (n[3] != 0) ? (a[Number(n[3])] || b[n[3][0]] + ' ' + a[n[3][1]]) + 'Thousand ' : '';
    str += (n[4] != 0) ? (a[Number(n[4])] || b[n[4][0]] + ' ' + a[n[4][1]]) + 'Hundred ' : '';
    str += (n[5] != 0) ? ((str != '') ? 'and ' : '') + (a[Number(n[5])] || b[n[5][0]] + ' ' + a[n[5][1]]) : '';

    return str ? str + 'Rupees Only' : '';
}

async function loadPageData() {
    try {
        currentProject = await getProject(currentProjectId);

        if (!currentProject) {
            alert("Project not found.");
            window.location.href = 'dashboard.html';
            return;
        }

        // Set Title
        document.getElementById('projectTitle').textContent = `${currentProject.name} - Finance`;

        // Load Transactions
        await loadTransactions();

    } catch (error) {
        console.error("Error loading project:", error);
        alert("Failed to load project details.");
    }
}

async function loadTransactions() {
    try {
        currentTransactions = await getTransactions(currentProjectId);
        updateSummary();
        renderReport('daily');
    } catch (error) {
        console.error("Error loading transactions:", error);
    }
}

function populateStages() {
    const selectors = document.querySelectorAll('.stage-selector');
    selectors.forEach(select => {
        select.innerHTML = '';
        STAGES.forEach(stage => {
            const option = document.createElement('option');
            option.value = stage;
            option.textContent = stage;
            select.appendChild(option);
        });
    });
}

// Tab Logic
// Exposed to global scope for onclick attributes
window.switchTab = function (tabName) {
    // Buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.textContent.toLowerCase().replace(' ', '') === tabName.toLowerCase()) {
            btn.classList.add('active');
        }
    });

    // Content
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    document.getElementById(tabName).classList.add('active');

    // Button active state fix logic from previous version
    const buttons = document.querySelectorAll('.tab-btn');
    if (tabName === 'cashIn') {
        buttons[0].classList.add('active');
        buttons[1].classList.remove('active');
    } else {
        buttons[0].classList.remove('active');
        buttons[1].classList.add('active');
    }
}

// Custom Fields
window.addCustomField = function () {
    const container = document.getElementById('customFieldsContainer');
    const div = document.createElement('div');
    div.className = 'custom-field-row';
    div.innerHTML = `
        <input type="text" name="custom_label[]" placeholder="Field Name" required style="flex: 1;">
        <input type="text" name="custom_value[]" placeholder="Value" required style="flex: 1;">
        <button type="button" class="btn-delete" onclick="this.parentElement.remove()" title="Remove">
            <i data-feather="x"></i>
        </button>
    `;
    container.appendChild(div);
    feather.replace();
}

// Global scope for report toggle
window.renderReport = renderReport;

// Data Handling
async function handleCashIn(e) {
    e.preventDefault();
    const formData = new FormData(e.target);

    const transaction = {
        type: 'IN',
        stage: formData.get('stage'),
        source: formData.get('source'),
        amount: parseFloat(formData.get('amount')),
        mode: formData.get('mode'),
        date: formData.get('date'),
        timestamp: new Date().toISOString()
    };

    if (isNaN(transaction.amount) || transaction.amount <= 0) {
        alert("Please enter a valid amount.");
        return;
    }

    try {
        await addTransaction(currentProjectId, transaction);
        e.target.reset();
        document.getElementById('customFieldsContainer').innerHTML = '';
        alert("Payment recorded successfully!");
        await loadTransactions(); // Refresh
    } catch (err) {
        console.error("Save error:", err);
        alert("Error: Could not save transaction.");
    }
}

async function handleCashOut(e) {
    e.preventDefault();
    const formData = new FormData(e.target);

    // Parse Custom Fields
    const customFields = [];
    const labels = formData.getAll('custom_label[]');
    const values = formData.getAll('custom_value[]');

    for (let i = 0; i < labels.length; i++) {
        customFields.push({ label: labels[i], value: values[i] });
    }

    const transaction = {
        type: 'OUT',
        stage: formData.get('stage'),
        category: formData.get('category'),
        description: formData.get('description'),
        customFields: customFields,
        amount: parseFloat(formData.get('amount')),
        date: formData.get('date'),
        timestamp: new Date().toISOString()
    };

    if (isNaN(transaction.amount) || transaction.amount <= 0) {
        alert("Please enter a valid amount.");
        return;
    }

    try {
        await addTransaction(currentProjectId, transaction);
        e.target.reset();
        document.getElementById('customFieldsContainer').innerHTML = '';
        alert("Expense recorded successfully!");
        await loadTransactions(); // Refresh
    } catch (err) {
        console.error("Save error:", err);
        alert("Error: Could not save transaction.");
    }
}


// --- Summary & Reports Logic ---

function updateSummary() {
    const txns = currentTransactions || [];

    // Totals
    const totalIn = txns.filter(t => t.type === 'IN').reduce((sum, t) => sum + t.amount, 0);
    const totalOut = txns.filter(t => t.type === 'OUT').reduce((sum, t) => sum + t.amount, 0);

    const balance = totalIn - totalOut;

    // Formatter
    const fmt = (num) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(num);

    document.getElementById('totalIn').textContent = fmt(totalIn);
    document.getElementById('totalOut').textContent = fmt(totalOut);
    document.getElementById('balance').textContent = fmt(balance);

    // Color balance
    const balEl = document.getElementById('balance');
    if (balance < 0) balEl.style.color = '#ef4444';
    else balEl.style.color = '#10b981';
}

function renderReport(type) {
    const container = document.getElementById('reportContainer');
    const txns = (currentTransactions || []).filter(t => t.type === 'OUT');

    if (txns.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: var(--text-muted); padding: 20px;">No expenses recorded yet.</p>';
        return;
    }

    // Grouping
    const groups = {};

    txns.forEach(t => {
        let key;
        if (type === 'daily') {
            key = t.date; // YYYY-MM-DD
        } else {
            // Simple Week Estimation
            const date = new Date(t.date);
            const startOfYear = new Date(date.getFullYear(), 0, 1);
            const week = Math.ceil((((date - startOfYear) / 86400000) + startOfYear.getDay() + 1) / 7);
            key = `Week ${week}, ${date.getFullYear()}`;
        }

        if (!groups[key]) {
            groups[key] = { material: 0, labour: 0, other: 0, total: 0, items: [] };
        }

        groups[key].total += t.amount;
        if (t.category === 'Material') groups[key].material += t.amount;
        else if (t.category === 'Labour') groups[key].labour += t.amount;
        else groups[key].other += t.amount;

        groups[key].items.push(t);
    });

    // Generate HTML
    let html = `
        <table class="transaction-table">
            <thead>
                <tr>
                    <th>Period</th>
                    <th>Material</th>
                    <th>Labour</th>
                    <th>Other</th>
                    <th>Total Expense</th>
                </tr>
            </thead>
            <tbody>
    `;

    // Sort keys (descending date)
    const sortedKeys = Object.keys(groups).sort().reverse();

    sortedKeys.forEach(key => {
        const g = groups[key];
        const fmt = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

        html += `
            <tr>
                <td><strong>${key}</strong></td>
                <td>${fmt(g.material)}</td>
                <td>${fmt(g.labour)}</td>
                <td>${fmt(g.other)}</td>
                <td style="color: #ef4444; font-weight: 600;">${fmt(g.total)}</td>
            </tr>
        `;
    });

    html += `</tbody></table>`;
    container.innerHTML = html;
}

// Export to Excel Function
window.exportToExcel = function () {
    if (!currentTransactions || currentTransactions.length === 0) {
        alert('No transaction data to export.');
        return;
    }

    try {
        const workbook = XLSX.utils.book_new();
        const fmt = (num) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(num);

        // Calculate summary data
        const totalIn = currentTransactions.filter(t => t.type === 'IN').reduce((sum, t) => sum + t.amount, 0);
        const totalOut = currentTransactions.filter(t => t.type === 'OUT').reduce((sum, t) => sum + t.amount, 0);
        const balance = totalIn - totalOut;

        // Summary Sheet
        const summaryData = [
            ['Project Finance Summary'],
            ['Project Name', currentProject ? currentProject.name : 'Unknown'],
            ['Export Date', new Date().toLocaleDateString('en-IN')],
            [''],
            ['Summary'],
            ['Total Received', totalIn],
            ['Total Spent', totalOut],
            ['Balance', balance],
        ];
        const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
        XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary');

        // Cash In Sheet
        const cashInTransactions = currentTransactions.filter(t => t.type === 'IN');
        if (cashInTransactions.length > 0) {
            const cashInData = [
                ['Date', 'Stage', 'Source', 'Amount', 'Payment Mode', 'Timestamp']
            ];
            cashInTransactions.forEach(t => {
                cashInData.push([
                    t.date || '',
                    t.stage || '',
                    t.source || '',
                    t.amount || 0,
                    t.mode || '',
                    t.timestamp || ''
                ]);
            });
            const cashInSheet = XLSX.utils.aoa_to_sheet(cashInData);
            XLSX.utils.book_append_sheet(workbook, cashInSheet, 'Cash In');
        }

        // Cash Out Sheet
        const cashOutTransactions = currentTransactions.filter(t => t.type === 'OUT');
        if (cashOutTransactions.length > 0) {
            const cashOutData = [
                ['Date', 'Stage', 'Category', 'Description', 'Amount', 'Custom Fields', 'Timestamp']
            ];
            cashOutTransactions.forEach(t => {
                let customFieldsText = '';
                if (t.customFields && t.customFields.length > 0) {
                    customFieldsText = t.customFields.map(cf => `${cf.label}: ${cf.value}`).join('; ');
                }
                cashOutData.push([
                    t.date || '',
                    t.stage || '',
                    t.category || '',
                    t.description || '',
                    t.amount || 0,
                    customFieldsText,
                    t.timestamp || ''
                ]);
            });
            const cashOutSheet = XLSX.utils.aoa_to_sheet(cashOutData);
            XLSX.utils.book_append_sheet(workbook, cashOutSheet, 'Cash Out');
        }

        // All Transactions Sheet (Combined)
        const allTransactionsData = [
            ['Type', 'Date', 'Stage', 'Description/Source', 'Category', 'Amount', 'Payment Mode', 'Custom Fields', 'Timestamp']
        ];
        currentTransactions.forEach(t => {
            let customFieldsText = '';
            if (t.customFields && t.customFields.length > 0) {
                customFieldsText = t.customFields.map(cf => `${cf.label}: ${cf.value}`).join('; ');
            }
            allTransactionsData.push([
                t.type || '',
                t.date || '',
                t.stage || '',
                t.type === 'IN' ? (t.source || '') : (t.description || ''),
                t.category || '',
                t.amount || 0,
                t.mode || '',
                customFieldsText,
                t.timestamp || ''
            ]);
        });
        const allTransactionsSheet = XLSX.utils.aoa_to_sheet(allTransactionsData);
        XLSX.utils.book_append_sheet(workbook, allTransactionsSheet, 'All Transactions');

        // Generate filename with project name and date
        const projectName = currentProject ? currentProject.name.replace(/[^a-z0-9]/gi, '_') : 'Project';
        const dateStr = new Date().toISOString().split('T')[0];
        const filename = `${projectName}_Finance_${dateStr}.xlsx`;

        // Write and download the file
        XLSX.writeFile(workbook, filename);

    } catch (error) {
        console.error('Export error:', error);
        alert('Failed to export data. Please try again.');
    }
}
