import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

function formatarNumeroSenha(numero: number, tipo: "normal" | "preferencial"): string {
  const prefixo = tipo === "preferencial" ? "P" : "N"
  return `${prefixo}${String(numero).padStart(3, "0")}`
}

function verificarAutenticacao(request: NextRequest): boolean {
  const authHeader = request.headers.get("authorization")
  if (!authHeader) return false

  const token = authHeader.replace("Bearer ", "")
  return token && token.length > 0
}

export async function GET() {
  try {
    const supabase = await createClient()
    const { data: senhas, error } = await supabase.from("senhas").select("*").order("created_at", { ascending: true })

    if (error) throw error

    const senhasFormatadas = senhas?.map((senha) => ({
      ...senha,
      numero: formatarNumeroSenha(senha.numero, senha.tipo),
      called_at: senha.chamada_em,
    }))

    return NextResponse.json({
      success: true,
      data: senhasFormatadas,
    })
  } catch (error) {
    console.error("[v0] Erro ao buscar senhas:", error)
    return NextResponse.json({ success: false, error: "Erro ao buscar senhas" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const body = await request.json()
    const { action, tipo, id, guiche } = body

    if (!action) {
      return NextResponse.json({ success: false, error: "Ação não especificada" }, { status: 400 })
    }

    if (action === "gerar") {
      if (!tipo || !["normal", "preferencial"].includes(tipo)) {
        return NextResponse.json({ success: false, error: "Tipo de senha inválido" }, { status: 400 })
      }

      let tentativas = 0
      const maxTentativas = 3

      while (tentativas < maxTentativas) {
        try {
          // Buscar o último número do tipo com lock
          const { data: ultimaSenha } = await supabase
            .from("senhas")
            .select("numero")
            .eq("tipo", tipo)
            .order("numero", { ascending: false })
            .limit(1)
            .maybeSingle()

          const proximoNumero = ultimaSenha ? ultimaSenha.numero + 1 : 1

          const { data: novaSenha, error } = await supabase
            .from("senhas")
            .insert({
              numero: proximoNumero,
              tipo,
              status: "aguardando",
            })
            .select()
            .single()

          if (error) {
            // Se for erro de duplicata, tentar novamente
            if (error.code === "23505") {
              tentativas++
              await new Promise((resolve) => setTimeout(resolve, 100 * tentativas))
              continue
            }
            throw error
          }

          const numeroFormatado = formatarNumeroSenha(novaSenha.numero, tipo)

          return NextResponse.json({
            success: true,
            data: {
              ...novaSenha,
              numero: numeroFormatado,
              called_at: novaSenha.chamada_em,
            },
          })
        } catch (err) {
          if (tentativas >= maxTentativas - 1) throw err
          tentativas++
          await new Promise((resolve) => setTimeout(resolve, 100 * tentativas))
        }
      }

      throw new Error("Não foi possível gerar senha após múltiplas tentativas")
    }

    // if (!verificarAutenticacao(request)) {
    //   return NextResponse.json({ success: false, error: "Não autorizado" }, { status: 401 })
    // }

    if (action === "chamar") {
      if (!id) {
        return NextResponse.json({ success: false, error: "ID da senha inválido" }, { status: 400 })
      }

      if (!guiche || typeof guiche !== "number" || guiche < 1 || guiche > 10) {
        return NextResponse.json({ success: false, error: "Número de guichê inválido (1-10)" }, { status: 400 })
      }

      const { data: senhaAtual } = await supabase.from("senhas").select("status").eq("id", id).single()

      if (!senhaAtual) {
        return NextResponse.json({ success: false, error: "Senha não encontrada" }, { status: 404 })
      }

      if (senhaAtual.status !== "aguardando") {
        return NextResponse.json(
          { success: false, error: `Senha não pode ser chamada. Status atual: ${senhaAtual.status}` },
          { status: 400 },
        )
      }

      const { data: senha, error } = await supabase
        .from("senhas")
        .update({
          status: "chamada",
          chamada_em: new Date().toISOString(),
          guiche,
        })
        .eq("id", id)
        .eq("status", "aguardando") // Garantir que só atualiza se ainda estiver aguardando
        .select()
        .single()

      if (error) throw error

      if (!senha) {
        return NextResponse.json({ success: false, error: "Senha já foi chamada por outro guichê" }, { status: 409 })
      }

      const numeroFormatado = formatarNumeroSenha(senha.numero, senha.tipo)

      return NextResponse.json({
        success: true,
        data: {
          ...senha,
          numero: numeroFormatado,
          called_at: senha.chamada_em,
        },
      })
    }

    if (action === "iniciar_atendimento") {
      if (!id) {
        return NextResponse.json({ success: false, error: "ID da senha inválido" }, { status: 400 })
      }

      const { data: senhaAtual } = await supabase.from("senhas").select("status").eq("id", id).single()

      if (!senhaAtual) {
        return NextResponse.json({ success: false, error: "Senha não encontrada" }, { status: 404 })
      }

      if (senhaAtual.status !== "chamada") {
        return NextResponse.json(
          { success: false, error: `Senha não pode iniciar atendimento. Status atual: ${senhaAtual.status}` },
          { status: 400 },
        )
      }

      const { data: senha, error } = await supabase
        .from("senhas")
        .update({
          status: "em_atendimento",
          iniciado_em: new Date().toISOString(),
        })
        .eq("id", id)
        .eq("status", "chamada")
        .select()
        .single()

      if (error) throw error

      if (!senha) {
        return NextResponse.json({ success: false, error: "Senha já iniciou atendimento" }, { status: 409 })
      }

      const numeroFormatado = formatarNumeroSenha(senha.numero, senha.tipo)

      return NextResponse.json({
        success: true,
        data: {
          ...senha,
          numero: numeroFormatado,
          called_at: senha.chamada_em,
        },
      })
    }

    if (action === "finalizar_atendimento") {
      if (!id) {
        return NextResponse.json({ success: false, error: "ID da senha inválido" }, { status: 400 })
      }

      const { data: senhaAtual } = await supabase.from("senhas").select("status").eq("id", id).single()

      if (!senhaAtual) {
        return NextResponse.json({ success: false, error: "Senha não encontrada" }, { status: 404 })
      }

      if (senhaAtual.status !== "em_atendimento") {
        return NextResponse.json(
          { success: false, error: `Senha não pode ser finalizada. Status atual: ${senhaAtual.status}` },
          { status: 400 },
        )
      }

      const { data: senha, error } = await supabase
        .from("senhas")
        .update({
          status: "atendida",
          finalizada_em: new Date().toISOString(),
        })
        .eq("id", id)
        .eq("status", "em_atendimento")
        .select()
        .single()

      if (error) throw error

      if (!senha) {
        return NextResponse.json({ success: false, error: "Senha já foi finalizada" }, { status: 409 })
      }

      const numeroFormatado = formatarNumeroSenha(senha.numero, senha.tipo)

      return NextResponse.json({
        success: true,
        data: {
          ...senha,
          numero: numeroFormatado,
          called_at: senha.chamada_em,
        },
      })
    }

    // Mantém compatibilidade com action "atender" antiga (agora finaliza direto se estiver em_atendimento)
    if (action === "atender") {
      if (!id) {
        return NextResponse.json({ success: false, error: "ID da senha inválido" }, { status: 400 })
      }

      const { data: senhaAtual } = await supabase.from("senhas").select("status").eq("id", id).single()

      if (!senhaAtual) {
        return NextResponse.json({ success: false, error: "Senha não encontrada" }, { status: 404 })
      }

      if (senhaAtual.status !== "chamada" && senhaAtual.status !== "em_atendimento") {
        return NextResponse.json(
          { success: false, error: `Senha não pode ser finalizada. Status atual: ${senhaAtual.status}` },
          { status: 400 },
        )
      }

      const { data: senha, error } = await supabase
        .from("senhas")
        .update({
          status: "atendida",
          finalizada_em: new Date().toISOString(),
        })
        .eq("id", id)
        .select()
        .single()

      if (error) throw error

      if (!senha) {
        return NextResponse.json({ success: false, error: "Senha já foi finalizada" }, { status: 409 })
      }

      const numeroFormatado = formatarNumeroSenha(senha.numero, senha.tipo)

      return NextResponse.json({
        success: true,
        data: {
          ...senha,
          numero: numeroFormatado,
          called_at: senha.chamada_em,
        },
      })
    }

    if (action === "rechamar") {
      if (!id) {
        return NextResponse.json({ success: false, error: "ID da senha inválido" }, { status: 400 })
      }

      const { data: senhaAtual } = await supabase.from("senhas").select("status, guiche").eq("id", id).single()

      if (!senhaAtual) {
        return NextResponse.json({ success: false, error: "Senha não encontrada" }, { status: 404 })
      }

      if (senhaAtual.status !== "chamada") {
        return NextResponse.json(
          { success: false, error: `Senha não pode ser rechamada. Status atual: ${senhaAtual.status}` },
          { status: 400 },
        )
      }

      // Atualiza apenas o timestamp de chamada, mantendo o status e guichê
      const { data: senha, error } = await supabase
        .from("senhas")
        .update({
          chamada_em: new Date().toISOString(),
        })
        .eq("id", id)
        .eq("status", "chamada")
        .select()
        .single()

      if (error) throw error

      if (!senha) {
        return NextResponse.json({ success: false, error: "Erro ao rechamar senha" }, { status: 500 })
      }

      const numeroFormatado = formatarNumeroSenha(senha.numero, senha.tipo)

      return NextResponse.json({
        success: true,
        data: {
          ...senha,
          numero: numeroFormatado,
          called_at: senha.chamada_em,
        },
      })
    }

    return NextResponse.json({ success: false, error: "Ação inválida" }, { status: 400 })
  } catch (error) {
    console.error("[v0] Erro ao processar requisição:", error)
    return NextResponse.json({ success: false, error: "Erro interno do servidor" }, { status: 500 })
  }
}
