import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { analyzeText } from "@/lib/heuristics/textAnalyzer";
import { supabaseAdmin } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { text } = body;

    if (!text || typeof text !== "string" || text.trim().length < 10) {
      return NextResponse.json(
        { error: "Please provide at least 10 characters of text to analyze." },
        { status: 400 }
      );
    }

    // Run heuristic analysis
    const result = analyzeText(text.trim());

    // Save to Supabase
    const userId = (session.user as Record<string, unknown>).id as string;
    const { data, error } = await supabaseAdmin.from("scans").insert({
      user_id: userId,
      type: "text",
      score: result.score,
      reasoning: result.reasoning,
      content_snippet: text.trim().substring(0, 100),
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
    console.error("Text analysis error:", err);
    return NextResponse.json(
      { error: "An error occurred during analysis. Please try again." },
      { status: 500 }
    );
  }
}
