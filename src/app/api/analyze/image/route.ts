import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { analyzeImage } from "@/lib/heuristics/imageAnalyzer";
import { supabaseAdmin } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("image") as File | null;

    if (!file) {
      return NextResponse.json(
        { error: "No image file provided." },
        { status: 400 }
      );
    }

    // Validate file type
    const allowedTypes = ["image/jpeg", "image/png", "image/jpg"];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: "Only JPG and PNG images are supported." },
        { status: 400 }
      );
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Image must be under 10MB." },
        { status: 400 }
      );
    }

    // Convert to buffer and analyze
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const result = await analyzeImage(buffer);

    // Save to Supabase
    const userId = (session.user as Record<string, unknown>).id as string;
    const { data, error } = await supabaseAdmin.from("scans").insert({
      user_id: userId,
      type: "image",
      score: result.score,
      reasoning: result.reasoning,
      content_snippet: file.name.substring(0, 100),
    }).select("id").single();

    if (error) {
      console.error("Supabase insert error:", error);
      return NextResponse.json(
        { error: "Failed to save scan results." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      id: data.id,
      score: result.score,
      reasoning: result.reasoning,
    });
  } catch (err) {
    console.error("Image analysis error:", err);
    return NextResponse.json(
      { error: "An error occurred during analysis. Please try again." },
      { status: 500 }
    );
  }
}
