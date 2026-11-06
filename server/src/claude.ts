import Anthropic from "@anthropic-ai/sdk";

/**
 * One Anthropic client for the whole API. The SDK resolves credentials from
 * ANTHROPIC_API_KEY (or an `ant auth login` profile); we only check whether
 * a key is present so the client can fall back to its offline rules engine.
 */
export const MODEL = process.env.ARZI_MODEL ?? "claude-opus-5-5";

let client: Anthropic | null = null;

export function isClaudeConfigured(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
}

export function getClaude(): Anthropic {
  if (!client) client = new Anthropic();
  return client;
}

/** Map SDK errors to a status code and a message safe to show in the UI. */
export function describeClaudeError(error: unknown): { status: number; message: string } {
  if (error instanceof Anthropic.AuthenticationError) {
    return { status: 502, message: "The Anthropic API key on the server was rejected." };
  }
  if (error instanceof Anthropic.RateLimitError) {
    return { status: 503, message: "Arzi is busy right now. Please try again in a moment." };
  }
  if (error instanceof Anthropic.BadRequestError) {
    return { status: 400, message: "The form could not be sent for reading: " + error.message };
  }
  if (error instanceof Anthropic.APIConnectionError) {
    return { status: 502, message: "Could not reach the Anthropic API from the server." };
  }
  if (error instanceof Anthropic.APIError) {
    return { status: 502, message: "Anthropic API error " + error.status + ": " + error.message };
  }
  return { status: 500, message: error instanceof Error ? error.message : "Unexpected server error." };
}
