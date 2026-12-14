interface CloudflareContext {
  request: Request;
  env: {
    TURNSTILE_SECRET_KEY?: string;
  };
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export async function onRequestGet(context: CloudflareContext): Promise<Response> {
  const secret = (context.env.TURNSTILE_SECRET_KEY || '').trim();
  const secretConfigured = Boolean(secret && secret !== 'MY_TURNSTILE_SECRET_KEY');

  return jsonResponse({
    configured: secretConfigured,
    serverSecretConfigured: secretConfigured,
  });
}

export async function onRequestPost(context: CloudflareContext): Promise<Response> {
  const secret = (context.env.TURNSTILE_SECRET_KEY || '').trim();

  if (!secret || secret === 'MY_TURNSTILE_SECRET_KEY') {
    return jsonResponse(
      {
        verified: false,
        configured: false,
        error:
          'Cloudflare Turnstile verification is not configured. Public waitlist submissions are currently disabled.',
      },
      503
    );
  }

  let body: { token?: unknown } | null = null;
  try {
    body = (await context.request.json()) as { token?: unknown };
  } catch {
    return jsonResponse(
      {
        verified: false,
        configured: true,
        error: 'Invalid JSON request payload.',
      },
      400
    );
  }

  const token = typeof body?.token === 'string' ? body.token.trim() : '';
  if (!token || token.length > 4096) {
    return jsonResponse(
      {
        verified: false,
        configured: true,
        error: 'A valid Cloudflare Turnstile verification token is required.',
      },
      400
    );
  }

  const remoteIp = context.request.headers.get('CF-Connecting-IP') || '';
  const formBody = new URLSearchParams({
    secret,
    response: token,
  });
  if (remoteIp) {
    formBody.set('remoteip', remoteIp);
  }

  try {
    const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formBody,
    });

    if (!verifyRes.ok) {
      return jsonResponse(
        {
          verified: false,
          configured: true,
          error: 'Unable to reach Cloudflare Turnstile verification service.',
        },
        502
      );
    }

    const outcome = (await verifyRes.json()) as {
      success?: boolean;
      'error-codes'?: string[];
    };

    if (!outcome.success) {
      return jsonResponse(
        {
          verified: false,
          configured: true,
          error: 'Verification challenge failed or expired. Please complete the challenge again.',
          errorCodes: outcome['error-codes'] ?? [],
        },
        403
      );
    }

    return jsonResponse({
      verified: true,
      configured: true,
    });
  } catch {
    return jsonResponse(
      {
        verified: false,
        configured: true,
        error: 'Turnstile verification request failed. Please try again.',
      },
      502
    );
  }
}
