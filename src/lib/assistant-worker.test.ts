import { describe, expect, it, vi } from 'vitest'
import { handleAssistant } from '../../worker/index'

const env = {
  GROQ_API_KEY: 'groq-secret',
  SUPABASE_URL: 'https://example.supabase.co',
  SUPABASE_ANON_KEY: 'anon-key',
}

const input = {
  destination: 'Sylhet',
  travellers: 2,
  budget: 5000,
  startDate: '2026-12-20',
  endDate: '2026-12-21',
  existing: [],
  lang: 'en',
}

function makeRequest(body: unknown = input, token: string | null = 'user-token') {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  return new Request('https://app.test/api/assistant', {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  })
}

function makeFetch(overrides: { user?: () => Response; quota?: () => Response; groq?: () => Response } = {}) {
  return vi.fn(async (url: string | URL | Request, _init?: RequestInit) => {
    const value = String(url)
    if (value.endsWith('/auth/v1/user')) {
      return overrides.user
        ? overrides.user()
        : new Response(JSON.stringify({ id: 'user-1' }), { status: 200 })
    }
    if (value.endsWith('/rest/v1/rpc/consume_assistant_quota')) {
      return overrides.quota ? overrides.quota() : new Response('true', { status: 200 })
    }
    if (value === 'https://api.groq.com/openai/v1/chat/completions') {
      return overrides.groq
        ? overrides.groq()
        : new Response(
            JSON.stringify({
              choices: [
                {
                  message: {
                    content: JSON.stringify({
                      items: [
                        {
                          day: 1,
                          title: 'Tea garden',
                          startTime: '09:00',
                          location: 'Sylhet',
                          cost: 300,
                          notes: 'Morning walk',
                        },
                      ],
                    }),
                  },
                },
              ],
            }),
            { status: 200 },
          )
    }
    return new Response('not found', { status: 404 })
  })
}

describe('handleAssistant worker', () => {
  it('returns 503 when secrets are missing', async () => {
    const fetchMock = makeFetch()
    const res = await handleAssistant(
      makeRequest(),
      { ...env, GROQ_API_KEY: '' },
      fetchMock as unknown as typeof fetch,
    )
    expect(res.status).toBe(503)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rejects missing session tokens and invalid bodies', async () => {
    const fetchMock = makeFetch()
    const noToken = await handleAssistant(
      makeRequest(input, null),
      env,
      fetchMock as unknown as typeof fetch,
    )
    expect(noToken.status).toBe(401)

    const badBody = await handleAssistant(
      makeRequest({}),
      env,
      fetchMock as unknown as typeof fetch,
    )
    expect(badBody.status).toBe(400)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('verifies the session, spends quota, and returns a sanitised plan', async () => {
    const fetchMock = makeFetch()
    const res = await handleAssistant(makeRequest(), env, fetchMock as unknown as typeof fetch)
    expect(res.status).toBe(200)
    const payload = (await res.json()) as { items: unknown[] }
    expect(payload.items).toEqual([
      {
        dayNumber: 1,
        title: 'Tea garden',
        startTime: '09:00',
        location: 'Sylhet',
        notes: 'Morning walk',
        cost: 300,
      },
    ])
    expect(fetchMock).toHaveBeenCalledTimes(3)

    const userCall = fetchMock.mock.calls[0]!
    expect(String(userCall[0])).toBe('https://example.supabase.co/auth/v1/user')
    expect(userCall[1]?.headers).toMatchObject({
      apikey: 'anon-key',
      Authorization: 'Bearer user-token',
    })

    const quotaCall = fetchMock.mock.calls[1]!
    expect(String(quotaCall[0])).toBe('https://example.supabase.co/rest/v1/rpc/consume_assistant_quota')

    const groqCall = fetchMock.mock.calls[2]!
    const groqInit = groqCall[1]
    const groqHeaders = (groqInit?.headers ?? {}) as Record<string, string>
    expect(groqHeaders.Authorization).toBe('Bearer groq-secret')
    const groqBody = JSON.parse(String(groqInit?.body)) as {
      model: string
      messages: Array<{ role: string; content: string }>
    }
    expect(groqBody.model).toBeTruthy()
    expect(groqBody.messages[0]!.role).toBe('system')
    expect(groqBody.messages.map((m) => m.content).join(' ')).not.toContain('user-token')
  })

  it('stops when the session is rejected or the daily quota is spent', async () => {
    const rejected = makeFetch({ user: () => new Response('{}', { status: 401 }) })
    const unauthorized = await handleAssistant(
      makeRequest(),
      env,
      rejected as unknown as typeof fetch,
    )
    expect(unauthorized.status).toBe(401)
    expect(rejected).toHaveBeenCalledTimes(1)

    const spent = makeFetch({ quota: () => new Response('false', { status: 200 }) })
    const limited = await handleAssistant(makeRequest(), env, spent as unknown as typeof fetch)
    expect(limited.status).toBe(429)
    expect(spent).toHaveBeenCalledTimes(2)
  })

  it('maps provider throttling and invalid provider output to safe errors', async () => {
    const busy = makeFetch({ groq: () => new Response('{}', { status: 429 }) })
    const busyRes = await handleAssistant(makeRequest(), env, busy as unknown as typeof fetch)
    expect(busyRes.status).toBe(429)

    const broken = makeFetch({
      groq: () =>
        new Response(JSON.stringify({ choices: [{ message: { content: 'not json' } }] }), {
          status: 200,
        }),
    })
    const brokenRes = await handleAssistant(makeRequest(), env, broken as unknown as typeof fetch)
    expect(brokenRes.status).toBe(502)
  })
})
