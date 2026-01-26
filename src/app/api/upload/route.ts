import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import path from "path";
import fs from "fs/promises";

export const runtime = "nodejs"; // ensure we have fs, not edge runtime

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

export async function POST(req: NextRequest) {
  const contentType = req.headers.get("content-type") || "";
  if (!contentType.includes("multipart/form-data")) {
    return NextResponse.json(
      { error: "Content-Type must be multipart/form-data" },
      { status: 400 }
    );
  }

  const formData = await req.formData();
  const file = formData.get("file");

  if (!file || typeof file === "string") {
    return NextResponse.json(
      { error: "Missing file field in form data" },
      { status: 400 }
    );
  }

  const imageFile = file as File;

  // Read file bytes
  const arrayBuffer = await imageFile.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  if (buffer.length > MAX_FILE_SIZE) {
    return NextResponse.json(
      { error: "File too large. Max 5MB." },
      { status: 413 }
    );
  }

  // Infer extension from mime
  const mime = imageFile.type || "image/jpeg";
  let ext = "jpg";
  if (mime === "image/png") ext = "png";
  else if (mime === "image/webp") ext = "webp";
  else if (mime === "image/jpeg") ext = "jpg";

  // Build destination path
  const uploadDir = path.join(process.cwd(), "public", "uploads");
  await fs.mkdir(uploadDir, { recursive: true });

  const filename = `${Date.now()}-${randomUUID()}.${ext}`;
  const filePath = path.join(uploadDir, filename);

  // Save to disk
  await fs.writeFile(filePath, buffer);

  // Public URL under /public
  const url = `/uploads/${filename}`;

  return NextResponse.json(
    {
      url,
      mime,
      size: buffer.length,
    },
    { status: 200 }
  );
}
