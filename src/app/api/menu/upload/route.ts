import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_MIME: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const user = token ? verifySessionToken(token) : null;

  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { message: "No image file provided." },
        { status: 400 }
      );
    }

    const ext = ALLOWED_MIME[file.type];
    if (!ext) {
      return NextResponse.json(
        { message: "Unsupported image format. Use JPG, PNG, WEBP, or GIF." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { message: "Image exceeds the 5MB limit." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Save to public/uploads/menu for instant local serving
    const uploadsDir = path.join(process.cwd(), "public", "uploads", "menu");
    await fs.mkdir(uploadsDir, { recursive: true });

    const safeStem = path
      .basename(file.name, path.extname(file.name))
      .replace(/[^a-zA-Z0-9_-]/g, "")
      .slice(0, 32) || "product";
    const uniqueName = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}-${safeStem}${ext}`;
    const targetPath = path.join(uploadsDir, uniqueName);

    await fs.writeFile(targetPath, buffer);

    return NextResponse.json(
      { url: `/uploads/menu/${uniqueName}` },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { message: "Failed to upload image." },
      { status: 500 }
    );
  }
}
