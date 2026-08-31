import { NextResponse } from "next/server";
import { getQuickViewProduct } from "@/server/products";

/** Product detail for the quick view modal, loaded on demand. */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slug = (searchParams.get("slug") ?? "").trim().slice(0, 200);

  if (!slug) return NextResponse.json({ product: null }, { status: 400 });

  try {
    const product = await getQuickViewProduct(slug);
    if (!product) return NextResponse.json({ product: null }, { status: 404 });
    return NextResponse.json({ product });
  } catch {
    return NextResponse.json({ product: null }, { status: 500 });
  }
}
