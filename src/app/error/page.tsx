import Link from "next/link";

export default function ErrorPage() {
  return (
    <main className="boot-screen">
      <div style={{ textAlign: "center" }}>
        <h2 style={{ fontSize: 24, color: "#a94442", marginBottom: 10 }}>Something went wrong!</h2>
        <p>Exception occured. Please contact with your administrator to fix the error.</p>
        <p>
          <Link href="/">Back to Home</Link>
        </p>
      </div>
    </main>
  );
}
