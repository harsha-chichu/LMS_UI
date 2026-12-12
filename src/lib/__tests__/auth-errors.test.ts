import { beforeEach, describe, expect, it, vi } from "vitest";
import { friendlyAuthError } from "@/lib/auth-errors";

const GENERIC = "something went wrong — try again.";

describe("friendlyAuthError", () => {
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  it("asks for the wait Supabase gives between emails to one address", () => {
    const err = {
      message: "For security purposes, you can only request this after 42 seconds.",
      code: "over_email_send_rate_limit",
      status: 429,
    };
    expect(friendlyAuthError(err)).toBe("wait 42 seconds, then try again.");
  });

  it.each([
    { message: "email rate limit exceeded", code: "over_email_send_rate_limit", status: 429 },
    { message: "Request rate limit reached", code: "over_request_rate_limit", status: 429 },
  ])("maps rate limits ($code)", (err) => {
    expect(friendlyAuthError(err)).toBe("too many attempts — wait a minute and try again.");
  });

  it.each(["Error sending recovery email", "Error sending confirmation email"])(
    "says the email couldn't be sent for %s",
    (message) => {
      expect(friendlyAuthError({ message, status: 500 })).toBe(
        "we couldn't send the email just now — try again in a few minutes.",
      );
    },
  );

  it("doesn't call a real address invalid when the mailer won't send to it", () => {
    const err = {
      message: 'Email address "someone@gmail.com" cannot be used as it is not authorized',
      code: "email_address_not_authorized",
      status: 400,
    };
    expect(friendlyAuthError(err)).toBe("we can't send email to that address yet — try again later.");
  });

  it("still flags a malformed address", () => {
    const err = { message: 'Email address "nope" is invalid', code: "email_address_invalid", status: 400 };
    expect(friendlyAuthError(err)).toBe("enter a valid email address, like you@example.com.");
  });

  it.each(["Failed to fetch", "Load failed", "NetworkError when attempting to fetch resource."])(
    "maps a network failure (%s)",
    (message) => {
      expect(friendlyAuthError({ message, status: 0 })).toBe(
        "can't reach the server — check your connection and try again.",
      );
    },
  );

  it("maps an unknown server error", () => {
    expect(friendlyAuthError({ message: "HTTP 502", status: 502 })).toBe(
      "sign-in is having trouble right now — try again in a few minutes.",
    );
  });

  it("keeps the existing messages", () => {
    expect(friendlyAuthError({ message: "Invalid login credentials", status: 400 })).toBe(
      "that email and password don't match.",
    );
    expect(friendlyAuthError({ message: "Email not confirmed", status: 400 })).toBe(
      "confirm your email first — check your inbox for the link.",
    );
    expect(friendlyAuthError({ message: "New password should be different from the old password." })).toBe(
      "pick a password you haven't used here before.",
    );
  });

  it("falls back to the generic line and logs the raw error", () => {
    const warn = vi.mocked(console.warn);
    expect(friendlyAuthError({ message: "something odd", code: "weird", status: 400 })).toBe(GENERIC);
    expect(warn).toHaveBeenCalledWith("[auth]", 400, "weird", "something odd");
  });
});
