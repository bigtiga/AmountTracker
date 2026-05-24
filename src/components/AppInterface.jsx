import { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, addDoc, getDocs, deleteDoc, doc, query, orderBy, writeBatch, updateDoc } from 'firebase/firestore';

function ExpenseTracker() {
  const [theme, setTheme] = useState('dark');
  const [expenses, setExpenses] = useState([]);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('food');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [type, setType] = useState('expense');
  const [saveToCloud, setSaveToCloud] = useState(true);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [showCalculator, setShowCalculator] = useState(false);
  const [calculatorInput, setCalculatorInput] = useState('');
  const [addingToId, setAddingToId] = useState(null);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  const themes = {
    dark: { backgroundColor: "#0a0a0a", color: "#ffffff" },
    light: { backgroundColor: "#f5f5f5", color: "#111111" },
    some: { backgroundColor: "#1a2a3a", color: "#f0f0f0" }
  };

  const categories = [
    { id: 'food', label: '🍔 Food', icon: '🍔' },
    { id: 'gas', label: '⛽ Gas', icon: '⛽' },
    { id: 'groceries', label: '🛒 Groceries', icon: '🛒' },
    { id: 'entertainment', label: '🎬 Entertainment', icon: '🎬' },
    { id: 'bills', label: '📄 Bills', icon: '📄' },
    { id: 'salary', label: '💼 Salary', icon: '💼' },
    { id: 'other', label: '📌 Other', icon: '📌' }
  ];

  // Calculator buttons
  const calculatorButtons = [
    '7', '8', '9', '/',
    '4', '5', '6', '*',
    '1', '2', '3', '-',
    '0', '.', '=', '+',
    'C'
  ];

  // Handle window resize for mobile detection
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      if (saveToCloud) {
        const q = query(collection(db, 'transactions'), orderBy('date', 'desc'));
        const querySnapshot = await getDocs(q);
        const transactions = [];
        querySnapshot.forEach((doc) => {
          transactions.push({ id: doc.id, ...doc.data() });
        });
        setExpenses(transactions);
      } else {
        const saved = localStorage.getItem('expenses');
        if (saved) setExpenses(JSON.parse(saved));
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveToLocal = (data) => {
    localStorage.setItem('expenses', JSON.stringify(data));
  };

  // Fixed calculator function
  const handleCalculatorPress = (value) => {
    if (value === 'C') {
      setCalculatorInput('');
      setAmount('');
      return;
    }

    if (value === '=') {
      try {
        let expression = calculatorInput;
        // Handle consecutive operators
        if (/[+\-*/]$/.test(expression)) {
          expression = expression.slice(0, -1);
        }
        // Use Function constructor for safer evaluation
        const result = Function(`"use strict"; return (${expression})`)();
        if (!isNaN(result) && isFinite(result)) {
          const rounded = Math.round(result * 100) / 100;
          setCalculatorInput(rounded.toString());
          setAmount(rounded.toString());
        } else {
          setCalculatorInput('Error');
          setTimeout(() => setCalculatorInput(''), 1000);
        }
      } catch (err) {
        setCalculatorInput('Error');
        setTimeout(() => setCalculatorInput(''), 1000);
      }
      return;
    }

    // Handle operators - don't allow multiple consecutive operators
    const lastChar = calculatorInput.slice(-1);
    const isOperator = (char) => ['+', '-', '*', '/'].includes(char);

    if (isOperator(value) && isOperator(lastChar)) {
      // Replace last operator with new one
      setCalculatorInput(calculatorInput.slice(0, -1) + value);
      return;
    }

    const newInput = calculatorInput + value;
    setCalculatorInput(newInput);

    // Update amount with the last number entered
    const numbers = newInput.match(/(\d+\.?\d*)$/);
    if (numbers && !isNaN(parseFloat(numbers[0]))) {
      setAmount(numbers[0]);
    }
  };

  // Show calculator when amount input is focused or value changes
  const handleAmountFocus = () => {
    setShowCalculator(true);
  };

  const handleAmountChange = (e) => {
    const value = e.target.value;
    setAmount(value);
    setCalculatorInput(value);
    if (value && value !== '') {
      setShowCalculator(true);
    }
  };

  const startEditing = (transaction) => {
    setEditingId(transaction.id);
    setAmount(transaction.amount.toString());
    setCalculatorInput(transaction.amount.toString());
    setCategory(transaction.category);
    setDescription(transaction.description);
    setDate(transaction.date);
    setType(transaction.type);
    setShowCalculator(true);
  };

  const startAddMore = (transaction) => {
    setAddingToId(transaction.id);
    setCalculatorInput('');
    setAmount('');
    setShowCalculator(true);
  };

  const addMoreAmount = async () => {
    if (!amount || amount <= 0) {
      alert('Please enter an amount to add');
      return;
    }

    const transactionToUpdate = expenses.find(exp => exp.id === addingToId);
    if (!transactionToUpdate) return;

    const newTotal = transactionToUpdate.amount + parseFloat(amount);

    setLoading(true);
    try {
      if (saveToCloud) {
        await updateDoc(doc(db, 'transactions', addingToId), { amount: newTotal, updatedAt: new Date().toISOString() });
        const updatedExpenses = expenses.map(exp =>
          exp.id === addingToId ? { ...exp, amount: newTotal, updatedAt: new Date().toISOString() } : exp
        );
        setExpenses(updatedExpenses);
      } else {
        const updatedExpenses = expenses.map(exp =>
          exp.id === addingToId ? { ...exp, amount: newTotal, updatedAt: new Date().toISOString() } : exp
        );
        setExpenses(updatedExpenses);
        saveToLocal(updatedExpenses);
      }

      setShowCalculator(false);
      setAddingToId(null);
      setCalculatorInput('');
      setAmount('');
      alert(`Added $${amount}! New total: $${newTotal.toFixed(2)}`);
    } catch (error) {
      console.error('Error adding amount:', error);
      alert('Failed to add amount');
    } finally {
      setLoading(false);
    }
  };

  const updateTransaction = async () => {
    if (!amount || amount <= 0) return;

    setLoading(true);
    try {
      const updatedTransaction = {
        amount: parseFloat(amount),
        category,
        description: description || categories.find(c => c.id === category)?.label,
        date: date,
        type: type,
        updatedAt: new Date().toISOString()
      };

      if (saveToCloud) {
        await updateDoc(doc(db, 'transactions', editingId), updatedTransaction);
        const updatedExpenses = expenses.map(exp =>
          exp.id === editingId ? { id: editingId, ...updatedTransaction } : exp
        );
        setExpenses(updatedExpenses);
      } else {
        const updatedExpenses = expenses.map(exp =>
          exp.id === editingId ? { id: editingId, ...updatedTransaction } : exp
        );
        setExpenses(updatedExpenses);
        saveToLocal(updatedExpenses);
      }

      setAmount('');
      setDescription('');
      setCalculatorInput('');
      setEditingId(null);
      setShowCalculator(false);
      alert('Transaction updated successfully!');
    } catch (error) {
      console.error('Error updating:', error);
      alert('Failed to update transaction');
    } finally {
      setLoading(false);
    }
  };

  const addTransaction = async () => {
    if (!amount || amount <= 0) return;

    const newTransaction = {
      amount: parseFloat(amount),
      category,
      description: description || categories.find(c => c.id === category)?.label,
      date: date,
      type: type,
      createdAt: new Date().toISOString()
    };

    setLoading(true);
    try {
      if (saveToCloud) {
        const docRef = await addDoc(collection(db, 'transactions'), newTransaction);
        setExpenses([{ id: docRef.id, ...newTransaction }, ...expenses]);
      } else {
        const newExpense = { id: Date.now().toString(), ...newTransaction };
        const updated = [newExpense, ...expenses];
        setExpenses(updated);
        saveToLocal(updated);
      }
      setAmount('');
      setDescription('');
      setCalculatorInput('');
      setShowCalculator(false);
      alert('Transaction added successfully!');
    } catch (error) {
      console.error('Error adding:', error);
      alert('Failed to save transaction');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = () => {
    if (editingId) {
      updateTransaction();
    } else {
      addTransaction();
    }
  };

  const deleteTransaction = async (id) => {
    if (window.confirm('🗑️ Delete this transaction?')) {
      setLoading(true);
      try {
        if (saveToCloud) {
          await deleteDoc(doc(db, 'transactions', id));
          setExpenses(expenses.filter(exp => exp.id !== id));
        } else {
          const updated = expenses.filter(exp => exp.id !== id);
          setExpenses(updated);
          saveToLocal(updated);
        }
        if (editingId === id) {
          setEditingId(null);
          setAmount('');
          setCalculatorInput('');
        }
      } catch (error) {
        console.error('Error deleting:', error);
        alert('Failed to delete transaction');
      } finally {
        setLoading(false);
      }
    }
  };

  const cancelEditing = () => {
    setEditingId(null);
    setAmount('');
    setDescription('');
    setCalculatorInput('');
    setShowCalculator(false);
    setAddingToId(null);
  };

  const clearAllData = async () => {
    if (window.confirm('⚠️ Delete ALL transactions?')) {
      setLoading(true);
      try {
        if (saveToCloud) {
          const batch = writeBatch(db);
          const q = query(collection(db, 'transactions'));
          const snapshot = await getDocs(q);
          snapshot.forEach((doc) => batch.delete(doc.ref));
          await batch.commit();
          setExpenses([]);
        } else {
          setExpenses([]);
          localStorage.removeItem('expenses');
        }
        cancelEditing();
      } catch (error) {
        console.error('Error clearing:', error);
        alert('Failed to clear data');
      } finally {
        setLoading(false);
      }
    }
  };

  const deleteCurrentMonth = async () => {
    const currentMonth = new Date().toISOString().slice(0, 7);
    const hasCurrentMonth = expenses.some(exp => exp.date.startsWith(currentMonth));

    if (hasCurrentMonth && window.confirm(`🗓️ Delete ${currentMonth} transactions?`)) {
      setLoading(true);
      try {
        if (saveToCloud) {
          const batch = writeBatch(db);
          const q = query(collection(db, 'transactions'));
          const snapshot = await getDocs(q);
          snapshot.forEach((doc) => {
            if (doc.data().date.startsWith(currentMonth)) {
              batch.delete(doc.ref);
            }
          });
          await batch.commit();
          setExpenses(expenses.filter(exp => !exp.date.startsWith(currentMonth)));
        } else {
          const updated = expenses.filter(exp => !exp.date.startsWith(currentMonth));
          setExpenses(updated);
          saveToLocal(updated);
        }
        cancelEditing();
      } catch (error) {
        console.error('Error clearing month:', error);
        alert('Failed to clear month');
      } finally {
        setLoading(false);
      }
    }
  };

  const totalIncome = expenses.filter(exp => exp.type === 'income').reduce((sum, exp) => sum + exp.amount, 0);
  const totalExpenses = expenses.filter(exp => exp.type === 'expense').reduce((sum, exp) => sum + exp.amount, 0);
  const balance = totalIncome - totalExpenses;

  return (
    <div style={{
      maxWidth: "1400px",
      minHeight:"100vh",
      margin: "0 auto",
      padding: "15px",
      fontFamily: "system-ui, -apple-system, sans-serif",
      ...themes[theme],
    }}>

      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: "50px" }}>
        <h2 style={{ color: themes[theme].color, fontSize: "40px", margin: 0 }}>
          Price Expenses 2026 💰
        </h2>
        <p style={{
          color: theme === 'dark' ? "#aaa" : "#666",
          fontSize: "11px",
          marginTop: "4px"
        }}>
          Track and Save Your Income And Expenses From User Input.
        </p>
      </div>

    {/* Cloud Save Toggle - Aligned Right */}
    <div style={{
      display: "flex",
      justifyContent: "flex-end",
      marginBottom: "20px"
    }}>
      <div style={{
        backgroundColor: theme === 'dark' ? '#1a1a1a' : '#e8e8e8',
        borderRadius: "8px",
        padding: "6px 12px",
        display: "flex",
        gap: "12px",
        alignItems: "center",
        border: `1px solid ${theme === 'dark' ? '#333' : '#ccc'}`
      }}>
        <span style={{ fontSize: "11px" }}>
        {saveToCloud ? "☁️ Cloud Save On"  : "☁️ Cloud Save Off"}
        </span>

        <button
          onClick={() => {
            setSaveToCloud(!saveToCloud);
            setTimeout(() => loadData(), 100);
          }}
          style={{
            padding: "2px 10px",
            borderRadius: "16px",
            border: "none",
            cursor: "pointer",
            backgroundColor: saveToCloud ? "#27ae60" : "#e74c3c",
            color: "white",
            fontSize: "10px",
            fontWeight: "600"
          }}>
          {saveToCloud ? "ON" : "OFF"}
        </button>
      </div>
    </div>

      {/* Summary Cards */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(100px, 1fr))",
        gap: "8px",
        marginBottom: "30px"
      }}>
        <div style={{
          backgroundColor: theme === 'dark' ? '#1a1a1a' : '#e8e8e8',
          padding: "8px",
          borderRadius: "8px",
          textAlign: "center",
          border: `1px solid ${theme === 'dark' ? '#333' : '#ccc'}`
        }}>
          <div style={{ fontSize: "9px", opacity: 0.7 }}>Income</div>
          <div style={{ fontSize: "14px", fontWeight: "bold", color: "#27ae60" }}>
            +${totalIncome.toFixed(2)}
          </div>
        </div>
        <div style={{
          backgroundColor: theme === 'dark' ? '#1a1a1a' : '#e8e8e8',
          padding: "8px",
          borderRadius: "8px",
          textAlign: "center",
          border: `1px solid ${theme === 'dark' ? '#333' : '#ccc'}`
        }}>
          <div style={{ fontSize: "9px", opacity: 0.7 }}>Expenses</div>
          <div style={{ fontSize: "14px", fontWeight: "bold", color: "#e74c3c" }}>
            -${totalExpenses.toFixed(2)}
          </div>
        </div>
        <div style={{
          backgroundColor: theme === 'dark' ? '#1a1a1a' : '#e8e8e8',
          padding: "8px",
          borderRadius: "8px",
          textAlign: "center",
          border: `1px solid ${theme === 'dark' ? '#333' : '#ccc'}`
        }}>
          <div style={{ fontSize: "9px", opacity: 0.7 }}>Balance</div>
          <div style={{
            fontSize: "14px",
            fontWeight: "bold",
            color: balance >= 0 ? "#27ae60" : "#e74c3c"
          }}>
            ${balance.toFixed(2)}
          </div>
        </div>
      </div>

      {/* Main Grid - Responsive */}
      <div style={{
        display: "grid",
        gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr",
        gap: "12px"
      }}>

        {/* LEFT - Add Transaction Form */}
        <div style={{
          backgroundColor: theme === 'dark' ? '#1a1a1a' : '#e8e8e8',
          borderRadius: "12px",
          padding: "12px",
          border: `1px solid ${theme === 'dark' ? '#333' : '#ccc'}`
        }}>
          <h3 style={{ margin: "0 0 10px 0", fontSize: "14px" }}>
            {editingId ? '✏️ Edit' : '➕ Add New'}
          </h3>

          {/* Type Buttons */}
          <div style={{ display: "flex", gap: "6px", marginBottom: "10px" }}>
            <button
              onClick={() => setType('expense')}
              style={{
                flex: 1,
                padding: "6px",
                borderRadius: "6px",
                border: `1px solid ${type === 'expense' ? '#e74c3c' : '#ccc'}`,
                backgroundColor: type === 'expense' ? '#e74c3c' : 'transparent',
                color: type === 'expense' ? 'white' : themes[theme].color,
                cursor: "pointer",
                fontSize: "11px"
              }}
            >💸 Expense</button>
            <button
              onClick={() => setType('income')}
              style={{
                flex: 1,
                padding: "6px",
                borderRadius: "6px",
                border: `1px solid ${type === 'income' ? '#27ae60' : '#ccc'}`,
                backgroundColor: type === 'income' ? '#27ae60' : 'transparent',
                color: type === 'income' ? 'white' : themes[theme].color,
                cursor: "pointer",
                fontSize: "11px"
              }}
            >💵 Income</button>
          </div>

          {/* Calculator Display */}
          <div style={{
            textAlign: "right",
            fontSize: "12px",
            opacity: 0.7,
            marginBottom: "4px",
            minHeight: "18px",
            overflowX: "auto",
            whiteSpace: "nowrap"
          }}>
            {calculatorInput || "0"}
          </div>

          {/* Amount Input */}
          <div style={{ marginBottom: "10px" }}>
            <input
              type="number"
              value={amount}
              onChange={handleAmountChange}
              onFocus={handleAmountFocus}
              placeholder="0.00"
              disabled={loading}
              style={{
                width: "100%",
                padding: "10px",
                fontSize: "18px",
                fontWeight: "bold",
                textAlign: "center",
                borderRadius: "8px",
                border: `1px solid ${theme === 'dark' ? '#333' : '#ccc'}`,
                backgroundColor: theme === 'dark' ? '#0a0a0a' : '#fff',
                color: themes[theme].color,
                boxSizing: "border-box"
              }}
            />
          </div>

          {/* Calculator Buttons - Only show when amount input is active */}
          {showCalculator && (
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: "6px",
              marginBottom: "10px"
            }}>
              {calculatorButtons.map(btn => (
                <button
                  key={btn}
                  onClick={() => handleCalculatorPress(btn)}
                  style={{
                    padding: "10px",
                    fontSize: "16px",
                    fontWeight: "600",
                    borderRadius: "8px",
                    border: `1px solid ${theme === 'dark' ? '#444' : '#ddd'}`,
                    backgroundColor: btn === '=' ? "#27ae60" : btn === 'C' ? "#e74c3c" : theme === 'dark' ? '#2a2a2a' : '#f0f0f0',
                    color: btn === '=' || btn === 'C' ? "white" : themes[theme].color,
                    cursor: "pointer"
                  }}
                >
                  {btn}
                </button>
              ))}
            </div>
          )}

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            disabled={loading}
            style={{
              width: "100%",
              padding: "8px",
              fontSize: "12px",
              marginBottom: "8px",
              borderRadius: "6px",
              border: `1px solid ${theme === 'dark' ? '#333' : '#ccc'}`,
              backgroundColor: theme === 'dark' ? '#0a0a0a' : '#fff',
              color: themes[theme].color
            }}
          >
            {categories.map(cat => (
              <option key={cat.id} value={cat.id}>{cat.label}</option>
            ))}
          </select>

          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            disabled={loading}
            style={{
              width: "100%",
              padding: "8px",
              fontSize: "12px",
              marginBottom: "8px",
              borderRadius: "6px",
              border: `1px solid ${theme === 'dark' ? '#333' : '#ccc'}`,
              backgroundColor: theme === 'dark' ? '#0a0a0a' : '#fff',
              color: themes[theme].color,
              boxSizing: "border-box"
            }}
          />

          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description"
            disabled={loading}
            style={{
              width: "100%",
              padding: "8px",
              fontSize: "12px",
              marginBottom: "10px",
              borderRadius: "6px",
              border: `1px solid ${theme === 'dark' ? '#333' : '#ccc'}`,
              backgroundColor: theme === 'dark' ? '#0a0a0a' : '#fff',
              color: themes[theme].color,
              boxSizing: "border-box"
            }}
          />

          <div style={{ display: "flex", gap: "8px" }}>
            <button
              onClick={handleSubmit}
              disabled={loading}
              style={{
                flex: 1,
                padding: "8px",
                fontSize: "12px",
                fontWeight: "600",
                borderRadius: "6px",
                border: "none",
                backgroundColor: type === 'expense' ? "#e74c3c" : "#27ae60",
                color: "white",
                cursor: loading ? "not-allowed" : "pointer"
              }}
            >
              {loading ? '...' : (editingId ? 'Update' : 'Add')}
            </button>
            {editingId && (
              <button
                onClick={cancelEditing}
                disabled={loading}
                style={{
                  padding: "8px 12px",
                  fontSize: "12px",
                  borderRadius: "6px",
                  border: `1px solid ${theme === 'dark' ? '#555' : '#999'}`,
                  backgroundColor: "transparent",
                  color: themes[theme].color,
                  cursor: "pointer"
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </div>

        {/* RIGHT - Transaction List */}
        <div style={{
          backgroundColor: theme === 'dark' ? '#1a1a1a' : '#e8e8e8',
          borderRadius: "12px",
          padding: "12px",
          border: `1px solid ${theme === 'dark' ? '#333' : '#ccc'}`,
          display: "flex",
          flexDirection: "column"
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
            <h3 style={{ margin: 0, fontSize: "14px" }}>📋 Transactions</h3>
            {expenses.length > 0 && (
              <div style={{ display: "flex", gap: "4px" }}>
                <button
                  onClick={deleteCurrentMonth}
                  disabled={loading}
                  style={{
                    padding: "2px 6px",
                    fontSize: "9px",
                    borderRadius: "4px",
                    border: `1px solid #f39c12`,
                    backgroundColor: "transparent",
                    color: "#f39c12",
                    cursor: "pointer"
                  }}
                >Month</button>
                <button
                  onClick={clearAllData}
                  disabled={loading}
                  style={{
                    padding: "2px 6px",
                    fontSize: "9px",
                    borderRadius: "4px",
                    border: `1px solid #e74c3c`,
                    backgroundColor: "transparent",
                    color: "#e74c3c",
                    cursor: "pointer"
                  }}
                >All</button>
              </div>
            )}
          </div>

          <div style={{ maxHeight: "400px", overflowY: "auto" }}>
            {expenses.length === 0 ? (
              <div style={{ textAlign: "center", padding: "30px", opacity: 0.6, fontSize: "11px" }}>
                💸 No transactions yet
              </div>
            ) : (
              expenses.map(exp => {
                const cat = categories.find(c => c.id === exp.category);
                return (
                  <div key={exp.id} style={{
                    marginBottom: "8px",
                    padding: "8px",
                    backgroundColor: theme === 'dark' ? '#0a0a0a' : '#fff',
                    borderRadius: "8px"
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <span style={{ fontSize: "20px" }}>{cat?.icon}</span>
                        <div>
                          <div style={{ fontWeight: "600", fontSize: "12px" }}>{exp.description}</div>
                          <div style={{ fontSize: "9px", opacity: 0.6 }}>{exp.date}</div>
                        </div>
                      </div>
                      <div style={{ fontWeight: "bold", fontSize: "13px", color: exp.type === 'expense' ? "#e74c3c" : "#27ae60" }}>
                        {exp.type === 'expense' ? '-' : '+'}${exp.amount.toFixed(2)}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div style={{ display: "flex", gap: "6px", marginTop: "8px" }}>
                      <button
                        onClick={() => startAddMore(exp)}
                        disabled={loading}
                        style={{
                          flex: 1,
                          padding: "4px",
                          fontSize: "10px",
                          borderRadius: "4px",
                          border: "none",
                          backgroundColor: "#3498db",
                          color: "white",
                          cursor: "pointer"
                        }}
                      >
                        + Add More
                      </button>
                      <button
                        onClick={() => startEditing(exp)}
                        disabled={loading}
                        style={{
                          flex: 1,
                          padding: "4px",
                          fontSize: "10px",
                          borderRadius: "4px",
                          border: "none",
                          backgroundColor: "#f39c12",
                          color: "white",
                          cursor: "pointer"
                        }}
                      >
                        ✏️ Edit
                      </button>
                      <button
                        onClick={() => deleteTransaction(exp.id)}
                        disabled={loading}
                        style={{
                          padding: "4px 8px",
                          fontSize: "10px",
                          borderRadius: "4px",
                          border: "none",
                          backgroundColor: "#e74c3c",
                          color: "white",
                          cursor: "pointer"
                        }}
                      >
                        🗑
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Theme Selector */}
      <div style={{ display: "flex", justifyContent: "center", marginTop: "50px" }}>
        <div style={{
          borderRadius: "8px",
          backgroundColor: theme === 'dark' ? "#1a1a1a" : "#e8e8e8",
          padding: "6px 12px",
          border: `1px solid ${theme === 'dark' ? '#333' : '#ccc'}`
        }}>
          <div style={{ display: "inline-flex", gap: "8px" }}>
            <button onClick={() => setTheme('dark')} style={{
              background: theme === 'dark' ? '#333' : 'transparent',
              borderRadius: "6px",
              width: "30px",
              height: "30px",
              cursor: "pointer",
              fontSize: "14px",
              border: "none"
            }}>🌙</button>
            <button onClick={() => setTheme('light')} style={{
              background: theme === 'light' ? '#ddd' : 'transparent',
              borderRadius: "6px",
              width: "30px",
              height: "30px",
              cursor: "pointer",
              fontSize: "14px",
              border: "none"
            }}>☀️</button>
            <button onClick={() => setTheme('some')} style={{
              background: theme === 'some' ? '#2c3e50' : 'transparent',
              borderRadius: "6px",
              width: "30px",
              height: "30px",
              cursor: "pointer",
              fontSize: "14px",
              border: "none"
            }}>🎨</button>
          </div>
        </div>
      </div>

      {/* Calculator Modal for Adding More */}
      {showCalculator && addingToId && (
        <div style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: "rgba(0,0,0,0.8)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 1000,
          padding: "20px"
        }}>
          <div style={{
            backgroundColor: theme === 'dark' ? '#1a1a1a' : '#fff',
            borderRadius: "20px",
            padding: "20px",
            width: "100%",
            maxWidth: "300px",
            border: `1px solid ${theme === 'dark' ? '#333' : '#ccc'}`
          }}>
            <h3 style={{ margin: "0 0 15px 0", fontSize: "16px", textAlign: "center" }}>
              Add More Amount
            </h3>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Enter amount"
              autoFocus
              style={{
                width: "100%",
                padding: "12px",
                fontSize: "20px",
                textAlign: "center",
                borderRadius: "10px",
                border: `1px solid ${theme === 'dark' ? '#333' : '#ccc'}`,
                backgroundColor: theme === 'dark' ? '#0a0a0a' : '#fff',
                color: themes[theme].color,
                marginBottom: "15px",
                boxSizing: "border-box"
              }}
            />
            <div style={{ display: "flex", gap: "10px" }}>
              <button
                onClick={addMoreAmount}
                disabled={loading}
                style={{
                  flex: 1,
                  padding: "12px",
                  fontSize: "14px",
                  fontWeight: "600",
                  borderRadius: "10px",
                  border: "none",
                  backgroundColor: "#27ae60",
                  color: "white",
                  cursor: "pointer"
                }}
              >
                Add
              </button>
              <button
                onClick={() => {
                  setShowCalculator(false);
                  setAddingToId(null);
                  setAmount('');
                }}
                style={{
                  flex: 1,
                  padding: "12px",
                  fontSize: "14px",
                  fontWeight: "600",
                  borderRadius: "10px",
                  border: `1px solid ${theme === 'dark' ? '#555' : '#999'}`,
                  backgroundColor: "transparent",
                  color: themes[theme].color,
                  cursor: "pointer"
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ExpenseTracker;