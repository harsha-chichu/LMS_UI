import { requireUser } from "@/lib/auth";
import { sessionAccess } from "@/lib/trial/access";
import { errorResponse } from "@/lib/sessions/store";

/** Free sessions a visitor has left before signing up; accounts have no limit. */
export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  try {
    const access = await sessionAccess(auth.user);
    return Response.json({ anonymous: access.anonymous, trialTotal: access.trialTotal, trialLeft: access.trialLeft });
  } catch (err) {
    return errorResponse(err, "/api/access");
  }
}
