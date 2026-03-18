"use client"

export function SenacTicker() {
  const mensagens = [
    "SENAC - Educação que transforma vidas e constrói futuros",
    "Qualidade no atendimento é nossa prioridade",
    "Juntos construímos conhecimento e oportunidades",
    "SENAC - Excelência em educação profissional há mais de 75 anos",
    "Seu futuro começa aqui - Invista em você com o SENAC",
    "Atendimento humanizado e eficiente para você",
  ]

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-primary text-primary-foreground py-3 overflow-hidden shadow-lg z-50">
      <div className="ticker-animation whitespace-nowrap">
        <span className="inline-block px-8 text-lg font-semibold">
          {mensagens.map((msg, index) => (
            <span key={index} className="mx-16">
              ✦ {msg}
            </span>
          ))}
        </span>
      </div>
    </div>
  )
}
