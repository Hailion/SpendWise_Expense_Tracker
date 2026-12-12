// SpendWise – personal expense tracker (vanilla JS + localStorage)
const STORAGE_KEY = "spendwiseExpenses";
const CATEGORIES = ["Food", "Transport", "Bills", "Shopping", "Health", "Entertainment", "Other"];

const $ = id => document.getElementById(id);
const els = {
  form: $("expense-form"), editId: $("edit-id"), description: $("description"), amount: $("amount"),
  category: $("category"), date: $("date"), error: $("form-error"), submit: $("submit-btn"), cancel: $("cancel-btn"),
  search: $("f-search"), fCategory: $("f-category"), month: $("f-month"), sort: $("f-sort"), reset: $("reset-filters"),
  list: $("expense-list"), status: $("status"), breakdown: $("breakdown"),
  total: $("total"), count: $("count"), average: $("average"), biggest: $("biggest"),
  exportBtn: $("export-btn"), clearBtn: $("clear-btn"),
};

let expenses = loadExpenses();

/* ---------- storage ---------- */
function loadExpenses() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(data) ? data : [];
  } catch (e) { return []; }
}
function saveExpenses() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses)); }
  catch (e) { els.status.textContent = "Warning: could not save to local storage."; }
}

/* ---------- helpers ---------- */
const money = n => Number(n).toFixed(2);
const today = () => new Date().toISOString().slice(0, 10);
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

function fillSelect(select, items, firstLabel) {
  select.innerHTML = "";
  if (firstLabel) select.add(new Option(firstLabel, ""));
  items.forEach(c => select.add(new Option(c, c)));
}

function getFiltered() {
  const q = els.search.value.trim().toLowerCase();
  const cat = els.fCategory.value;
  const month = els.month.value; // YYYY-MM
  let result = expenses.filter(e =>
    (!q || e.description.toLowerCase().includes(q)) &&
    (!cat || e.category === cat) &&
    (!month || e.date.startsWith(month)));
  const [key, dir] = els.sort.value.split("-");
  result.sort((a, b) => {
    const cmp = key === "amount" ? a.amount - b.amount : a.date.localeCompare(b.date);
    return dir === "asc" ? cmp : -cmp;
  });
  return result;
}

/* ---------- rendering ---------- */
function render() {
  const items = getFiltered();
  renderList(items);
  renderSummary(items);
  renderBreakdown(items);
  els.status.textContent = `Showing ${items.length} of ${expenses.length} expenses`;
}

function renderList(items) {
  els.list.innerHTML = "";
  if (!items.length) {
    const li = document.createElement("li");
    li.className = "empty";
    li.textContent = expenses.length ? "No expenses match your filters." : "No expenses yet. Add your first one above.";
    els.list.appendChild(li);
    return;
  }
  items.forEach(e => {
    const li = document.createElement("li");
    li.className = "expense";
    const info = document.createElement("div");
    info.className = "info";
    const title = document.createElement("div");
    title.className = "title";
    title.textContent = e.description;           // textContent avoids HTML injection
    const meta = document.createElement("div");
    meta.className = "meta";
    meta.textContent = `${e.category} · ${e.date}`;
    info.append(title, meta);

    const amount = document.createElement("div");
    amount.className = "amount";
    amount.textContent = money(e.amount);

    const actions = document.createElement("div");
    actions.className = "row-actions";
    const edit = document.createElement("button");
    edit.className = "mini"; edit.type = "button"; edit.textContent = "Edit";
    edit.setAttribute("aria-label", `Edit ${e.description}`);
    edit.addEventListener("click", () => startEdit(e.id));
    const del = document.createElement("button");
    del.className = "mini del"; del.type = "button"; del.textContent = "Delete";
    del.setAttribute("aria-label", `Delete ${e.description}`);
    del.addEventListener("click", () => removeExpense(e.id));
    actions.append(edit, del);

    li.append(info, amount, actions);
    els.list.appendChild(li);
  });
}

function renderSummary(items) {
  const total = items.reduce((s, e) => s + e.amount, 0);
  els.total.textContent = money(total);
  els.count.textContent = items.length;
  els.average.textContent = money(items.length ? total / items.length : 0);
  els.biggest.textContent = money(items.length ? Math.max(...items.map(e => e.amount)) : 0);
}

function renderBreakdown(items) {
  els.breakdown.innerHTML = "";
  const total = items.reduce((s, e) => s + e.amount, 0);
  const totals = {};
  items.forEach(e => { totals[e.category] = (totals[e.category] || 0) + e.amount; });
  Object.entries(totals).sort((a, b) => b[1] - a[1]).forEach(([cat, sum]) => {
    const li = document.createElement("li");
    const row = document.createElement("div");
    row.className = "row";
    const name = document.createElement("span"); name.textContent = cat;
    const val = document.createElement("span"); val.textContent = `${money(sum)} (${Math.round(sum / total * 100)}%)`;
    row.append(name, val);
    const bar = document.createElement("div"); bar.className = "bar";
    const fill = document.createElement("i"); fill.style.width = `${(sum / total) * 100}%`;
    bar.appendChild(fill);
    li.append(row, bar);
    els.breakdown.appendChild(li);
  });
  if (!items.length) {
    const li = document.createElement("li"); li.className = "empty"; li.textContent = "Nothing to show yet.";
    els.breakdown.appendChild(li);
  }
}

/* ---------- actions ---------- */
function validate() {
  const description = els.description.value.trim();
  const amount = parseFloat(els.amount.value);
  if (!description) return "Please enter a description.";
  if (!Number.isFinite(amount) || amount <= 0) return "Amount must be a number greater than 0.";
  if (!els.category.value) return "Please choose a category.";
  if (!els.date.value) return "Please pick a date.";
  return "";
}

function resetForm() {
  els.form.reset();
  els.editId.value = "";
  els.date.value = today();
  els.error.textContent = "";
  els.submit.textContent = "Add expense";
  els.cancel.hidden = true;
  $("form-title").textContent = "Add expense";
}

function startEdit(id) {
  const e = expenses.find(x => x.id === id);
  if (!e) return;
  els.editId.value = e.id;
  els.description.value = e.description;
  els.amount.value = e.amount;
  els.category.value = e.category;
  els.date.value = e.date;
  els.submit.textContent = "Save changes";
  els.cancel.hidden = false;
  $("form-title").textContent = "Edit expense";
  els.description.focus();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function removeExpense(id) {
  const e = expenses.find(x => x.id === id);
  if (!e || !confirm(`Delete "${e.description}"?`)) return;
  expenses = expenses.filter(x => x.id !== id);
  saveExpenses();
  if (els.editId.value === id) resetForm();
  render();
}

els.form.addEventListener("submit", ev => {
  ev.preventDefault();
  const problem = validate();
  if (problem) { els.error.textContent = problem; return; }
  const data = {
    description: els.description.value.trim(),
    amount: Math.round(parseFloat(els.amount.value) * 100) / 100,
    category: els.category.value,
    date: els.date.value,
  };
  if (els.editId.value) {
    expenses = expenses.map(x => x.id === els.editId.value ? { ...x, ...data } : x);
  } else {
    expenses.push({ id: newId(), ...data });
  }
  saveExpenses();
  resetForm();
  render();
});

els.cancel.addEventListener("click", resetForm);
[els.search, els.fCategory, els.month, els.sort].forEach(el => el.addEventListener("input", render));
els.reset.addEventListener("click", () => {
  els.search.value = ""; els.fCategory.value = ""; els.month.value = ""; els.sort.value = "date-desc";
  render();
});

els.clearBtn.addEventListener("click", () => {
  if (!expenses.length || !confirm("Delete ALL expenses? This cannot be undone.")) return;
  expenses = [];
  saveExpenses();
  resetForm();
  render();
});

els.exportBtn.addEventListener("click", () => {
  const items = getFiltered();
  if (!items.length) { els.status.textContent = "Nothing to export."; return; }
  const esc = v => `"${String(v).replace(/"/g, '""')}"`;
  const rows = [["Date", "Description", "Category", "Amount"], ...items.map(e => [e.date, e.description, e.category, money(e.amount)])];
  const csv = rows.map(r => r.map(esc).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url; a.download = "expenses.csv"; a.click();
  URL.revokeObjectURL(url);
});

/* ---------- init ---------- */
fillSelect(els.category, CATEGORIES, "Select category");
fillSelect(els.fCategory, CATEGORIES, "All categories");
els.date.value = today();
render();
