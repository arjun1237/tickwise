import type { z } from 'zod'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, path: string) {
    super(`${path} answered with ${status}`)
    this.name = 'ApiError'
    this.status = status
  }
}

/** Fetches JSON and checks it against the schema, so bad data fails here and not in the UI. */
export async function get<Schema extends z.ZodType>(
  path: string,
  params: [name: string, value: string][],
  schema: Schema,
  signal?: AbortSignal,
): Promise<z.output<Schema>> {
  const response = await fetch(`${path}?${new URLSearchParams(params).toString()}`, { signal })
  if (!response.ok) throw new ApiError(response.status, path)
  return schema.parse(await response.json())
}
