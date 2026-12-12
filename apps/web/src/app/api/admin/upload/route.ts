import { put } from "@vercel/blob";
import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin-guard";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(req: Request) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    const formData = await req.formData();
    const rawFolder = String(formData.get("folder") ?? "products");
    const folder = rawFolder === "posters" ? "posters" : "products";

    const rawEntries = [
      ...formData.getAll("files"),
      ...formData.getAll("file"),
    ].filter((entry): entry is File => entry instanceof File);

    if (rawEntries.length === 0) {
      return NextResponse.json(
        { ok: false, error: "No image file provided." },
        { status: 400 }
      );
    }

    if (rawEntries.length > 4) {
      return NextResponse.json(
        { ok: false, error: "Maximum 4 images allowed per upload." },
        { status: 400 }
      );
    }

    const uploadedUrls: string[] = [];

    for (const file of rawEntries) {
      if (!ALLOWED_MIME_TYPES.has(file.type)) {
        return NextResponse.json(
          {
            ok: false,
            error: `Unsupported file type "${file.type}". Use JPG, PNG, WebP, or AVIF.`,
          },
          { status: 400 }
        );
      }

      if (file.size <= 0 || file.size > MAX_BYTES) {
        return NextResponse.json(
          {
            ok: false,
            error: "Each image must be under 5 MB.",
          },
          { status: 400 }
        );
      }

      const safeName = (file.name || "garment.jpg")
        .toLowerCase()
        .replace(/[^a-z0-9.\-_]+/g, "-");

      const blob = await put(`${folder}/${Date.now()}-${safeName}`, file, {
        access: "public",
        addRandomSuffix: true,
        contentType: file.type,
      });

      uploadedUrls.push(blob.url);
    }

    return NextResponse.json({
      ok: true,
      url: uploadedUrls[0],
      urls: uploadedUrls,
    });
  } catch (error) {
    console.error("Blob upload error:", error);
    return NextResponse.json(
      { ok: false, error: "Cloud upload failed. Check BLOB_READ_WRITE_TOKEN." },
      { status: 500 }
    );
  }
}
