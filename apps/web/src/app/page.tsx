import Link from 'next/link';

export default function Home() {
  return (
    <main>
      <h1>Quantum Assistant</h1>
      <p>
        <Link href="/login">Login</Link> · <Link href="/dashboard">Dashboard</Link>
      </p>
    </main>
  );
}
