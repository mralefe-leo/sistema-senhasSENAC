import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

const DADOS_PADRAO = {
  senhas_geradas_hoje: 0,
  senhas_atendidas_hoje: 0,
  tempo_medio_espera: 0,
  guiches_ativos: 0,
  fila_atual: 0,
  normal_aguardando: 0,
  preferencial_aguardando: 0,
  senhas_preferenciais_hoje: 0,
}

export async function GET() {
  try {
    let supabase
    try {
      supabase = await createClient()
    } catch (error) {
      console.error("[v0] Erro ao criar cliente Supabase:", error)
      return NextResponse.json({
        success: true,
        data: DADOS_PADRAO,
        warning: "Supabase não configurado. Usando dados padrão.",
      })
    }

    const hoje = new Date()
    const inicioHoje = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()).toISOString()

    // Buscar todas as senhas de hoje
    const { data: senhasHoje, error } = await supabase.from("senhas").select("*").gte("created_at", inicioHoje)

    if (error) {
      console.error("[v0] Erro ao buscar senhas:", error)
      return NextResponse.json({
        success: true,
        data: DADOS_PADRAO,
        warning: "Erro ao buscar dados. Usando dados padrão.",
      })
    }

    if (!senhasHoje) {
      return NextResponse.json({
        success: true,
        data: DADOS_PADRAO,
      })
    }

    const senhasAguardando = senhasHoje.filter((s) => s.status === "aguardando")
    const senhasChamadas = senhasHoje.filter((s) => s.status === "chamada")
    const senhasEmAtendimento = senhasHoje.filter((s) => s.status === "em_atendimento")
    const senhasAtendidas = senhasHoje.filter((s) => s.status === "atendida")
    const senhasPreferenciais = senhasHoje.filter((s) => s.tipo === "preferencial")

    const normalAguardando = senhasAguardando.filter((s) => s.tipo === "normal").length
    const preferencialAguardando = senhasAguardando.filter((s) => s.tipo === "preferencial").length

    // Calcular tempo médio de espera (da criação até ser chamada)
    let tempoMedioEspera = 0
    const senhasComChamada = [...senhasAtendidas, ...senhasEmAtendimento, ...senhasChamadas].filter(
      (s) => s.chamada_em && s.created_at
    )
    if (senhasComChamada.length > 0) {
      const tempos = senhasComChamada.map((s) => {
        const criacao = new Date(s.created_at).getTime()
        const chamada = new Date(s.chamada_em!).getTime()
        return (chamada - criacao) / 1000 / 60 // minutos
      })
      tempoMedioEspera = Math.round(tempos.reduce((a, b) => a + b, 0) / tempos.length)
    }

    // Calcular tempo médio de atendimento (do início até finalizar)
    let tempoMedioAtendimento = 0
    const senhasFinalizadas = senhasAtendidas.filter((s) => s.iniciado_em && s.finalizada_em)
    if (senhasFinalizadas.length > 0) {
      const tempos = senhasFinalizadas.map((s) => {
        const inicio = new Date(s.iniciado_em!).getTime()
        const fim = new Date(s.finalizada_em!).getTime()
        return (fim - inicio) / 1000 / 60 // minutos
      })
      tempoMedioAtendimento = Math.round(tempos.reduce((a, b) => a + b, 0) / tempos.length)
    }

    return NextResponse.json({
      success: true,
      data: {
        senhas_geradas_hoje: senhasHoje.length,
        senhas_atendidas_hoje: senhasAtendidas.length,
        tempo_medio_espera: tempoMedioEspera || 0,
        tempo_medio_atendimento: tempoMedioAtendimento || 0,
        guiches_ativos: senhasChamadas.length + senhasEmAtendimento.length,
        senhas_em_atendimento: senhasEmAtendimento.length,
        senhas_chamadas: senhasChamadas.length,
        fila_atual: senhasAguardando.length,
        normal_aguardando: normalAguardando,
        preferencial_aguardando: preferencialAguardando,
        senhas_preferenciais_hoje: senhasPreferenciais.length,
      },
    })
  } catch (error) {
    console.error("[v0] Erro ao buscar estatísticas:", error)
    return NextResponse.json({
      success: true,
      data: DADOS_PADRAO,
      warning: "Erro inesperado. Usando dados padrão.",
    })
  }
}
