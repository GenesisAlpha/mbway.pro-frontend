"use client";

import { useState } from "react";
import { Brand } from "./brand";
import { Icon } from "./ui/icon";
import type { SeasonConfig } from "@/lib/season";

const benefits = {
  login: [
    ["bolt", "Gestão de licenças e contas"],
    ["chart", "Acompanhamento da operação"],
    ["layers", "Onboarding guiado"],
    ["shield", "Segurança e controlo de acesso"],
  ],
  register: [
    ["bolt", "Ativação guiada, etapa a etapa"],
    ["layers", "Acesso à experiência DEMO"],
    ["shield", "Segurança e controlo de acesso"],
    ["support", "Apoio durante a integração"],
  ],
};

export function AuthAtmosphere({
  mode,
  season,
}: {
  mode: "login" | "register";
  season: SeasonConfig;
}) {
  const [paused, setPaused] = useState(false);
  const register = mode === "register";

  return (
    <aside
      className={`auth-atmosphere premium-atmosphere ${paused ? "is-paused" : ""}`}
      data-season={season.theme}
      data-intensity={season.intensity}
    >
      <div className="auth-landscape" aria-hidden="true">
        <div className="auth-light-current" />
      </div>
      <div className="auth-scene-top">
        <Brand />
        <button
          type="button"
          className="auth-motion-toggle"
          aria-pressed={paused}
          aria-label={
            paused
              ? "Retomar animação decorativa"
              : "Pausar animação decorativa"
          }
          onClick={() => setPaused(!paused)}
        >
          <span aria-hidden="true">{paused ? "▷" : "Ⅱ"}</span>
        </button>
      </div>
      <div className="auth-editorial-copy">
        <p className="auth-scene-title">
          {register ? (
            <>
              Cria a tua conta
              <br />e prepara a tua operação.
            </>
          ) : (
            <>
              Acede à tua conta
              <br />e gere toda a operação.
            </>
          )}
        </p>
        <p>
          {register
            ? "Começa com um registo guiado e explora a plataforma em modo DEMO."
            : "Licenças, pagamentos, onboarding e suporte, num só lugar."}
        </p>
        <ul className="auth-value-list">
          {benefits[mode].map(([icon, label]) => (
            <li key={label}>
              <span>
                <Icon name={icon} size={19} />
              </span>
              {label}
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
