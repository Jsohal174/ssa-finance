import { useEffect, useState } from "react";
import { auth, db } from "../src/lib/firebase";
import { signOut } from "firebase/auth";
import { collection, getDocs } from "firebase/firestore";
import { useRouter } from "next/router";
import { Pie, Line, Bar } from "react-chartjs-2";
import styles from "../src/styles/Dashboard.module.css";
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
} from "chart.js";
import Navbar from "../src/components/Navbar";

ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title
);

export default function Dashboard() {
  const router = useRouter();
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    categories: {},
    monthlySpending: [],
    upcomingEvents: [],
    budget: 5000,
  });
  const [timeFilter, setTimeFilter] = useState("all");
  const [selectedCategory, setSelectedCategory] = useState("all");

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      if (!user) router.push("/login");
    });
    fetchTransactions();
    return () => unsubscribe();
  }, []);

  const fetchTransactions = async () => {
    const snapshot = await getDocs(collection(db, "transactions"));
    let total = 0;
    let categories = {};
    let list = [];
    let monthlyData = {};
    let upcomingEvents = [];

    snapshot.forEach((doc) => {
      const data = doc.data();
      total += data.amount;
      categories[data.type] = (categories[data.type] || 0) + data.amount;

      const date = data.date?.toDate ? data.date.toDate() : new Date(data.date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      monthlyData[monthKey] = (monthlyData[monthKey] || 0) + data.amount;

      list.push({ id: doc.id, ...data, date });

      // Upcoming events (future dates)
      if (date >= new Date()) {
        upcomingEvents.push({ ...data, date });
      }
    });

    list.sort((a, b) => new Date(b.date) - new Date(a.date));
    upcomingEvents.sort((a, b) => new Date(a.date) - new Date(b.date));

    setTransactions(list);
    setSummary({
      total,
      categories,
      monthlySpending: Object.entries(monthlyData).map(([month, amount]) => ({ month, amount })),
      upcomingEvents,
      budget: 5000,
    });
  };

  const handleLogout = async () => {
    await signOut(auth);
    router.push("/login");
  };

  const getFilteredTransactions = () => {
    let filtered = transactions;

    if (timeFilter !== "all") {
      const now = new Date();
      const filterDate = new Date();
      switch (timeFilter) {
        case "week":
          filterDate.setDate(now.getDate() - 7);
          break;
        case "month":
          filterDate.setMonth(now.getMonth() - 1);
          break;
        case "3months":
          filterDate.setMonth(now.getMonth() - 3);
          break;
      }
      filtered = filtered.filter((t) => new Date(t.date) >= filterDate);
    }

    if (selectedCategory !== "all") {
      filtered = filtered.filter((t) => t.type === selectedCategory);
    }

    return filtered;
  };

  const filteredTransactions = getFilteredTransactions();
  const filteredTotal = filteredTransactions.reduce((sum, t) => sum + t.amount, 0);

  const pieData = {
    labels: Object.keys(summary.categories),
    datasets: [
      {
        data: Object.values(summary.categories),
        backgroundColor: ["#03194C", "#FECB00", "#4F46E5", "#06B6D4", "#10B981", "#EF4444"],
        borderWidth: 0,
        hoverOffset: 4,
      },
    ],
  };

  const lineData = {
    labels: summary.monthlySpending.map((item) => item.month),
    datasets: [
      {
        label: "Monthly Spending",
        data: summary.monthlySpending.map((item) => item.amount),
        borderColor: "#03194C",
        backgroundColor: "rgba(3, 25, 76, 0.1)",
        tension: 0.4,
        fill: true,
      },
    ],
  };

  const barData = {
    labels: Object.keys(summary.categories),
    datasets: [
      {
        label: "Category Spending",
        data: Object.values(summary.categories),
        backgroundColor: ["#03194C", "#FECB00", "#4F46E5", "#06B6D4", "#10B981", "#EF4444"],
        borderRadius: 8,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: "bottom", labels: { usePointStyle: true, padding: 20 } },
    },
  };

  return (
    <div className={styles.dashboardWrapper}>
      <Navbar></Navbar>

      <div className={styles.container}>
        {/* Top Summary Cards */}
        <div className={styles.cards}>
          <div className={styles.card}>
            <h3>Total Spent</h3>
            <p>${filteredTotal.toFixed(2)}</p>
          </div>
          <div className={styles.card}>
            <h3>Average Expense</h3>
            <p>${filteredTransactions.length ? (filteredTotal / filteredTransactions.length).toFixed(2) : 0}</p>
          </div>
          <div className={styles.card}>
            <h3>Transactions</h3>
            <p>{filteredTransactions.length}</p>
          </div>
          <div className={styles.card}>
            <h3>Expense Categories</h3>
            <p>{Object.keys(summary.categories).length}</p>
          </div>
          <div className={styles.card}>
            <h3>Budget Left</h3>
            <p>${Math.max(summary.budget - filteredTotal, 0)}</p>
          </div>
        </div>

        {/* Charts Grid */}
        <div className={styles.chartsGrid}>
          <div className={styles.chartCard}>
            <h3>Expenses by Category</h3>
            <Pie data={pieData} options={chartOptions} />
          </div>
          <div className={styles.chartCard}>
            <h3>Monthly Spending</h3>
            <Line data={lineData} options={chartOptions} />
          </div>
          <div className={styles.chartCard}>
            <h3>Category Comparison</h3>
            <Bar data={barData} options={chartOptions} />
          </div>
        </div>

        {/* Upcoming Events */}
        <div className={styles.upcomingEvents}>
          <h3>Upcoming Events</h3>
          <ul>
            {summary.upcomingEvents.slice(0, 5).map((e) => (
              <li key={e.id}>
                {e.event} - ${e.amount.toFixed(2)} on {e.date.toLocaleDateString()}
              </li>
            ))}
          </ul>
        </div>

        {/* Recent Transactions */}
        <div className={styles.tableContainer}>
          <h3>Recent Transactions</h3>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Event</th>
                <th>Category</th>
                <th>Amount</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {filteredTransactions.slice(0, 10).map((t) => (
                <tr key={t.id}>
                  <td>{t.event}</td>
                  <td>{t.type}</td>
                  <td>${t.amount.toFixed(2)}</td>
                  <td>{t.date.toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
