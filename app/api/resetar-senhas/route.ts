import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { verificarAutenticacao } from "@/lib/auth-middleware"

export const dynamic = "force-dynamic"

export async function POST(request: NextRequest) {
  if (!verificarAutenticacao(request)) {
    return NextResponse.json({ success: false, error: "Não autorizado. Faça login novamente." }, { status: 401 })
  }

  try {
    const supabase = await createClient()

    // Verificar se o relatório foi gerado hoje
    const { data: settings, error: settingsError } = await supabase
      .from("settings")
      .select("*")
      .eq("key", "ultimo_relatorio")
      .single()

    if (settingsError && settingsError.code !== "PGRST116") {
      throw settingsError
    }

    if (!settings || !settings.value) {
      return NextResponse.json(
        { success: false, error: "Você precisa gerar o relatório antes de resetar as senhas" },
        { status: 400 },
      )
    }

    const ultimoRelatorio = new Date(settings.value.data)
    const hoje = new Date()
    hoje.setHours(0, 0, 0, 0)

    if (ultimoRelatorio < hoje) {
      return NextResponse.json(
        { success: false, error: "Você precisa gerar o relatório de hoje antes de resetar as senhas" },
        { status: 400 },
      )
    }

    // Deletar todas as senhas
    const { error: deleteError } = await supabase
      .from("senhas")
      .delete()
      .neq("id", "00000000-0000-0000-0000-000000000000")

    if (deleteError) throw deleteError

    return NextResponse.json({
      success: true,
      message: "Todas as senhas foram resetadas com sucesso",
    })
  } catch (error) {
    console.error("[v0] Erro ao resetar senhas:", error)
    return NextResponse.json({ success: false, error: "Erro ao resetar senhas" }, { status: 500 })
  }
}
