import {
  buildAssistantMessages,
  parseAssistantPlan,
  validateAssistantRequest,
} from '../src/lib/assistant'

export type AssistantEnv = {
  GROQ_API_KEY?: string
  GROQ_MODEL?: string
  SUPABASE_URL?: string
  SUPABASE_ANON_KEY?: string
}

const DEFAULT_MODEL = 'openai/gpt-oss-120b'
const MAX_BODY_BYTES = 8 * 1024

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

export async function handleAssistant(
  request: Request,
  env: AssistantEnv,
  fetchImpl: typeof fetch = fetch,
): Promise<Response> {
  if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405)

  if (!env.GROQ_API_KEY || !env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
    return json({ error: 'The assistant is not set up yet.' }, 503)
  }

  const authorization = request.headers.get('Authorization') ?? ''
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7).trim() : ''
  if (!token) return json({ error: 'Sign in to use the assistant.' }, 401)

  if (Number(request.headers.get('Content-Length') ?? 0) > MAX_BODY_BYTES) {
    return json({ error: 'Request is too large.' }, 413)
  }

  const text = await request.text()
  if (text.length > MAX_BODY_BYTES) return json({ error: 'Request is too large.' }, 413)

  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return json({ error: 'Invalid request.' }, 400)
  }

  const input = validateAssistantRequest(raw)
  if (!input) return json({ error: 'Tell us the destination first.' }, 400)

  const supabaseUrl = env.SUPABASE_URL.replace(/\/+$/, '')
  const authHeaders = { apikey: env.SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` }

  const userResponse = await fetchImpl(`${supabaseUrl}/auth/v1/user`, { headers: authHeaders })
  if (!userResponse.ok) {
    return json({ error: 'Your session expired. Sign in again.' }, 401)
  }

  const quotaResponse = await fetchImpl(`${supabaseUrl}/rest/v1/rpc/consume_assistant_quota`, {
    method: 'POST',
    headers: { ...authHeaders, 'Content-Type': 'application/json' },
    body: '{}',
  })
  const allowed = quotaResponse.ok ? await quotaResponse.json().catch(() => false) : false
  if (!quotaResponse.ok) {
    return json({ error: 'Could not check assistant usage. Please try again.' }, 503)
  }
  if (allowed !== true) {
    return json({ error: 'You have reached today’s assistant limit. Try again tomorrow.' }, 429)
  }

  const groqResponse = await fetchImpl('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.GROQ_API_KEY.trim()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: env.GROQ_MODEL?.trim() || DEFAULT_MODEL,
      temperature: 0.4,
      max_tokens: 1400,
      response_format: { type: 'json_object' },
      messages: buildAssistantMessages(input),
    }),
  })

  if (groqResponse.status === 429) {
    return json(
      { error: 'The assistant is busy right now. Please try again in a few minutes.' },
      429,
    )
  }
  if (!groqResponse.ok) {
    // Temporary debug: surface Groq's own error text so the owner can report it.
    const detail = await groqResponse.text().catch(() => '')
    let hint = detail.slice(0, 160)
    try {
      const parsed = JSON.parse(detail) as { error?: { message?: unknown } }
      if (typeof parsed.error?.message === 'string') hint = parsed.error.message.slice(0, 160)
    } catch {
      // keep raw text snippet
    }
    return json(
      {
        error: `The assistant is unavailable right now. Please try again later. (Groq ${groqResponse.status}: ${hint})`,
      },
      502,
    )
  }

  const payload = (await groqResponse.json().catch(() => null)) as
    | { choices?: Array<{ message?: { content?: unknown } }> }
    | null
  const content = payload?.choices?.[0]?.message?.content
  const items = typeof content === 'string' ? parseAssistantPlan(content, input.dayCount) : []

  if (items.length === 0) {
    return json({ error: 'The assistant could not draft a plan. Please try again.' }, 502)
  }

  return json({ items })
}

export default {
  async fetch(request: Request, env: AssistantEnv): Promise<Response> {
    const url = new URL(request.url)
    if (url.pathname === '/api/assistant') return handleAssistant(request, env)
    return json({ error: 'Not found.' }, 404)
  },
}
