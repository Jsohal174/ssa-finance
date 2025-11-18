import { useState } from "react";
import { useRouter } from "next/router";
import { signOut } from "firebase/auth";
import { auth } from "../lib/firebase";
import styles from "../styles/Navbar.module.css";

export default function Navbar() {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await signOut(auth);
    router.push("/login");
  };

  return (
    <nav className={styles.navbar}>
      <div className={styles.navBrand}>
        <img src="/logo.svg" alt="SSA Logo" className={styles.logo} />
        <span className={styles.brandText}>SSA Finance Tracker</span>
      </div>

      {/* Desktop Links */}
      <div className={styles.navLinks}>
        <a href="/" className={styles.navLink}>Dashboard</a>
        <a href="/upload" className={styles.navLink}>Upload Receipts</a>
        <a href="/transactions" className={styles.navLink}>Transactions</a>
        <a href="/reimbursement-requests" className={styles.navLink}>Reimbursements</a>
        <button onClick={handleLogout} className={styles.logout}>Logout</button>
      </div>

      {/* Mobile Hamburger */}
      <div className={styles.hamburger} onClick={() => setMenuOpen(!menuOpen)}>
        ☰
      </div>

      {/* Mobile Dropdown */}
      {menuOpen && (
        <div className={styles.mobileMenu}>
          <a href="/" className={styles.navLink} onClick={() => setMenuOpen(false)}>Dashboard</a>
          <a href="/upload" className={styles.navLink} onClick={() => setMenuOpen(false)}>Upload Receipts</a>
          <a href="/transactions" className={styles.navLink} onClick={() => setMenuOpen(false)}>Transactions</a>
          <a href="/reimbursement-requests" className={styles.navLink} onClick={() => setMenuOpen(false)}>Reimbursements</a>
          <button onClick={handleLogout} className={styles.logout}>Logout</button>
        </div>
      )}
    </nav>
  );
}
