
import { useState, useEffect } from 'react'
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts'
import './App.css'

const defaultCategories = [
  { id: 1, name: 'Food', color: '#FF7043' },
  { id: 2, name: 'Transport', color: '#42A5F5' },
  { id: 3, name: 'Bills', color: '#AB47BC' },
  { id: 4, name: 'Shopping', color: '#EC407A' },
  { id: 5, name: 'Entertainment', color: '#FFA726' },
  { id: 6, name: 'Other', color: '#78909C' }
]

function App() {
  const [expenses, setExpenses] = useState(() =>
    JSON.parse(localStorage.getItem('expenses') || '[]')
  )

  const [categories, setCategories] = useState(() => {
    const saved = localStorage.getItem('categories')
    return saved ? JSON.parse(saved) : defaultCategories
  })

  const [showForm, setShowForm] = useState(false)
  const [showCategories, setShowCategories] = useState(false)
  const [editingId, setEditingId] = useState(null)

  const [categoryForm, setCategoryForm] = useState({
    name: '',
    color: '#42A5F5'
  })

  const [form, setForm] = useState({
    amount: '',
    category: 'Food',
    date: new Date().toISOString().slice(0, 10),
    note: ''
  })

  const [selectedMonth, setSelectedMonth] = useState(
    new Date().toISOString().slice(0, 7)
  )

  // Save expenses and categories in localStorage
  useEffect(() => {
    localStorage.setItem('expenses', JSON.stringify(expenses))
  }, [expenses])

  useEffect(() => {
    localStorage.setItem('categories', JSON.stringify(categories))
  }, [categories])

  // Calculate total expenses
  const total = expenses.reduce(
    (sum, expense) => sum + Number(expense.amount), 0
  )

  // Monthly summary calculations
  const today = new Date()

  const currentMonth =
    `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`

  const previousDate = new Date(
    today.getFullYear(),
    today.getMonth() - 1,
    1
  )

  const previousMonth =
    `${previousDate.getFullYear()}-${String(previousDate.getMonth() + 1).padStart(2, '0')}`

  const thisMonthTotal = expenses
    .filter(expense => expense.date?.startsWith(currentMonth))
    .reduce((sum, expense) => sum + Number(expense.amount), 0)

  const lastMonthTotal = expenses
    .filter(expense => expense.date?.startsWith(previousMonth))
    .reduce((sum, expense) => sum + Number(expense.amount), 0)

  const percentageChange = lastMonthTotal > 0
    ? ((thisMonthTotal - lastMonthTotal) / lastMonthTotal) * 100
    : null

  // Category breakdown data
  const monthlyExpenses = expenses.filter(
    expense => expense.date?.startsWith(selectedMonth)
  )

  const categoryData = categories
    .map(category => {
      const amount = monthlyExpenses
        .filter(expense => expense.category === category.name)
        .reduce((sum, expense) => sum + Number(expense.amount), 0)

      return {
        name: category.name,
        value: amount,
        color: category.color
      }
    })
    .filter(category => category.value > 0)

  const categoryTotal = categoryData.reduce(
    (sum, category) => sum + category.value, 0
  )

  // Last six months spending trend
  const monthlyTrendData = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(
      today.getFullYear(),
      today.getMonth() - 5 + index,
      1
    )

    const monthKey =
      `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`

    const monthTotal = expenses
      .filter(expense => expense.date?.startsWith(monthKey))
      .reduce((sum, expense) => sum + Number(expense.amount), 0)

    return {
      month: date.toLocaleString('en-IN', {
        month: 'short',
        year: 'numeric'
      }),
      amount: monthTotal
    }
  })

  // Add expense
  function addExpense(e) {
    e.preventDefault()

    if (!form.amount || Number(form.amount) <= 0) {
      alert('Please enter an amount greater than zero')
      return
    }

    const newExpense = {
      id: Date.now(),
      ...form
    }

    setExpenses([...expenses, newExpense])

    setForm({
      amount: '',
      category: categories[0]?.name || '',
      date: new Date().toISOString().slice(0, 10),
      note: ''
    })

    setShowForm(false)
  }

  // Delete expense
  function deleteExpense(id) {
    if (window.confirm('Are you sure you want to delete this expense?')) {
      setExpenses(expenses.filter(item => item.id !== id))
    }
  }

  // Export expenses as CSV
  function exportCSV() {
    if (expenses.length === 0) {
      alert('No expenses available to export!')
      return
    }

    const headers = ['Category', 'Amount', 'Date', 'Note']

    const rows = expenses.map(expense => [
      expense.category,
      expense.amount,
      expense.date,
      expense.note || ''
    ])

    const escapeCSV = value =>
      `"${String(value ?? '').replace(/"/g, '""')}"`

    const csvContent = [
      headers.map(escapeCSV).join(','),
      ...rows.map(row => row.map(escapeCSV).join(','))
    ].join('\n')

    const blob = new Blob(
      ['\uFEFF' + csvContent],
      { type: 'text/csv;charset=utf-8;' }
    )

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = 'expense-tracker.csv'

    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    URL.revokeObjectURL(url)
  }

  // Add or update category
  function saveCategory(e) {
    e.preventDefault()

    const name = categoryForm.name.trim()

    if (!name) {
      alert('Please enter a category name')
      return
    }

    const duplicate = categories.some(
      category =>
        category.name.toLowerCase() === name.toLowerCase() &&
        category.id !== editingId
    )

    if (duplicate) {
      alert('This category already exists')
      return
    }

    if (editingId !== null) {
      const oldCategory = categories.find(
        category => category.id === editingId
      )

      setCategories(categories.map(category =>
        category.id === editingId
          ? { ...category, name, color: categoryForm.color }
          : category
      ))

      if (oldCategory) {
        setExpenses(expenses.map(expense =>
          expense.category === oldCategory.name
            ? { ...expense, category: name }
            : expense
        ))

        if (form.category === oldCategory.name) {
          setForm({ ...form, category: name })
        }
      }
    } else {
      setCategories([
        ...categories,
        {
          id: Date.now(),
          name,
          color: categoryForm.color
        }
      ])
    }

    setCategoryForm({ name: '', color: '#42A5F5' })
    setEditingId(null)
  }

  // Edit category
  function editCategory(category) {
    setCategoryForm({
      name: category.name,
      color: category.color
    })

    setEditingId(category.id)
  }

  // Delete category
  function deleteCategory(id) {
    const category = categories.find(item => item.id === id)

    if (!category) return

    const inUse = expenses.some(
      expense => expense.category === category.name
    )

    if (inUse) {
      alert(
        'This category is being used by existing expenses. Please reassign or delete those expenses first.'
      )
      return
    }

    if (categories.length <= 1) {
      alert('At least one category must remain.')
      return
    }

    if (window.confirm(`Delete the ${category.name} category?`)) {
      setCategories(categories.filter(item => item.id !== id))

      if (editingId === id) {
        setEditingId(null)
        setCategoryForm({ name: '', color: '#42A5F5' })
      }
    }
  }

  return (
    <div className="app">

      {/* Navigation */}
      <nav className="navbar">
        <h2>💰 Expense Tracker</h2>

        <div>
          <button onClick={() => setShowCategories(!showCategories)}>
            Manage Categories
          </button>

          <button onClick={exportCSV}>
            Export CSV
          </button>

          <button onClick={() => setShowForm(true)}>
            + Add Expense
          </button>
        </div>
      </nav>

      <main className="dashboard">

        <h1>Welcome to your Expense Tracker!</h1>
        <p>Track your spending and manage your money wisely.</p>

        {/* Total Expenses */}
        <div className="summary">
          <div>
            <p>Total Expenses</p>
            <h1>₹{total.toLocaleString('en-IN')}</h1>
            <span>{expenses.length} transactions recorded</span>
          </div>

          <div className="summary-icon">₹</div>
        </div>

        {/* Monthly Summary */}
        <div className="monthly-summary">
          <div>
            <h2>Monthly Summary</h2>

            <p>This Month</p>
            <h1>₹{thisMonthTotal.toLocaleString('en-IN')}</h1>

            <p>
              Last Month: ₹{lastMonthTotal.toLocaleString('en-IN')}
            </p>

            {percentageChange === null ? (
              <span>No previous-month spending to compare</span>
            ) : (
              <span className={
                percentageChange > 0
                  ? 'increase'
                  : percentageChange < 0
                    ? 'decrease'
                    : ''
              }>
                {percentageChange > 0
                  ? `Increased by ${percentageChange.toFixed(1)}%`
                  : percentageChange < 0
                    ? `Decreased by ${Math.abs(percentageChange).toFixed(1)}%`
                    : 'No change compared with last month'}
              </span>
            )}
          </div>
        </div>

        {/* Category Breakdown */}
        <section className="transactions">
          <h2>Category Breakdown</h2>

          <label>Select Month</label>

          <input
            type="month"
            value={selectedMonth}
            onChange={e => setSelectedMonth(e.target.value)}
          />

          {categoryData.length === 0 ? (
            <p className="empty">
              No expenses recorded for this month.
              Add expenses to view the category breakdown.
            </p>
          ) : (
            <>
              <h3>
                Total Spending: ₹{categoryTotal.toLocaleString('en-IN')}
              </h3>

              <div style={{ width: '100%', height: 320 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={105}
                      innerRadius={55}
                      paddingAngle={3}
                      label={({ name, percent }) =>
                        `${name} ${(percent * 100).toFixed(1)}%`
                      }
                    >
                      {categoryData.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={entry.color}
                        />
                      ))}
                    </Pie>

                    <Tooltip
                      formatter={value =>
                        `₹${Number(value).toLocaleString('en-IN')}`
                      }
                    />

                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </>
          )}
        </section>

        {/* Monthly Spending Trend */}
        <section className="transactions">
          <h2>Monthly Spending Trend</h2>

          <p>Expense comparison for the last 6 months</p>

          <div style={{ width: '100%', height: 350 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={monthlyTrendData}
                margin={{
                  top: 20,
                  right: 20,
                  left: 10,
                  bottom: 10
                }}
              >
                <CartesianGrid strokeDasharray="3 3" />

                <XAxis dataKey="month" />

                <YAxis
                  tickFormatter={value => `₹${value}`}
                />

                <Tooltip
                  formatter={value => [
                    `₹${Number(value).toLocaleString('en-IN')}`,
                    'Expenses'
                  ]}
                />

                <Legend />

                <Bar
                  dataKey="amount"
                  name="Monthly Expenses"
                  fill="#4169c1"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Category Management */}
        {showCategories && (
          <section className="form-card">
            <h2>Category Management</h2>

            <form onSubmit={saveCategory}>
              <label>Category Name</label>

              <input
                type="text"
                placeholder="Enter category name"
                value={categoryForm.name}
                onChange={e =>
                  setCategoryForm({
                    ...categoryForm,
                    name: e.target.value
                  })
                }
                required
              />

              <label>Choose Category Colour</label>

              <input
                type="color"
                value={categoryForm.color}
                onChange={e =>
                  setCategoryForm({
                    ...categoryForm,
                    color: e.target.value
                  })
                }
              />

              <div className="form-buttons">
                <button type="submit">
                  {editingId !== null ? 'Update Category' : 'Add Category'}
                </button>

                {editingId !== null && (
                  <button
                    type="button"
                    className="cancel"
                    onClick={() => {
                      setEditingId(null)
                      setCategoryForm({ name: '', color: '#42A5F5' })
                    }}
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>

            <h3>Available Categories</h3>

            {categories.map(category => (
              <div
                key={category.id}
                className="category-item"
              >
                <span
                  className="category-color"
                  style={{ backgroundColor: category.color }}
                />

                <strong>{category.name}</strong>

                <button onClick={() => editCategory(category)}>
                  Edit
                </button>

                <button
                  className="delete"
                  onClick={() => deleteCategory(category.id)}
                >
                  Delete
                </button>
              </div>
            ))}
          </section>
        )}

        {/* Add Expense Form */}
        {showForm && (
          <div className="form-card">
            <h2>Add New Expense</h2>

            <form onSubmit={addExpense}>
              <label>Amount (₹)</label>

              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                placeholder="Enter amount"
                value={form.amount}
                onChange={e =>
                  setForm({ ...form, amount: e.target.value })
                }
              />

              <label>Category</label>

              <select
                value={form.category}
                onChange={e =>
                  setForm({ ...form, category: e.target.value })
                }
                required
              >
                {categories.map(category => (
                  <option key={category.id} value={category.name}>
                    {category.name}
                  </option>
                ))}
              </select>

              <label>Date</label>

              <input
                type="date"
                required
                value={form.date}
                onChange={e =>
                  setForm({ ...form, date: e.target.value })
                }
              />

              <label>Note</label>

              <input
                type="text"
                maxLength="120"
                placeholder="Enter a description"
                value={form.note}
                onChange={e =>
                  setForm({ ...form, note: e.target.value })
                }
              />

              <div className="form-buttons">
                <button type="submit">Save Expense</button>

                <button
                  type="button"
                  className="cancel"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Recent Transactions */}
        <section className="transactions">
          <h2>Recent Transactions</h2>

          {expenses.length === 0 ? (
            <p className="empty">
              No expenses added yet. Click Add Expense to begin!
            </p>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Note</th>
                    <th>Date</th>
                    <th>Amount</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {[...expenses]
                    .sort((a, b) => b.date.localeCompare(a.date))
                    .map(expense => (
                      <tr key={expense.id}>
                        <td>{expense.category}</td>
                        <td>{expense.note || '-'}</td>
                        <td>{expense.date}</td>

                        <td>
                          ₹{Number(expense.amount).toLocaleString('en-IN')}
                        </td>

                        <td>
                          <button
                            className="delete"
                            onClick={() => deleteExpense(expense.id)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

      </main>
    </div>
  )
}

export default App
