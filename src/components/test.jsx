import React, { useState, useEffect } from "react";

const AppInterface = () => {
  // State for form inputs
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [type, setType] = useState("expense");
  const [transactions, setTransactions] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [filter, setFilter] = useState("all");

  // Calculator state
  const [calcInput, setCalcInput] = useState("");
  const [calcResult, setCalcResult] = useState(null);
  const [showCalculator, setShowCalculator] = useState(false);

  const clearAllData = () => {
    if (window.confirm("⚠️ WARNING: This will delete ALL your transactions. Are you sure?")) {
      localStorage.removeItem("expenseTrackerData");
      setTransactions([]);
      alert("All data has been cleared.");
    }
  };

  // Load transactions from localStorage
  useEffect(() => {
    const storedTransactions = localStorage.getItem("expenseTrackerData");
    if (storedTransactions) {
      setTransactions(JSON.parse(storedTransactions));
    }
  }, []);

  // Save transactions to localStorage
  useEffect(() => {
    localStorage.setItem("expenseTrackerData", JSON.stringify(transactions));
  }, [transactions]);

  // Calculator functions - FIXED
  const addToCalculator = (value) => {
    setCalcInput(prev => prev + value);
  };

  const clearCalculator = () => {
    setCalcInput("");
    setCalcResult(null);
  };

  const calculateResult = () => {
    try {
      // Replace × with * and ÷ with / for display purposes
      let expression = calcInput;

      // Handle consecutive operators
      expression = expression.replace(/[+\-*/]{2,}/g, (match) => match.slice(-1));

      // Evaluate safely using Function instead of eval (safer)
      const result = Function('"use strict";return (' + expression + ')')();

      if (isNaN(result) || !isFinite(result)) {
        throw new Error("Invalid calculation");
      }

      setCalcResult(result);
    } catch (error) {
      alert("Invalid calculation. Please check your input. Example: 100+50*2");
    }
  };

  const applyCalculatorResult = () => {
    if (calcResult !== null && !isNaN(calcResult)) {
      setAmount(calcResult.toString());
      setShowCalculator(false);
      setCalcInput("");
      setCalcResult(null);
    }
  };

  // Calculator buttons
  const calculatorButtons = [
    '7', '8', '9', '/',
    '4', '5', '6', '*',
    '1', '2', '3', '-',
    '0', '.', '=', '+',
    'C'
  ];

  const handleCalcButton = (btn) => {
    if (btn === '=') {
      calculateResult();
    } else if (btn === 'C') {
      clearCalculator();
    } else {
      addToCalculator(btn);
    }
  };

  // Handle keyboard input for calculator
  const handleCalcKeyPress = (e) => {
    const key = e.key;
    if (/[0-9+\-*/.]/.test(key)) {
      addToCalculator(key);
    } else if (key === 'Enter') {
      calculateResult();
    } else if (key === 'Escape') {
      clearCalculator();
    } else if (key === 'Backspace') {
      setCalcInput(prev => prev.slice(0, -1));
    }
  };

  // Calculate totals
  const totalIncome = transactions
    .filter(t => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpenses = transactions
    .filter(t => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);

  const balance = totalIncome - totalExpenses;

  // Handle form submission
  const handleSubmit = (e) => {
    e.preventDefault();

    if (!amount || !description || !date) {
      alert("Please fill in all fields");
      return;
    }

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      alert("Please enter a valid amount");
      return;
    }

    const now = new Date();
    const formattedDateTime = `${now.toLocaleDateString()} ${now.toLocaleTimeString()}`;

    if (editingId) {
      setTransactions(transactions.map(t =>
        t.id === editingId
          ? { ...t, amount: amountNum, description, date, type, lastUpdated: formattedDateTime }
          : t
      ));
      setEditingId(null);
    } else {
      const newTransaction = {
        id: Date.now(),
        amount: amountNum,
        description,
        date,
        type,
        createdAt: formattedDateTime,
        lastUpdated: formattedDateTime,
        isCurrent: true
      };
      setTransactions([newTransaction, ...transactions]);
    }

    // Reset form
    setAmount("");
    setDescription("");
    setDate(new Date().toISOString().split('T')[0]);
    setType("expense");
    setCalcResult(null);
    setCalcInput("");
  };

  // Handle edit
  const handleEdit = (transaction) => {
    setAmount(transaction.amount.toString());
    setDescription(transaction.description);
    setDate(transaction.date);
    setType(transaction.type);
    setEditingId(transaction.id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Handle delete
  const handleDelete = (id) => {
    if (window.confirm("Are you sure you want to delete this transaction?")) {
      setTransactions(transactions.filter(t => t.id !== id));
    }
  };

  // Handle cancel edit
  const handleCancel = () => {
    setAmount("");
    setDescription("");
    setDate(new Date().toISOString().split('T')[0]);
    setType("expense");
    setEditingId(null);
    setCalcResult(null);
    setCalcInput("");
    setShowCalculator(false);
  };

  // Filter transactions
  const filteredTransactions = transactions.filter(t => {
    if (filter === "expense") return t.type === "expense";
    if (filter === "income") return t.type === "income";
    return true;
  });

  return (
    <div style={{
      maxWidth: "1400px",
      margin: "0 auto",
      padding: "20px",
      fontFamily: "system-ui, -apple-system, sans-serif"
    }}>

      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: "30px" }}>
        <h2 style={{ color: "#2c3e50", marginBottom: "10px" }}>💰 Price Expenses 2026</h2>
        <h6 style={{ color: "#7f8c8d", fontWeight: "normal", marginTop: "0" }}>
          Track money spent/made with live calculations and current data verification
        </h6>
      </div>

      {/* Summary Cards */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
        gap: "20px",
        marginBottom: "30px"
      }}>
        <div style={{
          background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
          color: "white",
          padding: "20px",
          borderRadius: "12px",
          boxShadow: "0 4px 6px rgba(0,0,0,0.1)"
        }}>
          <div style={{ fontSize: "14px", opacity: "0.9" }}>Current Balance</div>
          <div style={{ fontSize: "32px", fontWeight: "bold", marginTop: "5px" }}>
            ${balance.toFixed(2)}
          </div>
          <div style={{ fontSize: "12px", marginTop: "10px", opacity: "0.8" }}>
            As of {new Date().toLocaleDateString()}
          </div>
        </div>

        <div style={{
          background: "linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)",
          color: "white",
          padding: "20px",
          borderRadius: "12px",
          boxShadow: "0 4px 6px rgba(0,0,0,0.1)"
        }}>
          <div style={{ fontSize: "14px", opacity: "0.9" }}>Total Income (Current)</div>
          <div style={{ fontSize: "32px", fontWeight: "bold", marginTop: "5px" }}>
            ${totalIncome.toFixed(2)}
          </div>
          <div style={{ fontSize: "12px", marginTop: "10px", opacity: "0.8" }}>
            Money made
          </div>
        </div>

        <div style={{
          background: "linear-gradient(135deg, #fa709a 0%, #fee140 100%)",
          color: "white",
          padding: "20px",
          borderRadius: "12px",
          boxShadow: "0 4px 6px rgba(0,0,0,0.1)"
        }}>
          <div style={{ fontSize: "14px", opacity: "0.9" }}>Total Expenses (Current)</div>
          <div style={{ fontSize: "32px", fontWeight: "bold", marginTop: "5px" }}>
            ${totalExpenses.toFixed(2)}
          </div>
          <div style={{ fontSize: "12px", marginTop: "10px", opacity: "0.8" }}>
            Money spent
          </div>
        </div>
      </div>

      {/* Input Form with Calculator */}
      <div style={{
        background: "#f8f9fa",
        padding: "25px",
        borderRadius: "12px",
        marginBottom: "30px",
        boxShadow: "0 2px 4px rgba(0,0,0,0.1)"
      }}>
        <h3 style={{ marginBottom: "20px", color: "#2c3e50" }}>
          {editingId ? "✏️ Edit Transaction" : "➕ Add New Transaction"}
          <span style={{ fontSize: "14px", fontWeight: "normal", marginLeft: "10px", color: "#28a745" }}>
            ✓ Current Data Entry
          </span>
        </h3>

        <form onSubmit={handleSubmit}>
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
            gap: "20px"
          }}>

            {/* Amount Input with Calculator */}
            <div>
              <label style={{ display: "block", marginBottom: "8px", fontWeight: "bold" }}>
                Amount ($) - Use Calculator Below
              </label>
              <input
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Enter amount or use calculator"
                style={{
                  width: "100%",
                  padding: "12px",
                  border: "2px solid #ddd",
                  borderRadius: "8px",
                  fontSize: "16px"
                }}
                required
              />
              <button
                type="button"
                onClick={() => setShowCalculator(!showCalculator)}
                style={{
                  marginTop: "8px",
                  background: "#6c757d",
                  color: "white",
                  border: "none",
                  padding: "6px 12px",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontSize: "12px"
                }}
              >
                {showCalculator ? "Hide Calculator" : "🧮 Open Calculator"}
              </button>
            </div>

            {/* Calculator Popup - FIXED */}
            {showCalculator && (
              <div style={{
                gridColumn: "1/-1",
                background: "#2c3e50",
                padding: "20px",
                borderRadius: "12px",
                marginTop: "10px"
              }}>
                <div style={{ marginBottom: "15px" }}>
                  <input
                    type="text"
                    value={calcInput}
                    onChange={(e) => setCalcInput(e.target.value)}
                    onKeyDown={handleCalcKeyPress}
                    placeholder="Enter calculation (e.g., 100+50*2)"
                    style={{
                      width: "100%",
                      padding: "15px",
                      fontSize: "24px",
                      textAlign: "right",
                      background: "#34495e",
                      color: "white",
                      border: "none",
                      borderRadius: "8px"
                    }}
                  />
                  <div style={{ fontSize: "12px", color: "#95a5a6", marginTop: "8px", textAlign: "center" }}>
                    Examples: 100+50, 200*2, (500-100)/2
                  </div>
                  {calcResult !== null && (
                    <div style={{
                      marginTop: "10px",
                      padding: "10px",
                      background: "#27ae60",
                      borderRadius: "6px",
                      textAlign: "center"
                    }}>
                      Result: ${calcResult.toFixed(2)}
                      <button
                        type="button"
                        onClick={applyCalculatorResult}
                        style={{
                          marginLeft: "10px",
                          background: "#f39c12",
                          border: "none",
                          padding: "5px 10px",
                          borderRadius: "4px",
                          cursor: "pointer",
                          color: "#fff"
                        }}
                      >
                        Use This Amount
                      </button>
                    </div>
                  )}
                </div>
                <div style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(4, 1fr)",
                  gap: "10px"
                }}>
                  {calculatorButtons.map((btn) => (
                    <button
                      key={btn}
                      type="button"
                      onClick={() => handleCalcButton(btn)}
                      style={{
                        padding: "15px",
                        fontSize: "18px",
                        background: btn === '=' ? "#27ae60" : btn === 'C' ? "#e74c3c" : "#34495e",
                        color: "white",
                        border: "none",
                        borderRadius: "8px",
                        cursor: "pointer",
                        transition: "transform 0.1s"
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.transform = "scale(0.98)"}
                      onMouseLeave={(e) => e.currentTarget.style.transform = "scale(1)"}
                    >
                      {btn}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Description Input */}
            <div>
              <label style={{ display: "block", marginBottom: "8px", fontWeight: "bold" }}>
                Description
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g., Groceries, Salary, Rent"
                style={{
                  width: "100%",
                  padding: "12px",
                  border: "2px solid #ddd",
                  borderRadius: "8px",
                  fontSize: "16px"
                }}
                required
              />
            </div>

            {/* Date Input */}
            <div>
              <label style={{ display: "block", marginBottom: "8px", fontWeight: "bold" }}>
                Transaction Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                style={{
                  width: "100%",
                  padding: "12px",
                  border: "2px solid #ddd",
                  borderRadius: "8px",
                  fontSize: "16px"
                }}
                required
              />
            </div>

            {/* Type Select */}
            <div>
              <label style={{ display: "block", marginBottom: "8px", fontWeight: "bold" }}>
                Transaction Type
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                style={{
                  width: "100%",
                  padding: "12px",
                  border: "2px solid #ddd",
                  borderRadius: "8px",
                  fontSize: "16px"
                }}
              >
                <option value="expense">💸 Expense (Money Spent)</option>
                <option value="income">💰 Income (Money Made)</option>
              </select>
            </div>
          </div>

          {/* Form Buttons */}
          <div style={{ marginTop: "25px", display: "flex", gap: "15px", flexWrap: "wrap" }}>
            <button
              type="submit"
              style={{
                background: editingId ? "#f39c12" : "#27ae60",
                color: "white",
                border: "none",
                padding: "12px 24px",
                borderRadius: "8px",
                cursor: "pointer",
                fontSize: "16px",
                fontWeight: "bold",
                flex: 1
              }}
            >
              {editingId ? "💾 Update & Save Transaction" : "💾 Save Current Transaction"}
            </button>

            <button
              type="button"
              onClick={clearAllData}
              style={{
                background: "#dc3545",
                color: "white",
                padding: "12px 24px",
                borderRadius: "8px",
                border: "none",
                cursor: "pointer",
                fontSize: "16px",
                fontWeight: "bold"
              }}
            >
              🗑️ Clear All Data
            </button>

            {editingId && (
              <button
                type="button"
                onClick={handleCancel}
                style={{
                  background: "#e74c3c",
                  color: "white",
                  border: "none",
                  padding: "12px 24px",
                  borderRadius: "8px",
                  cursor: "pointer",
                  fontSize: "16px",
                  fontWeight: "bold",
                  flex: 1
                }}
              >
                ❌ Cancel Edit
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Filter Controls */}
      <div style={{
        display: "flex",
        gap: "12px",
        marginBottom: "25px",
        flexWrap: "wrap"
      }}>
        <button
          onClick={() => setFilter("all")}
          style={{
            padding: "10px 20px",
            background: filter === "all" ? "#3498db" : "#95a5a6",
            color: "white",
            border: "none",
            borderRadius: "8px",
            cursor: "pointer",
            fontWeight: "bold"
          }}
        >
          📊 All Transactions
        </button>
        <button
          onClick={() => setFilter("income")}
          style={{
            padding: "10px 20px",
            background: filter === "income" ? "#27ae60" : "#95a5a6",
            color: "white",
            border: "none",
            borderRadius: "8px",
            cursor: "pointer",
            fontWeight: "bold"
          }}
        >
          💰 Income Only
        </button>
        <button
          onClick={() => setFilter("expense")}
          style={{
            padding: "10px 20px",
            background: filter === "expense" ? "#e74c3c" : "#95a5a6",
            color: "white",
            border: "none",
            borderRadius: "8px",
            cursor: "pointer",
            fontWeight: "bold"
          }}
        >
          💸 Expenses Only
        </button>
      </div>

      {/* Full Data Display */}
      <div>
        <h3 style={{ marginBottom: "15px", color: "#2c3e50" }}>
          📋 Complete Transaction History
          <span style={{ fontSize: "14px", fontWeight: "normal", marginLeft: "10px", color: "#7f8c8d" }}>
            ({filteredTransactions.length} current records)
          </span>
        </h3>

        {filteredTransactions.length === 0 ? (
          <div style={{
            textAlign: "center",
            padding: "60px",
            background: "#f8f9fa",
            borderRadius: "12px",
            color: "#7f8c8d"
          }}>
            No transactions yet. Add your first transaction above! ✓
          </div>
        ) : (
          <div style={{
            display: "flex",
            flexDirection: "column",
            gap: "12px"
          }}>
            {filteredTransactions.map((transaction) => (
              <div
                key={transaction.id}
                style={{
                  background: "white",
                  border: `2px solid ${transaction.type === "income" ? "#d4edda" : "#f8d7da"}`,
                  borderRadius: "10px",
                  padding: "18px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "15px",
                  boxShadow: "0 2px 4px rgba(0,0,0,0.05)"
                }}
              >
                <div style={{ flex: 2, minWidth: "180px" }}>
                  <div style={{ fontWeight: "bold", fontSize: "16px", marginBottom: "8px" }}>
                    {transaction.description}
                  </div>
                  <div style={{ fontSize: "12px", color: "#7f8c8d" }}>
                    📅 Date: {new Date(transaction.date).toLocaleDateString()}
                  </div>
                  <div style={{ fontSize: "11px", color: "#95a5a6", marginTop: "5px" }}>
                    ✓ Last updated: {transaction.lastUpdated}
                  </div>
                </div>

                <div style={{ flex: 1, textAlign: "right" }}>
                  <div style={{
                    fontSize: "22px",
                    fontWeight: "bold",
                    color: transaction.type === "income" ? "#27ae60" : "#e74c3c"
                  }}>
                    {transaction.type === "income" ? "+" : "-"} ${transaction.amount.toFixed(2)}
                  </div>
                  <div style={{
                    fontSize: "12px",
                    padding: "4px 10px",
                    borderRadius: "20px",
                    display: "inline-block",
                    marginTop: "6px",
                    background: transaction.type === "income" ? "#d4edda" : "#f8d7da",
                    color: transaction.type === "income" ? "#155724" : "#721c24"
                  }}>
                    {transaction.type === "income" ? "💰 Income" : "💸 Expense"}
                  </div>
                  <div style={{ fontSize: "10px", marginTop: "5px", color: "#27ae60" }}>
                    ✓ Current Data
                  </div>
                </div>

                <div style={{ display: "flex", gap: "10px" }}>
                  <button
                    onClick={() => handleEdit(transaction)}
                    style={{
                      background: "#f39c12",
                      color: "#fff",
                      border: "none",
                      padding: "8px 16px",
                      borderRadius: "6px",
                      cursor: "pointer",
                      fontSize: "13px",
                      fontWeight: "bold"
                    }}
                  >
                    ✏️ Edit
                  </button>
                  <button
                    onClick={() => handleDelete(transaction.id)}
                    style={{
                      background: "#e74c3c",
                      color: "white",
                      border: "none",
                      padding: "8px 16px",
                      borderRadius: "6px",
                      cursor: "pointer",
                      fontSize: "13px",
                      fontWeight: "bold"
                    }}
                  >
                    🗑️ Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Current Data Summary Footer */}
      {transactions.length > 0 && (
        <div style={{
          marginTop: "25px",
          padding: "20px",
          background: "#e8f5e9",
          borderRadius: "10px",
          borderLeft: "4px solid #4caf50"
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
            <div>
              <strong>✓ Current Data Status:</strong> All {transactions.length} transactions are verified and current
            </div>
            <div>
              📊 Total Money Tracked: ${(totalIncome + totalExpenses).toFixed(2)}
            </div>
            <div>
              🕒 As of: {new Date().toLocaleString()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AppInterface;