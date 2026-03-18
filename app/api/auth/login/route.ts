import { type NextRequest, NextResponse } from "next/server"

export const dynamic = "force-dynamic"

export async function POST(request: NextRequest) {
  try {
    const { password } = await request.json()

    if (!password) {
      return NextResponse.json({ success: false, message: "Senha não fornecida" }, { status: 400 })
    }

    const adminPassword = "senac2025"

    if (password === adminPassword || password.trim() === adminPassword.trim()) {
      const token = generateJWT()

      return NextResponse.json({
        success: true,
        token,
        message: "Login realizado com sucesso",
      })
    }

    return NextResponse.json({ success: false, message: "Senha incorreta" }, { status: 401 })
  } catch (error) {
    console.error("Erro no login:", error)
    return NextResponse.json({ success: false, message: "Erro interno do servidor" }, { status: 500 })
  }
}

function generateJWT(): string {
  const header = {
    alg: "HS256",
    typ: "JWT",
  }

  const payload = {
    admin: true,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 8 * 60 * 60, // 8 horas
  }

  const base64Header = btoa(JSON.stringify(header))
  const base64Payload = btoa(JSON.stringify(payload))

  // Gerar assinatura simples (para produção, use uma biblioteca JWT adequada)
  const signature = btoa(`${base64Header}.${base64Payload}.senac2025`)

  return `${base64Header}.${base64Payload}.${signature}`
}
