import { createClient } from "npm:@supabase/supabase-js@2";

// ---------------------------------------------------------
// Configuration
// ---------------------------------------------------------

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
const supabaseServiceRoleKey = Deno.env.get(
  "SUPABASE_SERVICE_ROLE_KEY",
)!;

// The service-role client is trusted server-side only.
// Never expose its key to the website.

const supabaseAdmin = createClient(
  supabaseUrl,
  supabaseServiceRoleKey,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  },
);

// This client is used only to verify visitor identity.

const supabaseAuth = createClient(
  supabaseUrl,
  supabaseAnonKey,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  },
);

// ---------------------------------------------------------
// CORS
// ---------------------------------------------------------

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// ---------------------------------------------------------
// Response helper
// ---------------------------------------------------------

function respond(
  body: Record<string, unknown>,
  status = 200,
) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

// ---------------------------------------------------------
// Request handler
// ---------------------------------------------------------

Deno.serve(async (req: Request) => {
  // Handle browser CORS preflight requests.

  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: corsHeaders,
    });
  }

  if (req.method !== "POST") {
    return respond(
      { error: "Method not allowed." },
      405,
    );
  }

  try {
    // -----------------------------------------------------
    // 1. Verify the visitor's Supabase Auth session.
    // -----------------------------------------------------

    const authorization = req.headers.get("Authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return respond(
        { error: "Authentication required." },
        401,
      );
    }

    const token = authorization.slice(7).trim();

    if (!token) {
      return respond(
        { error: "Authentication required." },
        401,
      );
    }

    const {
      data: { user },
      error: authError,
    } = await supabaseAuth.auth.getUser(token);

    if (authError || !user) {
      return respond(
        { error: "Invalid or expired session." },
        401,
      );
    }

    // -----------------------------------------------------
    // 2. Validate the submitted message.
    // -----------------------------------------------------

    let body: { content?: unknown };

    try {
      body = await req.json();
    } catch {
      return respond(
        { error: "Invalid request body." },
        400,
      );
    }

    if (typeof body.content !== "string") {
      return respond(
        { error: "Message content must be text." },
        400,
      );
    }

    const content = body.content.trim();

    if (!content) {
      return respond(
        { error: "Message cannot be empty." },
        400,
      );
    }

    if (content.length > 280) {
      return respond(
        { error: "Message exceeds the 280-character limit." },
        400,
      );
    }

    // -----------------------------------------------------
    // 3. Enforce the database-backed rate limit.
    // -----------------------------------------------------

    const {
      data: allowed,
      error: rateLimitError,
    } = await supabaseAdmin.rpc(
      "consume_chat_message_rate_limit",
      {
        p_user_id: user.id,
      },
    );

    if (rateLimitError) {
      console.error(
        "Chat rate-limit check failed:",
        rateLimitError.message,
      );

      return respond(
        { error: "Unable to process your message right now." },
        500,
      );
    }

    if (allowed !== true) {
      return respond(
        {
          error: "You're sending messages too quickly. Please wait a little.",
          code: "RATE_LIMITED",
        },
        429,
      );
    }

    // -----------------------------------------------------
    // 4. Retrieve the visitor's database-assigned identity.
    // -----------------------------------------------------

    const {
      data: profile,
      error: profileError,
    } = await supabaseAdmin
      .from("visitor_profiles")
      .select("display_name")
      .eq("id", user.id)
      .single();

    if (profileError || !profile) {
      console.error(
        "Visitor profile lookup failed:",
        profileError?.message,
      );

      return respond(
        { error: "Unable to retrieve your chat identity." },
        500,
      );
    }

    // -----------------------------------------------------
    // 5. Insert the message.
    // -----------------------------------------------------

    const {
      data: message,
      error: insertError,
    } = await supabaseAdmin
      .from("chat_messages")
      .insert({
        sender_id: user.id,
        sender_type: "visitor",
        sender_name: profile.display_name,
        content,
      })
      .select(
        "id, sender_id, sender_type, sender_name, content, is_pinned, created_at",
      )
      .single();

    if (insertError || !message) {
      console.error(
        "Chat message insertion failed:",
        insertError?.message,
      );

      return respond(
        { error: "Unable to send your message right now." },
        500,
      );
    }

    // -----------------------------------------------------
    // 6. Return the saved message.
    // -----------------------------------------------------

    return respond({
      success: true,
      message,
    });
  } catch (error) {
    console.error(
      "Unexpected chat function error:",
      error instanceof Error ? error.message : error,
    );

    return respond(
      { error: "An unexpected error occurred." },
      500,
    );
  }
});
