import { useEffect, useState } from "react";
import { db, auth } from "../src/lib/firebase";
import { collection, getDocs, deleteDoc, doc, updateDoc } from "firebase/firestore";
import { useRouter } from "next/router";
import Navbar from "../src/components/Navbar";
import AuthGuard from "../src/components/AuthGuard";
import styles from "../src/styles/Transactions.module.css";

export default function ReimbursementRequests() {
  const router = useRouter();
  const [reimbursements, setReimbursements] = useState([]);
  const [events, setEvents] = useState({});
  const [expandedEvents, setExpandedEvents] = useState({});
  const [selectedUser, setSelectedUser] = useState("all");
  const [users, setUsers] = useState([]);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      if (!user) router.push("/login");
    });
    fetchReimbursements();
    return () => unsubscribe();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchReimbursements = async () => {
    const snapshot = await getDocs(collection(db, "transactions"));
    let reimbursementRequests = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      // Only include transactions where reimbursement was requested
      if (data.requestReimbursement === true) {
        const date = data.date?.toDate ? data.date.toDate() : new Date(data.date);
        reimbursementRequests.push({ id: docSnap.id, ...data, date });
      }
    });
    setReimbursements(reimbursementRequests);

    // Extract unique users
    const uniqueUsers = [...new Set(reimbursementRequests.map(r => r.purchaserName).filter(Boolean))];
    setUsers(uniqueUsers);

    // Group by event
    const grouped = {};
    reimbursementRequests.forEach((r) => {
      const eventName = r.event || "Unknown Event";
      if (!grouped[eventName]) grouped[eventName] = [];
      grouped[eventName].push(r);
    });
    setEvents(grouped);
  };

  const toggleEvent = (eventName) => {
    setExpandedEvents((prev) => ({
      ...prev,
      [eventName]: !prev[eventName],
    }));
  };

  // Mark as reimbursed (removes from this list)
  const handleMarkReimbursed = async (reimbursementId) => {
    const confirmed = window.confirm("Mark this expense as reimbursed? It will be removed from this list.");
    if (!confirmed) return;

    try {
      await updateDoc(doc(db, "transactions", reimbursementId), {
        requestReimbursement: false,
        reimbursed: true,
        reimbursedAt: new Date()
      });
      alert("Expense marked as reimbursed!");
      fetchReimbursements();
    } catch (err) {
      console.error(err);
      alert("Error updating expense: " + err);
    }
  };

  // Delete a reimbursement request
  const handleDeleteRequest = async (reimbursementId) => {
    const confirmed = window.confirm("Are you sure you want to delete this reimbursement request?");
    if (!confirmed) return;

    try {
      await deleteDoc(doc(db, "transactions", reimbursementId));
      alert("✅ Reimbursement request deleted successfully!");
      fetchReimbursements();
    } catch (err) {
      console.error(err);
      alert("Error deleting reimbursement request: " + err);
    }
  };

  // Filter reimbursements by user
  const filteredReimbursements = selectedUser === "all"
    ? reimbursements
    : reimbursements.filter(r => r.purchaserName === selectedUser);

  // Group filtered reimbursements by event
  const filteredEvents = {};
  filteredReimbursements.forEach((r) => {
    const eventName = r.event || "Unknown Event";
    if (!filteredEvents[eventName]) filteredEvents[eventName] = [];
    filteredEvents[eventName].push(r);
  });

  // Calculate total
  const total = filteredReimbursements.reduce((sum, r) => sum + (parseFloat(r.amount) || 0), 0);

  return (
    <AuthGuard>
      <Navbar />
      <div className={styles.transactionsWrapper}>
        <div className={styles.header}>
          <div className={styles.filterSection}>
            <label className={styles.filterLabel}>Filter by User:</label>
            <select
              className={styles.userSelect}
              value={selectedUser}
              onChange={(e) => setSelectedUser(e.target.value)}
            >
              <option value="all">All Users</option>
              {users.map(user => (
                <option key={user} value={user}>{user}</option>
              ))}
            </select>
          </div>
        </div>

        <div className={styles.statsCard}>
          <div className={styles.statItem}>
            <span className={styles.statLabel}>Total Requests:</span>
            <span className={styles.statValue}>{filteredReimbursements.length}</span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statLabel}>Total Amount Pending:</span>
            <span className={styles.statValue}>${total.toFixed(2)} CAD</span>
          </div>
          {selectedUser !== "all" && (
            <div className={styles.statItem}>
              <span className={styles.statLabel}>Viewing:</span>
              <span className={styles.statValue}>{selectedUser}</span>
            </div>
          )}
        </div>

        <div className={styles.eventsContainer}>
          {Object.keys(filteredEvents).length === 0 && <p className={styles.noData}>No reimbursement requests found.</p>}
          {Object.keys(filteredEvents).map((eventName) => (
            <div key={eventName} className={styles.eventCard}>
              <div className={styles.eventHeader} onClick={() => toggleEvent(eventName)}>
                <h2>{eventName}</h2>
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
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredEvents[eventName].map((r) => (
                      <tr key={r.id}>
                        <td>{r.date.toLocaleDateString()}</td>
                        <td>{r.category || "-"}</td>
                        <td>${r.amount?.toFixed(2) || "0.00"}</td>
                        <td>{r.semester || "-"}</td>
                        <td>{r.paymentMethod || "-"}</td>
                        <td>{r.purchaserName || "-"}</td>
                        <td>{r.notes || "-"}</td>
                        <td>
                          {r.receiptUrl ? (
                            <a
                              href={r.receiptUrl}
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
                            className={styles.receiptButton}
                            onClick={() => handleMarkReimbursed(r.id)}
                            style={{ marginRight: '5px' }}
                          >
                            ✓ Mark Paid
                          </button>
                          <button
                            className={styles.deleteButton}
                            onClick={() => handleDeleteRequest(r.id)}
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
