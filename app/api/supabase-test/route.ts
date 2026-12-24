
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createClient();

    const { error } = await supabase
      .from("profiles")
      .select("id")
      .limit(1);

    if (error) {
      return NextResponse.json({
        success: false,
        error: "Supabase profile table is unavailable or access was denied.",
      }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: "Successfully connected to NathLee Supabase!",
      project: "NathLee",
      database: "PostgreSQL",
    });

  } catch (error) {
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : "Supabase connection failed.",
    }, { status: 500 });
  }
}
