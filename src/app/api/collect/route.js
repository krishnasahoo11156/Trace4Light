import { NextResponse } from "next/server";
import {
  buildCorsHeaders,
  handleCollectPost,
} from "@/lib/collectHandler";
import { createAdminClient } from "@/lib/supabase/admin";

export async function OPTIONS(request) {
  const corsHeaders = buildCorsHeaders(request.headers.get("origin"));
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders,
  });
}

export async function POST(request) {
  try {
    const adminClient = createAdminClient();
    const result = await handleCollectPost(request, { adminClient });

    if (result.status === 204) {
      return new NextResponse(null, {
        status: 204,
        headers: result.headers,
      });
    }

    return NextResponse.json(result.body, {
      status: result.status,
      headers: result.headers,
    });
  } catch {
    return NextResponse.json(
      { error: "Tracking service unavailable." },
      { status: 500 }
    );
  }
}
