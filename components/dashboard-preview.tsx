import { Icon } from "./ui/icon";
import { BrandMark } from "./brand";
const bars = [
  12, 17, 14, 20, 17, 25, 21, 34, 30, 39, 32, 48, 42, 57, 49, 64, 58, 73, 66,
  84, 77, 91,
];
export function DashboardPreview() {
  return (
    <figure className="preview-scene">
      <div className="preview-dashboard" aria-hidden="true">
        <aside className="preview-sidebar">
          <div className="mb-brand">
            <BrandMark />
            <span>MB-Pro</span>
          </div>
          <div className="preview-nav">
            {[
              ["grid", "Dashboard"],
              ["wallet", "Contas"],
              ["layers", "Licenças"],
              ["arrow", "Pagamentos"],
              ["document", "Onboarding"],
              ["sparkle", "Copilot"],
              ["support", "Suporte"],
            ].map(([icon, label], i) => (
              <div key={label} className={i === 0 ? "selected" : ""}>
                <Icon name={icon} size={15} />
                {label}
              </div>
            ))}
          </div>
          <span>
            MBWAY.PRO
            <br />O teu espaço de operação.
          </span>
        </aside>
        <div className="preview-content">
          <header>
            <div>
              <h2>
                Bom dia! <span aria-hidden="true">☀</span>
              </h2>
              <p>Acompanha a operação a partir do teu painel.</p>
            </div>
            <span className="preview-demo">DEMO</span>
            <span className="preview-bell">
              <Icon name="bell" size={17} />
            </span>
            <span className="preview-profile">
              <span className="preview-avatar">MP</span> Empresa DEMO
            </span>
          </header>
          <div className="preview-licenses">
            {["D0 Limited", "D0 Unlimited", "D3 Unlimited"].map((name, i) => (
              <div className="preview-panel" key={name}>
                <div className="preview-license-top">
                  <Icon name="layers" />
                  <span
                    className={i === 2 ? "preview-tag waiting" : "preview-tag"}
                  >
                    {i === 2 ? "Em preparação" : "Ilustrativo"}
                  </span>
                </div>
                <h3>{name}</h3>
                <p>{i === 2 ? "A acompanhar" : "Licença de demonstração"}</p>
                <div className="preview-progress">
                  <i style={{ width: i === 2 ? "42%" : "100%" }} />
                </div>
              </div>
            ))}
          </div>
          <div className="preview-middle">
            <div className="preview-panel preview-account">
              <h3>Área de licenciamento</h3>
              <div className="preview-account-content">
                <div className="license-pass">
                  <span>
                    MB-Pro <Icon name="layers" size={18} />
                  </span>
                  <strong>LICENÇA DEMO</strong>
                  <small>Referência de licenciamento</small>
                </div>
                <div>
                  <div className="preview-account-field">
                    <span className="preview-small">Estado da conta</span>
                    <strong>Em validação</strong>
                  </div>
                  <div className="preview-account-field">
                    <span className="preview-small">Referência DEMO</span>
                    <strong>MBP-DEMO-001</strong>
                  </div>
                </div>
              </div>
            </div>
            <div className="preview-panel preview-onboarding">
              <h3>
                Onboarding <Icon name="chevron" size={13} />
              </h3>
              <div className="preview-onboarding-inner">
                <div className="progress-ring">
                  <span>75%</span>
                </div>
                <ul>
                  <li>
                    <Icon name="check" size={12} /> Dados da empresa
                  </li>
                  <li>
                    <Icon name="check" size={12} /> Documentação
                  </li>
                  <li>
                    <Icon name="check" size={12} /> Perfil preparado
                  </li>
                  <li>
                    <Icon name="clock" size={12} /> Ativação final
                  </li>
                </ul>
              </div>
            </div>
          </div>
          <div className="preview-panel preview-chart">
            <div>
              <h3>Atividade ilustrativa</h3>
              <div className="chart-bars" aria-hidden="true">
                {bars.map((height, i) => (
                  <i
                    key={i}
                    style={{
                      height: `${height}%`,
                      animationDelay: `${i * 25}ms`,
                    }}
                  />
                ))}
              </div>
            </div>
            <div>
              <strong>Visão geral</strong>
              <p>Últimos 30 dias · DEMO</p>
            </div>
          </div>
        </div>
      </div>
      <figcaption className="preview-caption">
        <Icon name="lock" size={11} /> Pré-visualização DEMO · Dados
        ilustrativos
      </figcaption>
    </figure>
  );
}
