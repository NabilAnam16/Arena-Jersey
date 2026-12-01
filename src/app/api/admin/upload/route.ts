import { NextResponse } from "next/server";
import {
  createSupabaseServiceClient,
  hasSupabaseServiceConfig,
  requireAdminUser,
} from "@/lib/supabase/server";

const BUCKET_NAME = "product-images";
const MAX_FILE_SIZE_BYTES = 4 * 1024 * 1024; // 4 MB
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/svg+xml",
]);

const EXT_MAP: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/svg+xml": "svg",
};

export async function POST(request: Request) {
  const { user, error: authErr } = await requireAdminUser();
  if (!user) {
    return NextResponse.json({ error: authErr }, { status: 401 });
  }

  if (!hasSupabaseServiceConfig()) {
    return NextResponse.json(
      { error: "Supabase Service Role belum dikonfigurasi." },
      { status: 503 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "File gambar tidak ditemukan pada form." },
        { status: 400 }
      );
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        {
          error:
            "Format gambar tidak didukung. Gunakan JPG, PNG, WebP, atau SVG.",
        },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: "Ukuran gambar maksimal 4 MB." },
        { status: 400 }
      );
    }

    const supabase = createSupabaseServiceClient();

    // Pastikan bucket product-images tersedia dan bersifat public
    const { data: existingBucket } =
      await supabase.storage.getBucket(BUCKET_NAME);
    if (!existingBucket) {
      const { error: bucketErr } = await supabase.storage.createBucket(
        BUCKET_NAME,
        {
          public: true,
          fileSizeLimit: MAX_FILE_SIZE_BYTES,
        }
      );
      if (bucketErr) {
        return NextResponse.json(
          { error: `Gagal menyiapkan bucket penyimpanan: ${bucketErr.message}` },
          { status: 500 }
        );
      }
    }

    const safeBase = file.name
      .replace(/\.[^/.]+$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-")
      .slice(0, 40);
    const ext = EXT_MAP[file.type] || "png";
    const filePath = `jerseys/${Date.now()}-${safeBase || "jersey"}.${ext}`;

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const { error: uploadErr } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(filePath, buffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadErr) {
      return NextResponse.json(
        { error: `Gagal mengupload gambar: ${uploadErr.message}` },
        { status: 500 }
      );
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from(BUCKET_NAME).getPublicUrl(filePath);

    return NextResponse.json({ url: publicUrl, path: filePath });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memproses upload gambar.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
