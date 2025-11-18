import { useState, useEffect } from "react";
import { storage, db, auth } from "../src/lib/firebase";
import {
  ref,
  uploadBytes,
  getDownloadURL
} from "firebase/storage";
import {
  collection,
  addDoc,
  serverTimestamp,
  getDocs
} from "firebase/firestore";
import AuthGuard from "../src/components/AuthGuard";
import Navbar from "../src/components/Navbar";
import styles from "../src/styles/Upload.module.css";

export default function Upload() {
  const [file, setFile] = useState(null);
  const [events, setEvents] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState("");
  const [category, setCategory] = useState("");
  const [semester, setSemester] = useState("");
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [date, setDate] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [purchaserName, setPurchaserName] = useState("");
  const [requestReimbursement, setRequestReimbursement] = useState("");
  const [loading, setLoading] = useState(false);
  const [showThankYou, setShowThankYou] = useState(false);

  const categories = ["Food", "Transport", "Supplies", "Travel", "Equipment", "Other"];
  const paymentMethods = ["Cash", "Card", "Cheque", "E-Transfer"];
  const currentYear = new Date().getFullYear();
  const semesters = [`W${currentYear}`, `F${currentYear}`];

  const steps = [
    { label: "Event or Activity", value: selectedEvent, desc: "Select or add a new event for this expense." },
    { label: "Expense Category", value: category, desc: "Choose a category for this expense." },
    { label: "Semester", value: semester, desc: "Select the semester (e.g., F25, W25)." },
    { label: "Amount (CAD)", value: amount, desc: "Enter the total amount spent." },
    { label: "Additional Notes", value: notes, desc: "Provide extra details about the expense." },
    { label: "Date of Expense", value: date, desc: "Select the date the expense was made." },
    { label: "Payment Method", value: paymentMethod, desc: "Select how the expense was paid." },
    { label: "Purchaser Name", value: purchaserName, desc: "Enter the name of the person who paid." },
    { label: "Request Reimbursement", value: requestReimbursement, desc: "Do you want to request reimbursement for this expense?" },
    { label: "Receipt Upload", value: file, desc: "Upload a receipt image or PDF file as proof." }
  ];

  // Load distinct events from transactions
  useEffect(() => {
    const fetchEvents = async () => {
      const snapshot = await getDocs(collection(db, "transactions"));
      const allEvents = snapshot.docs.map((doc) => doc.data().event);
      const uniqueEvents = Array.from(new Set(allEvents.filter(Boolean)));
      setEvents(uniqueEvents);
    };
    fetchEvents();
  }, []);

  const handleEventChange = (e) => {
    const value = e.target.value;
    if (value === "add_new") {
      const newEvent = prompt("Enter new event name:");
      if (newEvent) {
        const trimmed = newEvent.trim();
        setEvents((prev) => [...prev, trimmed]);
        setSelectedEvent(trimmed);
      }
    } else {
      setSelectedEvent(value);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();

    const cleanEvent = selectedEvent.trim();
    const cleanAmount = amount.trim();
    const cleanCategory = category.trim();
    const cleanSemester = semester.trim();
    const cleanNotes = notes.trim();
    const cleanDate = date.trim();
    const cleanPayment = paymentMethod.trim();
    const cleanPurchaser = purchaserName.trim();
    const cleanReimbursement = requestReimbursement.trim();

    if (!cleanEvent || !cleanAmount || !cleanCategory || !cleanSemester || !cleanDate || !cleanPayment || !cleanPurchaser || !cleanReimbursement || !file) {
      return alert("⚠️ Please fill in all required fields.");
    }

    try {
      setLoading(true);

      const storageRef = ref(storage, `receipts/${Date.now()}_${file.name}`);
      await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(storageRef);

      await addDoc(collection(db, "transactions"), {
        event: cleanEvent,
        amount: parseFloat(cleanAmount),
        category: cleanCategory,
        semester: cleanSemester,
        notes: cleanNotes,
        date: cleanDate,
        paymentMethod: cleanPayment,
        purchaserName: cleanPurchaser,
        requestReimbursement: cleanReimbursement === "Yes",
        receiptUrl: downloadURL,
        uploadedAt: serverTimestamp(),
        uploadedBy: auth.currentUser?.email || "unknown",
      });

      // Show thank you modal
      setShowThankYou(true);

      // Reset form
      setFile(null);
      setSelectedEvent("");
      setCategory("");
      setSemester("");
      setAmount("");
      setNotes("");
      setDate("");
      setPaymentMethod("");
      setPurchaserName("");
      setRequestReimbursement("");
    } catch (err) {
      console.error(err);
      alert("Error uploading transaction: " + err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthGuard>
      <Navbar />
      <div className={styles.uploadWrapper}>
        <div className={styles.uploadContainer}>
          <form onSubmit={handleUpload} className={styles.form}>
            {/* File */}

            {/* Event Dropdown */}
            <div className={styles.selectWrapper}>
              <select value={selectedEvent} onChange={handleEventChange} className={styles.input}>
                <option value="">Select Event</option>
                {events.map((ev, idx) => (
                  <option key={idx} value={ev}>{ev}</option>
                  ))}
                <option value="add_new">+ Add New Event</option>
              </select>
            </div>

            {/* Category Dropdown */}
            <div className={styles.selectWrapper}>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className={styles.input}>
                <option value="">Select Category</option>
                {categories.map((c, idx) => (
                  <option key={idx} value={c}>{c}</option>
                  ))}
              </select>
            </div>

            {/* Semester Dropdown */}
            <div className={styles.selectWrapper}>
              <select value={semester} onChange={(e) => setSemester(e.target.value)} className={styles.input}>
                <option value="">Select Semester</option>
                {semesters.map((s, idx) => (
                  <option key={idx} value={s}>{s}</option>
                  ))}
              </select>
            </div>

            {/* Amount */}
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="Amount (CAD)"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={styles.input}
            />

            {/* Notes */}
            <input
              type="text"
              placeholder="Notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className={styles.input}
            />

            {/* Date */}
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={styles.input}
            />

            {/* Payment Method */}
            <div className={styles.selectWrapper}>
              <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className={styles.input}>
                <option value="">Select Payment Method</option>
                {paymentMethods.map((pm, idx) => (
                  <option key={idx} value={pm}>{pm}</option>
                ))}
              </select>
            </div>

            {/* Purchaser Name */}
            <input
              type="text"
              placeholder="Purchaser's Name"
              value={purchaserName}
              onChange={(e) => setPurchaserName(e.target.value)}
              className={styles.input}
            />

            {/* Request Reimbursement */}
            <div className={styles.selectWrapper}>
              <select value={requestReimbursement} onChange={(e) => setRequestReimbursement(e.target.value)} className={styles.input}>
                <option value="">Would you like to get reimbursed?</option>
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </select>
            </div>

            <input
              type="file"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className={styles.fileInput}
            />
            
            {/* Submit */}
            <button type="submit" className={styles.button} disabled={loading}>
              {loading ? "Uploading..." : "Upload Transaction"}
            </button>
          </form>

          {/* Right: Progress Column */}
          <div className={styles.progressColumn}>
            {steps.map((s, idx) => {
              const filled = s.value ? true : false;
              return (
                <div key={idx} className={styles.progressStep}>
                  <div
                    className={styles.dot}
                    style={{ backgroundColor: filled ? "#10B981" : "#EF4444" }}
                  />
                  <div className={styles.stepText}>
                    <strong>{s.label}</strong>
                    <p>{s.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Thank You Modal */}
        {showThankYou && (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.8)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 1000
          }}>
            <div style={{
              backgroundColor: 'white',
              borderRadius: '20px',
              padding: '40px',
              textAlign: 'center',
              maxWidth: '500px',
              boxShadow: '0 10px 40px rgba(0, 0, 0, 0.3)'
            }}>
              <img
                src="/thank-you-seva.png"
                alt="Thank you!"
                style={{
                  width: '300px',
                  height: 'auto',
                  marginBottom: '20px',
                  borderRadius: '10px'
                }}
              />
              <h2 style={{
                color: '#03194C',
                fontSize: '32px',
                marginBottom: '10px',
                fontWeight: 'bold'
              }}>Thank you for your seva!</h2>
              <p style={{
                color: '#666',
                fontSize: '18px',
                marginBottom: '30px'
              }}>Your transaction has been uploaded successfully.</p>
              <button
                onClick={() => setShowThankYou(false)}
                style={{
                  backgroundColor: '#03194C',
                  color: 'white',
                  border: 'none',
                  borderRadius: '10px',
                  padding: '15px 40px',
                  fontSize: '16px',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                  transition: 'all 0.3s'
                }}
                onMouseOver={(e) => e.target.style.backgroundColor = '#FECB00'}
                onMouseOut={(e) => e.target.style.backgroundColor = '#03194C'}
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </AuthGuard>
  );
}
