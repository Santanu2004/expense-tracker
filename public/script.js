/**
 * Expense Tracker - Frontend Logic
 * Handles API communication, validation, UI rendering, and Chart.js integration
 */

const form = document.getElementById('expense-form');
const expenseList = document.getElementById('expense-list');
const totalDisplay = document.getElementById('total-amount');
const submitBtn = document.getElementById('submit-btn');
const noChartDataMessage = document.getElementById('no-chart-data');

// Chart.js setup
let categoryChart; // Will hold our Chart.js instance

// Define a consistent color palette for categories
const categoryColors = {
    "Food": '#facc15',       // yellow-400
    "Transport": '#38bdf8',  // sky-400
    "Bills": '#f472b6',      // pink-400
    "Entertainment": '#a78bfa',// violet-400
    "Shopping": '#4ade80',   // green-400
    "Health": '#f97316',     // orange-500
    "Education": '#60a5fa',  // blue-400
    "Other": '#94a3b8'       // slate-400
};

// Load data and initialize chart when the page opens
window.addEventListener('DOMContentLoaded', () => {
    loadExpenses();
    // Initialize chart with empty data initially
    initChart([]); 
});

/**
 * Fetch and Display Expenses
 */
async function loadExpenses() {
    const start = document.getElementById('filter-start')?.value;
    const end = document.getElementById('filter-end')?.value;
    
    let url = '/expenses';
    const params = new URLSearchParams();
    if (start) params.append('startDate', start);
    if (end) params.append('endDate', end);
    if (params.toString()) url += `?${params.toString()}`;

    try {
        const res = await fetch(url);
        const expenses = await res.json();
        renderTable(expenses);
        updateChart(expenses); // Update the chart after loading expenses
    } catch (err) {
        console.error("Failed to fetch expenses:", err);
    }
}

/**
 * Render the HTML Table with Indian Currency Formatting
 */
function renderTable(expenses) {
    expenseList.innerHTML = '';
    let total = 0;

    if (expenses.length === 0) {
        expenseList.innerHTML = '<tr><td colspan="4" style="text-align:center; padding: 3rem; color: var(--text-muted);">No transactions found</td></tr>';
        totalDisplay.innerText = "₹0.00";
        return;
    }

    expenses.forEach(exp => {
        total += exp.amount;
        
        const formattedAmount = exp.amount.toLocaleString('en-IN', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>
                <div style="font-weight:600;">${exp.title}</div>
                <div style="font-size:0.75rem; color:var(--text-muted);">${formatDate(exp.date)}</div>
            </td>
            <td><span class="badge cat-${exp.category}">${exp.category}</span></td>
            <td class="amount-val">₹${formattedAmount}</td>
            <td>
                <button onclick='prepareEdit(${JSON.stringify(exp)})' style="border:none; background:none; color:var(--primary); font-weight:600; cursor:pointer;">Edit</button>
                <button onclick="deleteExpense(${exp.id})" style="border:none; background:none; color:var(--danger); font-weight:600; cursor:pointer; margin-left:10px;">Delete</button>
            </td>
        `;
        expenseList.appendChild(tr);
    });

    totalDisplay.innerText = `₹${total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
}

/**
 * Add or Update Expense
 */
form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('expense-id').value;
    const title = document.getElementById('title').value.trim();
    const amount = parseFloat(document.getElementById('amount').value);
    const category = document.getElementById('category').value;
    const date = document.getElementById('date').value;

    // --- Validations ---
    if (!title) return alert("Please enter a description for the transaction.");
    if (amount <= 0 || isNaN(amount)) return alert("Please enter a valid positive amount.");
    
    const selectedDate = new Date(date);
    const today = new Date();
    today.setHours(23, 59, 59, 999); 
    if (selectedDate > today) return alert("Transaction date cannot be in the future.");

    const payload = { title, amount, category, date };
    const method = id ? 'PUT' : 'POST';
    const url = id ? `/expenses/${id}` : '/expenses';

    try {
        const response = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (response.ok) {
            form.reset();
            document.getElementById('expense-id').value = '';
            submitBtn.innerText = 'Save Transaction';
            loadExpenses(); // Reload data to update table and chart
        } else {
            alert("Failed to save transaction. Please try again.");
        }
    } catch (err) {
        console.error("Error saving expense:", err);
        alert("An error occurred while saving the transaction.");
    }
});

/**
 * Delete Expense
 */
async function deleteExpense(id) {
    if (confirm('Are you sure you want to delete this transaction?')) {
        try {
            await fetch(`/expenses/${id}`, { method: 'DELETE' });
            loadExpenses(); // Reload data to update table and chart
        } catch (err) {
            console.error("Error deleting expense:", err);
            alert("An error occurred while deleting the transaction.");
        }
    }
}

/**
 * Populate form for editing
 */
window.prepareEdit = function(exp) {
    document.getElementById('expense-id').value = exp.id;
    document.getElementById('title').value = exp.title;
    document.getElementById('amount').value = exp.amount;
    document.getElementById('category').value = exp.category;
    document.getElementById('date').value = exp.date;
    
    submitBtn.innerText = 'Update Transaction';
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

/**
 * Helper to format date display (YYYY-MM-DD to DD MMM YYYY)
 */
function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

/**
 * Reset Filter logic
 */
window.resetFilters = function() {
    document.getElementById('filter-start').value = '';
    document.getElementById('filter-end').value = '';
    loadExpenses();
};

/**
 * Chart.js Integration
 */
function initChart(expenses) {
    const ctx = document.getElementById('categoryChart').getContext('2d');
    
    // Group expenses by category
    const categorySums = expenses.reduce((acc, expense) => {
        acc[expense.category] = (acc[expense.category] || 0) + expense.amount;
        return acc;
    }, {});

    const labels = Object.keys(categorySums);
    const data = Object.values(categorySums);
    const backgroundColors = labels.map(label => categoryColors[label] || '#cccccc'); // Fallback color

    // Hide/show empty state for chart
    if (data.length === 0) {
        noChartDataMessage.style.display = 'block';
        ctx.canvas.style.display = 'none';
    } else {
        noChartDataMessage.style.display = 'none';
        ctx.canvas.style.display = 'block';
    }

    categoryChart = new Chart(ctx, {
        type: 'doughnut', // Changed to doughnut
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: backgroundColors,
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false, // Allows chart to resize properly
            plugins: {
                legend: {
                    position: 'right', // Legend on the right side
                    labels: {
                        font: {
                            family: 'Plus Jakarta Sans',
                            size: 14
                        }
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            let label = context.label || '';
                            if (label) {
                                label += ': ';
                            }
                            if (context.parsed !== null) {
                                label += `₹${context.parsed.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                            }
                            return label;
                        }
                    }
                }
            }
        }
    });
}

function updateChart(expenses) {
    if (categoryChart) {
        categoryChart.destroy(); // Destroy previous chart instance
    }
    initChart(expenses); // Re-initialize with updated data
}