import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { verificarAutenticacao } from "@/lib/auth-middleware"
import * as XLSX from "xlsx"

export const dynamic = "force-dynamic"

function formatarNumeroSenha(numero: number, tipo: "normal" | "preferencial"): string {
  const prefixo = tipo === "preferencial" ? "P" : "N"
  return `${prefixo}${String(numero).padStart(3, "0")}`
}

export async function GET(request: NextRequest) {
  console.log("[v0] Iniciando geração de relatório - verificando autenticação")

  const authResult = verificarAutenticacao(request)
  if (!authResult) {
    console.log("[v0] Autenticação falhou")
    return NextResponse.json({ success: false, error: "Não autorizado. Faça login novamente." }, { status: 401 })
  }

  try {
    console.log("[v0] Autenticação OK - gerando relatório Excel")
    const supabase = await createClient()

    const hoje = new Date()
    hoje.setHours(0, 0, 0, 0)

    console.log("[v0] Buscando senhas desde:", hoje.toISOString())

    const { data: senhas, error } = await supabase
      .from("senhas")
      .select("*")
      .gte("created_at", hoje.toISOString())
      .order("created_at", { ascending: true })

    if (error) {
      console.error("[v0] Erro ao buscar senhas do banco:", error)
      return NextResponse.json({ success: false, error: "Erro ao buscar dados do banco" }, { status: 500 })
    }

    console.log("[v0] Senhas encontradas:", senhas?.length || 0)

    if (!senhas || senhas.length === 0) {
      console.log("[v0] Nenhuma senha encontrada hoje")
    }

    // Função para calcular duração do atendimento
    const calcularDuracao = (iniciado_em: string | null, finalizada_em: string | null): string => {
      if (!iniciado_em || !finalizada_em) return "-"
      const inicio = new Date(iniciado_em).getTime()
      const fim = new Date(finalizada_em).getTime()
      const diferencaMs = fim - inicio
      const minutos = Math.floor(diferencaMs / 1000 / 60)
      const segundos = Math.floor((diferencaMs / 1000) % 60)
      return `${minutos}m ${segundos}s`
    }

    // Mapear status para texto mais descritivo
    const mapearStatus = (status: string): string => {
      switch (status) {
        case "aguardando":
          return "Aguardando"
        case "chamada":
          return "Aguardando Cliente"
        case "em_atendimento":
          return "Em Atendimento"
        case "atendida":
          return "Finalizado"
        default:
          return status
      }
    }

    const dadosExcel =
      senhas?.map((senha) => ({
        Número: formatarNumeroSenha(senha.numero, senha.tipo),
        Tipo: senha.tipo === "preferencial" ? "Preferencial" : "Normal",
        Status: mapearStatus(senha.status),
        Guichê: senha.guiche || "-",
        "Gerada em": new Date(senha.created_at).toLocaleString("pt-BR"),
        "Chamada em": senha.chamada_em ? new Date(senha.chamada_em).toLocaleString("pt-BR") : "-",
        "Iniciado em": senha.iniciado_em ? new Date(senha.iniciado_em).toLocaleString("pt-BR") : "-",
        "Finalizado em": senha.finalizada_em ? new Date(senha.finalizada_em).toLocaleString("pt-BR") : "-",
        "Duração Atendimento": calcularDuracao(senha.iniciado_em, senha.finalizada_em),
      })) || []

    console.log("[v0] Criando workbook Excel com", dadosExcel.length, "linhas")

    const workbook = XLSX.utils.book_new()
    const worksheet = XLSX.utils.json_to_sheet(dadosExcel)

    const columnWidths = [
      { wch: 10 },  // Número
      { wch: 15 },  // Tipo
      { wch: 18 },  // Status
      { wch: 10 },  // Guichê
      { wch: 20 },  // Gerada em
      { wch: 20 },  // Chamada em
      { wch: 20 },  // Iniciado em
      { wch: 20 },  // Finalizado em
      { wch: 18 },  // Duração Atendimento
    ]
    worksheet["!cols"] = columnWidths

    XLSX.utils.book_append_sheet(workbook, worksheet, "Relatório do Dia")

    console.log("[v0] Gerando buffer do arquivo Excel")
    const excelBuffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" })

    const dataAtual = new Date().toLocaleDateString("pt-BR").replace(/\//g, "-")

    console.log("[v0] Arquivo Excel gerado com sucesso, tamanho:", excelBuffer.length, "bytes")

    try {
      const { error: settingsError } = await supabase.from("settings").upsert(
        {
          key: "ultimo_relatorio",
          value: { data: new Date().toISOString(), senhas: senhas?.length || 0 },
          updated_at: new Date().toISOString(),
        },
        {
          onConflict: "key",
        },
      )

      if (settingsError) {
        console.error("[v0] Erro ao registrar relatório:", settingsError.message)
      } else {
        console.log("[v0] Relatório registrado com sucesso")
      }
    } catch (settingsErr) {
      console.error("[v0] Exceção ao registrar relatório:", settingsErr)
    }

    console.log("[v0] Enviando arquivo Excel para download")
    return new NextResponse(excelBuffer, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="relatorio-senhas-${dataAtual}.xlsx"`,
        "Content-Length": excelBuffer.length.toString(),
      },
    })
  } catch (error: any) {
    console.error("[v0] Erro crítico ao gerar relatório Excel:", error)
    console.error("[v0] Stack trace:", error.stack)
    return NextResponse.json(
      {
        success: false,
        error: "Erro ao gerar relatório: " + (error.message || "Erro desconhecido"),
      },
      { status: 500 },
    )
  }
}
