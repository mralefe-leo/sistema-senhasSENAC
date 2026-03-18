import type { NextRequest } from "next/server"

export function verificarAutenticacao(request: NextRequest): boolean {
  const authHeader = request.headers.get("authorization")

  console.log("[v0] Verificando autenticação, header presente:", !!authHeader)

  if (!authHeader) {
    console.log("[v0] Header de autorização não encontrado")
    return false
  }

  const token = authHeader.replace("Bearer ", "")

  console.log("[v0] Token extraído, comprimento:", token.length)

  try {
    const parts = token.split(".")

    if (parts.length !== 3) {
      console.log("[v0] Token não tem formato JWT válido (3 partes)")
      return false
    }

    // Decodificar o payload
    const base64Payload = parts[1]
    const payload = JSON.parse(atob(base64Payload))

    console.log("[v0] Payload decodificado, exp:", payload.exp)

    // Verificar expiração
    const expiresAt = payload.exp * 1000
    const now = Date.now()

    if (now > expiresAt) {
      console.log("[v0] Token expirado, now:", now, "exp:", expiresAt)
      return false
    }

    console.log("[v0] Token válido e não expirado")
    return true
  } catch (error) {
    console.error("[v0] Erro ao verificar token:", error)
    return false
  }
}
