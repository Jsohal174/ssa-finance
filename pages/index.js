import { useEffect } from "react";
import { useRouter } from "next/router";
import { auth } from "../src/lib/firebase";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      if (user) {
        router.push("/dashboard"); // logged-in users go to dashboard
      } else {
        router.push("/login"); // otherwise, go to login
      }
    });
    return () => unsubscribe();
  }, [router]);

  return <p>Loading...</p>; // simple placeholder while redirecting
}
