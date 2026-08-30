import { NextResponse } from "next/server";
import { getProductCardsByIds } from "@/server/products";

/** Resolves a guest's locally-stored wishlist ids into product cards. */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const ids = (searchParams.get("ids") ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean)
    .slice(0, 100);

  if (ids.length === 0) return NextResponse.json({ products: [] });

  try {
    return NextResponse.json({ products: await getProductCardsByIds(ids) });
  } catch {
    return NextResponse.json({ products: [] }, { status: 500 });
  }
}
