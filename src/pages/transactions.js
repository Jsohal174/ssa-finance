import { useEffect, useState } from "react";
import { db, auth } from "../lib/firebase";
import { collection, getDocs, deleteDoc, doc } from "firebase/firestore";
import { useRouter } from "next/router";
import Navbar from "../components/Navbar";
import AuthGuard from "../components/AuthGuard";
import styles from "../styles/Transactions.module.css";

export default function Transactions() {
  const router = useRouter();
  const [transactions, setTransactions] = useState([]);
  const [events, setEvents] = useState({});
  const [expandedEvents, setExpandedEvents] = useState({});

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      if (!user) router.push("/login");
    });
    fetchTransactions();
    return () => unsubscribe();
  }, []);

  const fetchTransactions = async () => {
    const snapshot = await getDocs(collection(db, "transactions"));
    let txns = [];
    snapshot.forEach((doc) => {
      const data = doc.data();
      const date = data.date?.toDate ? data.date.toDate() : new Date(data.date);
      txns.push({ id: doc.id, ...data, date });
    });
    setTransactions(txns);

    // Group by event
    const grouped = {};
    txns.forEach((t) => {
      const eventName = t.event || "Unknown Event";
      if (!grouped[eventName]) grouped[eventName] = [];
      grouped[eventName].push(t);
    });
    setEvents(grouped);
  };

  const toggleEvent = (eventName) => {
    setExpandedEvents((prev) => ({
      ...prev,
      [eventName]: !prev[eventName],
    }));
  };

  // Delete a single transaction
  const handleDeleteTransaction = async (txnId) => {
    const confirmed = window.confirm("Are you sure you want to delete this expense?");
    if (!confirmed) return;

    try {
      await deleteDoc(doc(db, "transactions", txnId));
      alert("✅ Expense deleted successfully!");
      fetchTransactions();
    } catch (err) {
      console.error(err);
      alert("Error deleting expense: " + err);
    }
  };

  // Delete entire event category
  const handleDeleteEvent = async (eventName) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete all expenses under "${eventName}"?`
    );
    if (!confirmed) return;

    try {
      const txnsToDelete = events[eventName];
      for (let t of txnsToDelete) {
        await deleteDoc(doc(db, "transactions", t.id));
      }
      alert(`✅ All expenses for "${eventName}" deleted successfully!`);
      fetchTransactions();
    } catch (err) {
      console.error(err);
      alert("Error deleting event: " + err);
    }
  };

  return (
    <AuthGuard>
      <Navbar />
      <div className={styles.transactionsWrapper}>
        <div className={styles.eventsContainer}>
          {Object.keys(events).length === 0 && <p>No transactions yet.</p>}
          {Object.keys(events).map((eventName) => (
            <div key={eventName} className={styles.eventCard}>
              <div className={styles.eventHeader} onClick={() => toggleEvent(eventName)}>
                <h2>{eventName}</h2>
                {/* <span>{expandedEvents[eventName] ? "▼" : "►"}</span> */}
                <button
                  className={styles.deleteButton}
                  onClick={() => handleDeleteEvent(eventName)}
                >
                  - 
                </button>
              </div>
              {expandedEvents[eventName] && (
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Category</th>
                      <th>Amount</th>
                      <th>Semester</th>
                      <th>Payment Method</th>
                      <th>Purchaser</th>
                      <th>Notes</th>
                      <th>Receipt</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {events[eventName].map((t) => (
                      <tr key={t.id}>
                        <td>{t.date.toLocaleDateString()}</td>
                        <td>{t.category || "-"}</td>
                        <td>${t.amount?.toFixed(2) || "0.00"}</td>
                        <td>{t.semester || "-"}</td>
                        <td>{t.paymentMethod || "-"}</td>
                        <td>{t.purchaserName || "-"}</td>
                        <td>{t.notes || "-"}</td>
                        <td>
                          {t.receiptUrl ? (
                            <a
                              href={t.receiptUrl}
                              target="_blank"
                              rel="noreferrer"
                              className={styles.receiptButton}
                            >
                              View Receipt
                            </a>
                          ) : "-"}
                        </td>
                        <td>
                          <button
                            className={styles.deleteButton}
                            onClick={() => handleDeleteTransaction(t.id)}
                          >
                            -
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          ))}
        </div>
      </div>
    </AuthGuard>
  );
}
