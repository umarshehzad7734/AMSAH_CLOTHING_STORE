import { NextResponse } from "next/server";
import { searchSuggestions } from "@/server/products";

/** Type-ahead suggestions for the header search dialog. */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const term = (searchParams.get("q") ?? "").slice(0, 100);

  if (term.trim().length < 2) return NextResponse.json({ results: [] });

  try {
    const results = await searchSuggestions(term, 6);
    return NextResponse.json({ results });
  } catch {
    // Never leak database errors to the browser.
    return NextResponse.json({ results: [], error: "Search is unavailable right now." }, { status: 500 });
  }
}
