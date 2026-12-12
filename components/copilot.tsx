"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Icon } from "./ui/icon";
import { accountPresentation, useMerchant } from "./merchant-context";
const topics = [
  {
    id: "start",
    label: "Como começar?",
    icon: "play",
    href: "/dashboard/onboarding",
    answer:
      "Cria a tua conta, confirma o email e explora o modo DEMO. A ativação depende da confirmação financeira e das validações aplicáveis. Um comprovativo não confirma um pagamento.",
  },
  {
    id: "licenses",
    label: "Licenças e encomendas",
    icon: "layers",
    href: "/dashboard/licenses",
    answer:
      "Consulta as tuas licenças no painel. No catálogo encontras as condições devolvidas pela plataforma. A aquisição de uma licença não ativa automaticamente o processamento de pagamentos.",
  },
  {
    id: "activation",
    label: "Acompanhar a ativação",
    icon: "shield",
    href: "/dashboard/onboarding",
    answer:
      "O estado da conta é confirmado pelo servidor. As validações e a ativação são acompanhadas pela equipa. Este guia não aprova documentação nem altera o estado da conta.",
  },
  {
    id: "integration",
    label: "Integração técnica",
    icon: "code",
    href: "/dashboard/developers",
    answer:
      "Consulta a documentação e o estado das chaves API. As funcionalidades são disponibilizadas segundo as permissões confirmadas pela plataforma. Este guia não gera credenciais nem executa operações.",
  },
  {
    id: "releases",
    label: "Liberações previstas",
    icon: "chart",
    href: "/dashboard/releases",
    answer:
      "Consulta a página Liberações previstas. As previsões dependem dos dados disponibilizados pela plataforma para a tua conta.",
  },
  {
    id: "support",
    label: "Contactar suporte",
    icon: "support",
    href: "/dashboard/support",
    answer:
      "O atendimento em tempo real ainda não está ligado nesta versão. Não envies credenciais, documentos ou dados de pagamento. Este guia não cria tickets nem executa operações.",
  },
];
type Message = { id: string; question: string; answer: string; href: string };
type GuideRequest = { topic?: string; query?: string };

function showGuide(detail?: GuideRequest) {
  window.dispatchEvent(new CustomEvent("mbpro:copilot", { detail }));
}

export function Copilot() {
  const path = usePathname(),
    { profile } = useMerchant(),
    state = accountPresentation(profile?.merchant);
  const [open, setOpen] = useState(false),
    [expanded, setExpanded] = useState(false),
    [messages, setMessages] = useState<Message[]>([]),
    [query, setQuery] = useState("");
  const panel = useRef<HTMLDivElement>(null),
    trigger = useRef<HTMLButtonElement>(null),
    source = useRef<HTMLElement | null>(null),
    latest = useRef<HTMLDivElement>(null);
  const select = useCallback((topic: (typeof topics)[number]) => {
    setMessages((m) => [
      ...m,
      {
        id: `${Date.now()}-${m.length}`,
        question: topic.label,
        answer: topic.answer,
        href: topic.href,
      },
    ]);
    setQuery("");
  }, []);
  useEffect(() => {
    const show = (event: Event) => {
      source.current = document.activeElement as HTMLElement;
      const request = (event as CustomEvent<GuideRequest | undefined>).detail;
      const topic = topics.find((item) => item.id === request?.topic);
      if (topic) select(topic);
      if (request?.query !== undefined) setQuery(request.query);
      setOpen(true);
    };
    window.addEventListener("mbpro:copilot", show);
    return () => window.removeEventListener("mbpro:copilot", show);
  }, [select]);
  useEffect(() => {
    if (open) panel.current?.focus();
  }, [open]);
  useEffect(() => {
    latest.current?.scrollIntoView({ block: "nearest" });
  }, [messages]);
  useEffect(() => {
    setMessages([]);
  }, [profile?.user?.email]);
  function close() {
    setOpen(false);
    (source.current?.isConnected ? source.current : trigger.current)?.focus();
  }
  const contextTopic =
    path.includes("licenses") || path.includes("reservations")
      ? "licenses"
      : path.includes("developers") || path.includes("api-keys")
        ? "integration"
        : state.restricted
          ? "support"
          : state.active
            ? "activation"
            : "start";
  const ordered = [...topics]
    .sort((a, b) =>
      a.id === contextTopic ? -1 : b.id === contextTopic ? 1 : 0,
    )
    .filter((t) =>
      `${t.label} ${t.answer}`.toLowerCase().includes(query.toLowerCase()),
    );
  return (
    <>
      <button
        ref={trigger}
        className={`copilot-fab ${path.startsWith("/dashboard") || path.startsWith("/admin") ? "workspace-copilot-fab" : ""}`}
        onClick={() => {
          if (open) close();
          else {
            source.current = trigger.current;
            setOpen(true);
          }
        }}
        aria-expanded={open}
        aria-controls="mbpro-copilot"
      >
        <Icon name="sparkle" />
        {open ? "Fechar guia" : "Copilot"}
      </button>
      {open && (
        <div
          ref={panel}
          className={`copilot-panel premium-copilot ${expanded ? "copilot-expanded" : ""}`}
          id="mbpro-copilot"
          role="dialog"
          aria-labelledby="copilot-title"
          tabIndex={-1}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              close();
            }
          }}
        >
          <header>
            <span className="copilot-emblem">
              <Icon name="sparkle" size={25} />
            </span>
            <div>
              <h2 id="copilot-title">MB-Pro Copilot</h2>
              <p>O teu guia da plataforma</p>
            </div>
            <button
              className="icon-button copilot-expand"
              aria-label={expanded ? "Recolher painel" : "Expandir painel"}
              aria-pressed={expanded}
              onClick={() => setExpanded(!expanded)}
            >
              <Icon name="collapse" size={16} />
            </button>
            <button
              className="icon-button"
              onClick={close}
              aria-label="Fechar Copilot"
            >
              <Icon name="close" size={18} />
            </button>
          </header>
          <div className="guide-disclosure">
            <span>Guia informativo</span>Respostas locais · sem motor de IA ou
            operações automáticas.
          </div>
          <div
            className="copilot-conversation"
            role="log"
            aria-label="Histórico do guia"
            aria-live="polite"
          >
            <div className="guide-message">
              <strong>Olá! Vamos ao próximo passo?</strong>
              <p>
                {path.startsWith("/dashboard")
                  ? `Estado da conta: ${state.label}. `
                  : "Conhece a MBWAY.PRO ao teu ritmo. "}
                {state.restricted
                  ? "Posso indicar onde consultar o acompanhamento da conta."
                  : "Escolhe um tema para encontrares orientação sobre licenças, onboarding ou integração."}
              </p>
            </div>
            {messages.map((m) => (
              <div key={m.id} className="guide-exchange">
                <p className="guide-question">{m.question}</p>
                <div className="guide-message">
                  <p>{m.answer}</p>
                  <Link href={m.href} onClick={close}>
                    Abrir página
                    <Icon name="arrow" size={14} />
                  </Link>
                </div>
              </div>
            ))}
            <div ref={latest} />
          </div>
          <div className="copilot-suggestions">
            <span className="suggestion-caption">
              {messages.length ? "CONTINUAR A EXPLORAR" : "SUGESTÕES PARA TI"}
            </span>
            {ordered.map((t) => (
              <button key={t.id} onClick={() => select(t)}>
                <Icon name={t.icon} size={20} />
                {t.label}
                <Icon name="chevron" size={14} />
              </button>
            ))}
            {!ordered.length && (
              <p>
                Não encontrámos esse tema. Experimenta “licenças” ou “suporte”.
              </p>
            )}
          </div>
          <footer>
            <label htmlFor="guide-search" className="sr-only">
              Procurar no guia
            </label>
            <div className="guide-search">
              <Icon name="search" size={17} />
              <input
                id="guide-search"
                placeholder="Procurar um tema no guia…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            {messages.length > 0 && (
              <button className="clear-history" onClick={() => setMessages([])}>
                Limpar histórico desta sessão
              </button>
            )}
          </footer>
        </div>
      )}
    </>
  );
}
export function OpenCopilot({
  children,
  className,
  label,
}: {
  children: React.ReactNode;
  className?: string;
  label?: string;
}) {
  return (
    <button
      className={className}
      aria-label={label}
      onClick={() => showGuide()}
    >
      {children}
    </button>
  );
}

const overviewTopics = [
  ["licenses", "Escolher a melhor licença"],
  ["activation", "Acompanhar a minha ativação"],
  ["integration", "Integrar a API no meu website"],
  ["releases", "Consultar liberações previstas"],
];

export function CopilotOverview() {
  return (
    <aside className="overview-guide" aria-labelledby="overview-guide-title">
      <header>
        <span className="copilot-emblem">
          <Icon name="sparkle" size={24} />
        </span>
        <div>
          <h2 id="overview-guide-title">MB-Pro Copilot</h2>
          <p>O teu guia da plataforma</p>
        </div>
      </header>
      <p className="overview-guide-welcome">Olá! Como posso ajudar-te hoje?</p>
      <div className="overview-guide-topics">
        {overviewTopics.map(([topic, label]) => (
          <button
            key={topic}
            type="button"
            onClick={() => showGuide({ topic })}
          >
            <Icon
              name={topics.find((item) => item.id === topic)?.icon ?? "sparkle"}
              size={17}
            />
            <span>{label}</span>
            <Icon name="arrow" size={14} />
          </button>
        ))}
      </div>
      <form
        className="overview-guide-search"
        onSubmit={(event) => {
          event.preventDefault();
          const query = new FormData(event.currentTarget).get("query");
          showGuide({ query: typeof query === "string" ? query.trim() : "" });
        }}
      >
        <label className="sr-only" htmlFor="overview-guide-search">
          Pesquisar temas no Copilot
        </label>
        <input
          id="overview-guide-search"
          name="query"
          type="search"
          placeholder="Procura um tema…"
        />
        <button type="submit" aria-label="Pesquisar no Copilot">
          <Icon name="arrow" size={17} />
        </button>
      </form>
    </aside>
  );
}
