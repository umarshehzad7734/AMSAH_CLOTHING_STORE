"use client";

/** Last-resort boundary: catches errors thrown in the root layout itself. */
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#F8F5F0",
          color: "#332B28",
          fontFamily: "system-ui, -apple-system, Segoe UI, sans-serif",
          textAlign: "center",
          padding: "2rem",
        }}
      >
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 500, margin: 0 }}>Something went wrong</h1>
          <p style={{ marginTop: 12, color: "#5B5551", fontSize: 15 }}>
            The page could not be loaded. Please try again.
          </p>
          <button
            onClick={reset}
            style={{
              marginTop: 24,
              padding: "12px 28px",
              backgroundColor: "#332B28",
              color: "#F8F5F0",
              border: "none",
              fontSize: 12,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
