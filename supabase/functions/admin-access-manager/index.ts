import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const pageSize = 1000;
const maxPages = 100;
const allowedRedirectOrigins = new Set([
  "https://manish-singh.lovable.app",
  "https://id-preview--19915b8e-6d2d-415e-b644-7a2323f8daed.lovable.app",
  "http://localhost:8080",
]);

const respond = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const listAllAuthUsers = async (client: ReturnType<typeof createClient>) => {
  const users = [];

  for (let page = 1; page <= maxPages; page += 1) {
    const { data, error } = await client.auth.admin.listUsers({ page, perPage: pageSize });
    if (error) throw error;
    users.push(...data.users);
    if (data.users.length < pageSize) return users;
  }

  throw new Error("Administrator lookup exceeded the supported user range.");
};

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (request.method !== "POST") {
    return respond({ error: "Method not allowed." }, 405);
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > 8000) {
    return respond({ error: "Request is too large." }, 413);
  }

  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return respond({ error: "Sign in as a Super Admin to continue." }, 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    console.error("Administrator access function is missing required platform configuration.");
    return respond({ error: "Administrator access is temporarily unavailable." }, 500);
  }

  let payload: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return respond({ error: "A valid request is required." }, 400);
    }
    payload = parsed as Record<string, unknown>;
  } catch {
    return respond({ error: "A valid request is required." }, 400);
  }

  if (payload.action !== "list" && payload.action !== "resolve") {
    return respond({ error: "Choose a supported administrator action." }, 400);
  }

  const token = authorization.slice("Bearer ".length).trim();
  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser(token);
  const requester = userData.user;

  if (userError || !requester?.id || !requester.email_confirmed_at) {
    return respond({ error: "A verified administrator account is required." }, 401);
  }

  const { data: requesterRoles, error: rolesError } = await userClient
    .from("user_roles")
    .select("role")
    .eq("user_id", requester.id);

  if (rolesError) {
    console.error("Administrator role check failed:", rolesError);
    return respond({ error: "Unable to verify administrator access." }, 500);
  }

  if (!requesterRoles?.some((entry) => entry.role === "super_admin")) {
    return respond({ error: "Only Super Admins can manage administrator access." }, 403);
  }

  const serviceClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  try {
    if (payload.action === "list") {
      const { data: roleRows, error: roleListError } = await serviceClient
        .from("user_roles")
        .select("user_id, role")
        .in("role", ["admin", "super_admin"]);

      if (roleListError) throw roleListError;

      const authUsers = await listAllAuthUsers(serviceClient);
      const authUsersById = new Map(authUsers.map((authUser) => [authUser.id, authUser]));
      const rolesByUser = new Map<string, "admin" | "super_admin">();

      for (const roleRow of roleRows ?? []) {
        if (roleRow.role === "admin" || roleRow.role === "super_admin") {
          const currentRole = rolesByUser.get(roleRow.user_id);
          if (currentRole !== "super_admin") {
            rolesByUser.set(roleRow.user_id, roleRow.role);
          }
        }
      }

      const accounts = Array.from(rolesByUser, ([userId, role]) => {
        const authUser = authUsersById.get(userId);
        return authUser?.email
          ? {
              userId,
              email: authUser.email,
              role,
              emailVerified: Boolean(authUser.email_confirmed_at),
            }
          : null;
      })
        .filter((account) => account !== null)
        .sort((left, right) => left.email.localeCompare(right.email));

      return respond({ accounts });
    }

    const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
    if (!email || email.length > 254 || !emailPattern.test(email)) {
      return respond({ error: "Enter a valid email address." }, 400);
    }

    const authUsers = await listAllAuthUsers(serviceClient);
    const existingUser = authUsers.find((authUser) => authUser.email?.toLowerCase() === email);

    if (existingUser) {
      return respond({
        userId: existingUser.id,
        email: existingUser.email,
        invited: false,
        emailVerified: Boolean(existingUser.email_confirmed_at),
      });
    }

    const origin = request.headers.get("origin") ?? "";
    const redirectTo = allowedRedirectOrigins.has(origin) ? `${origin}/auth` : undefined;
    const inviteOptions = redirectTo ? { redirectTo } : undefined;
    const { data: inviteData, error: inviteError } = await serviceClient.auth.admin.inviteUserByEmail(
      email,
      inviteOptions,
    );

    if (inviteError || !inviteData.user) {
      console.error("Administrator invitation failed:", inviteError);
      return respond({ error: "The invitation could not be sent. Please try again." }, 502);
    }

    return respond({
      userId: inviteData.user.id,
      email: inviteData.user.email ?? email,
      invited: true,
      emailVerified: Boolean(inviteData.user.email_confirmed_at),
    });
  } catch (error) {
    console.error("Administrator access request failed:", error);
    return respond({ error: "Unable to complete the administrator request." }, 500);
  }
});