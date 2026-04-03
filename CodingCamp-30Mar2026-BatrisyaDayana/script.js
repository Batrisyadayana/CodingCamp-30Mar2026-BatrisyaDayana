//  State 
var balance = 0;
var spendLimit = 0;
var transactions = []; // { id, name, amount, category, date }
var categoryTotals = { Food: 0, Transport: 0, Fun: 0 };
var pieChart = null;

//  Helpers 
function $(id) { return document.getElementById(id); }

function formatMoney(n) { return "$" + n.toFixed(2); }

function getMonthKey(date) {
  return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0");
}

function getMonthLabel(key) {
  var parts = key.split("-");
  var months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return months[parseInt(parts[1]) - 1] + " " + parts[0];
}

//  Balance 
function updateBalance() {
  $("balance-display").textContent = formatMoney(balance);

  var status = $("balance-status");
  if (balance > 0) {
    status.textContent = "Balance is positive.";
    status.style.color = "#00ff99";
  } else if (balance === 0) {
    status.textContent = "Account is empty.";
    status.style.color = "#aaa";
  } else {
    status.textContent = "Balance is negative. Please contact bank.";
    status.style.color = "#ff4444";
  }
}

function setInitialBalance() {
  var input = parseFloat($("initial-balance").value);
  if (isNaN(input) || input < 0) { alert("Enter a valid starting balance."); return; }
  balance = input;
  updateBalance();
}

//  Transactions 
function addTransaction() {
  var name     = $("item-name").value.trim();
  var amount   = parseFloat($("amount").value);
  var category = $("category").value;
  var limit    = parseFloat($("spend-limit").value);

  if (!name || isNaN(amount) || amount <= 0) {
    alert("Enter a valid name and amount.");
    return;
  }

  spendLimit = isNaN(limit) ? 0 : limit;

  var tx = { id: Date.now(), name: name, amount: amount, category: category, date: new Date() };
  transactions.push(tx);

  balance -= amount;
  categoryTotals[category] += amount;

  if (spendLimit > 0 && categoryTotals[category] > spendLimit) {
    alert("Warning: " + category + " spending has exceeded your limit of " + formatMoney(spendLimit) + "!");
  }

  $("item-name").value = "";
  $("amount").value = "";

  updateBalance();
  renderTransactions();
  updateMonthlySummary();
  updateChart();
}

function deleteTransaction(id) {
  var tx = transactions.find(function(t) { return t.id === id; });
  if (!tx) return;

  balance += tx.amount;
  categoryTotals[tx.category] -= tx.amount;
  transactions = transactions.filter(function(t) { return t.id !== id; });

  updateBalance();
  renderTransactions();
  updateMonthlySummary();
  updateChart();
}

function renderTransactions() {
  var sortBy = $("sort-by").value;
  var sorted = transactions.slice();

  if (sortBy === "amount") {
    sorted.sort(function(a, b) { return b.amount - a.amount; });
  } else if (sortBy === "category") {
    sorted.sort(function(a, b) { return a.category.localeCompare(b.category); });
  }

  var list = $("transaction-list");
  list.innerHTML = "";

  sorted.forEach(function(tx) {
    var isOver = spendLimit > 0 && tx.amount > spendLimit;

    var li = document.createElement("li");
    if (isOver) li.classList.add("over-limit");

    var span = document.createElement("span");
    span.textContent = "-" + formatMoney(tx.amount) + "  " + tx.name + " [" + tx.category + "]";
    if (isOver) span.textContent += "   OVER LIMIT";

    var btn = document.createElement("button");
    btn.textContent = "Delete";
    btn.onclick = (function(id) { return function() { deleteTransaction(id); }; })(tx.id);

    li.appendChild(span);
    li.appendChild(btn);
    list.appendChild(li);
  });
}

//  Monthly Summary 
function updateMonthlySummary() {
  var monthly = {};

  transactions.forEach(function(tx) {
    var key = getMonthKey(tx.date);
    if (!monthly[key]) monthly[key] = { total: 0, categories: { Food: 0, Transport: 0, Fun: 0 } };
    monthly[key].total += tx.amount;
    monthly[key].categories[tx.category] += tx.amount;
  });

  var container = $("monthly-summary");
  container.innerHTML = "";

  if (Object.keys(monthly).length === 0) {
    container.textContent = "No transactions yet.";
    return;
  }

  Object.keys(monthly).sort().reverse().forEach(function(key) {
    var m = monthly[key];
    var div = document.createElement("div");
    div.className = "month-block";

    var title = document.createElement("p");
    title.className = "month-title";
    title.textContent = getMonthLabel(key);

    var total = document.createElement("p");
    total.className = "month-total";
    total.textContent = "Total spent: " + formatMoney(m.total);

    var cats = document.createElement("ul");
    cats.className = "month-cats";
    Object.keys(m.categories).forEach(function(cat) {
      if (m.categories[cat] > 0) {
        var li = document.createElement("li");
        li.textContent = cat + ": " + formatMoney(m.categories[cat]);
        cats.appendChild(li);
      }
    });

    div.appendChild(title);
    div.appendChild(total);
    div.appendChild(cats);
    container.appendChild(div);
  });
}

//  Chart 
function updateChart() {
  var ctx = $("pie-chart").getContext("2d");
  var labels = Object.keys(categoryTotals);
  var data = Object.values(categoryTotals);
  var total = data.reduce(function(a, b) { return a + b; }, 0);

  if (total === 0) {
    if (pieChart) { pieChart.destroy(); pieChart = null; }
    return;
  }

  if (pieChart) pieChart.destroy();

  pieChart = new Chart(ctx, {
    type: "pie",
    data: {
      labels: labels,
      datasets: [{ data: data, backgroundColor: ["#ff00ff", "#00ffff", "#ffff00"] }]
    },
    options: {
      plugins: {
        legend: {
          position: "bottom",
          labels: { color: "#fff", font: { family: "Press Start 2P", size: 9 } }
        }
      }
    }
  });
}

//  Init 
updateBalance();
updateMonthlySummary();