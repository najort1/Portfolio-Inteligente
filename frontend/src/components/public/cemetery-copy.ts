import type { LocaleMode, ProjectCemetery } from "@/lib/types";

type RepositorySummary = {
  context: string;
  reason: string;
  lesson: string;
  nextVersion: string;
};
type CuratedReview = Record<LocaleMode, RepositorySummary> & { fingerprint: number };

const summaries: Record<string, CuratedReview> = {
  "najort1/testes-aws": {
    fingerprint: 0xa0586e30,
    pt: {
      context: "Página estática de portfólio.",
      reason: "A avaliação encontrou apenas HTML, sem infraestrutura AWS.",
      lesson: "A própria publicação é parte da evidência de um experimento de infraestrutura.",
      nextVersion: "Versionaria a configuração de hospedagem e documentaria como reproduzir e verificar a publicação da página.",
    },
    en: {
      context: "Static portfolio page.",
      reason: "The review found only HTML and no AWS infrastructure.",
      lesson: "The deployment itself is part of the evidence for an infrastructure experiment.",
      nextVersion: "I’d version the hosting configuration and document how to reproduce and verify the deployment.",
    },
  },
  "najort1/challange-alura-telecomx-2": {
    fingerprint: 0x1df06e44,
    pt: {
      context: "Modelo de previsão de cancelamentos.",
      reason: "Faltavam testes, validação de dados e uma API para servir o modelo.",
      lesson: "Para reutilizar um modelo, o fluxo de treino e previsão precisa funcionar fora do notebook com dados de formato conhecido.",
      nextVersion: "Validaria as entradas e testaria o fluxo com uma amostra fixa. Exporia as previsões por API se outro sistema precisasse consumi-las.",
    },
    en: {
      context: "Model for predicting customer churn.",
      reason: "The model lacked tests, data validation and a serving API.",
      lesson: "A reusable model needs a training and prediction pipeline that runs outside the notebook against a defined data format.",
      nextVersion: "I’d validate inputs and test the pipeline with a fixed sample. I’d expose predictions through an API if another system needed them.",
    },
  },
  "najort1/challange-alura-dados": {
    fingerprint: 0xebf9f17e,
    pt: {
      context: "Análise de dados de lojas da Alura.",
      reason: "O script era monolítico, com caminhos fixos e sem testes.",
      lesson: "Separar os cálculos da leitura dos CSVs facilita verificar os resultados e reaplicar a análise a outras lojas.",
      nextVersion: "Receberia os caminhos dos CSVs por parâmetro e testaria os cálculos com um arquivo pequeno cujo resultado já fosse conhecido.",
    },
    en: {
      context: "Analysis of Alura store data.",
      reason: "The script was monolithic, with hardcoded paths and no tests.",
      lesson: "Separating calculations from CSV loading makes the results easier to verify and the analysis easier to reuse across stores.",
      nextVersion: "I’d accept CSV paths as arguments and test the calculations against a small file with a known result.",
    },
  },
  "najort1/todo-django": {
    fingerprint: 0x89818afa,
    pt: {
      context: "Lista de tarefas e contas em Django.",
      reason: "O projeto seguia o CRUD básico, com testes insuficientes.",
      lesson: "O isolamento entre contas é parte do comportamento central de uma lista de tarefas com login.",
      nextVersion: "Manteria a estrutura simples do Django e testaria criação, conclusão e permissões com tarefas de duas contas diferentes.",
    },
    en: {
      context: "Django to-do list with user accounts.",
      reason: "The project used basic CRUD with limited test evidence.",
      lesson: "Keeping accounts isolated is core behavior for a to-do app with sign-in.",
      nextVersion: "I’d keep the Django structure simple and test creation, completion and permissions with tasks owned by two accounts.",
    },
  },
  "najort1/10-projetos-django": {
    fingerprint: 0x1a14bc6f,
    pt: {
      context: "Coleção de exercícios de Django.",
      reason: "A avaliação não encontrou código ou testes para validar a arquitetura.",
      lesson: "Um exercício que se consegue executar e testar permite avaliar o trabalho com mais precisão.",
      nextVersion: "Escolheria um exercício para publicar com dependências declaradas, instruções de execução e um teste do fluxo principal.",
    },
    en: {
      context: "Collection of Django exercises.",
      reason: "The review found no source or tests to verify the architecture.",
      lesson: "A runnable, testable exercise makes the work easier to assess.",
      nextVersion: "I’d publish one exercise with declared dependencies, setup instructions and a test for its main flow.",
    },
  },
  "najort1/moondance": {
    fingerprint: 0x9e3d5be2,
    pt: {
      context: "Página de links externos feita em Angular.",
      reason: "A lógica concentrava-se em um componente, com testes padrão.",
      lesson: "Numa página de links, os destinos e a navegação por teclado são comportamentos centrais para verificar.",
      nextVersion: "Declararia os links no template e testaria os destinos e a ordem de foco, mantendo a página com poucos componentes.",
    },
    en: {
      context: "Angular page with external links.",
      reason: "One component held the logic, with only default tests.",
      lesson: "On a page of links, destinations and keyboard navigation are the core behaviors to verify.",
      nextVersion: "I’d declare links in the template, test their destinations and focus order, and keep the component structure small.",
    },
  },
  "najort1/aulas-proa": {
    fingerprint: 0xf92db90f,
    pt: {
      context: "Exercícios de sala de aula do Proa.",
      reason: "As atividades eram independentes, sem testes automatizados.",
      lesson: "Cada exercício fica mais fácil de avaliar quando explicita o conceito que pratica e como reproduzir o comportamento.",
      nextVersion: "Organizaria as atividades por tema e escolheria uma para documentar o fluxo, isolar o estado e testar suas regras principais.",
    },
    en: {
      context: "Classroom exercises from Proa.",
      reason: "The exercises were independent and lacked automated tests.",
      lesson: "Each exercise is easier to assess when its learning goal and expected behavior are explicit.",
      nextVersion: "I’d organize the exercises by topic and pick one to document, isolate its state, and test its main rules.",
    },
  },
  "najort1/chupe-shop": {
    fingerprint: 0x7c62ba73,
    pt: {
      context: "Loja experimental em Spring Boot e React.",
      reason: "Faltavam testes funcionais e controle de estoque concorrente.",
      lesson: "O fluxo de compra precisa garantir que cada pedido respeite o estoque disponível, inclusive quando duas pessoas compram ao mesmo tempo.",
      nextVersion: "Restringiria as origens e os métodos do CORS, baixaria o estoque com uma atualização condicional na transação do pedido e testaria duas compras simultâneas da última unidade.",
    },
    en: {
      context: "Experimental shop built with Spring Boot and React.",
      reason: "The shop lacked functional tests and concurrent stock controls.",
      lesson: "The checkout flow must enforce stock limits even when two shoppers place orders at the same time.",
      nextVersion: "I’d restrict CORS origins and methods, use a conditional stock update in the order transaction, and test two simultaneous purchases of the last item.",
    },
  },
  "najort1/challange-one-amigo-secreto": {
    fingerprint: 0x00ef28b7,
    pt: {
      context: "Exercício de sorteio de amigo secreto.",
      reason: "O sorteio escolhia um nome, sem formar pares ou testar a lógica.",
      lesson: "Um sorteio válido precisa contemplar todos os participantes, com atribuições únicas e sem tirar o próprio nome.",
      nextVersion: "Separaria o sorteio da interface e testaria a unicidade das atribuições, a ausência de autoatribuição e o caso de participantes insuficientes.",
    },
    en: {
      context: "Secret Santa drawing exercise.",
      reason: "The draw picked one name, with no pairing logic or tests.",
      lesson: "A valid draw needs one unique recipient for every participant, with no self-matches.",
      nextVersion: "I’d separate the draw from the interface and test for unique assignments, no self-matches, and too few participants.",
    },
  },
  "najort1/challange-alura-telecomx": {
    fingerprint: 0xc3e0132e,
    pt: {
      context: "Exercício de preparo de dados de telefonia.",
      reason: "A avaliação não conseguiu verificar código e testes do fluxo.",
      lesson: "Um fluxo de dados é mais fácil de validar quando outra pessoa consegue reproduzi-lo a partir dos mesmos insumos.",
      nextVersion: "Fixaria as versões das dependências, publicaria uma amostra de entrada e testaria a transformação com dados válidos e incompletos.",
    },
    en: {
      context: "Telecom data preparation exercise.",
      reason: "The review could not verify the pipeline source or tests.",
      lesson: "A data pipeline is easier to validate when someone else can run it with the same inputs.",
      nextVersion: "I’d pin dependency versions, publish a small input sample, and test the transformation with valid and incomplete data.",
    },
  },
  "najort1/faculdade": {
    fingerprint: 0x0226b580,
    pt: {
      context: "Apresentação sobre o telégrafo de Chappe.",
      reason: "O projeto tinha slides estáticos, sem módulos ou testes.",
      lesson: "A interação principal de uma apresentação é chegar à cena desejada, seja por teclado ou por gestos.",
      nextVersion: "Isolaria a mudança de cena e testaria os limites da apresentação, a ordem de foco e a equivalência entre teclado e toque.",
    },
    en: {
      context: "Presentation about the Chappe telegraph.",
      reason: "The project was a set of static slides without modules or tests.",
      lesson: "The main interaction in a presentation is reaching the intended slide, whether by keyboard or gesture.",
      nextVersion: "I’d isolate slide navigation and test the first and last slides, focus order, and parity between keyboard and touch controls.",
    },
  },
};

const SUMMARY_LIMIT = 140;

// FNV-1a over the normalized review keeps editorial copy tied to its source text.
function reviewFingerprint(review: string) {
  const text = review.replace(/\s+/g, " ").trim();
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(index), 16777619);
  }
  return hash >>> 0;
}

function shortenText(value: string, limit: number) {
  const text = value.replace(/\s+/g, " ").trim();
  if (text.length <= limit) return text;

  const excerpt = text.slice(0, limit - 1).replace(/[\uD800-\uDBFF]$/, "");
  const lastSpace = excerpt.lastIndexOf(" ");
  return `${lastSpace > limit / 2 ? excerpt.slice(0, lastSpace) : excerpt.trimEnd()}…`;
}

export function getArchiveSummary(project: ProjectCemetery, locale: LocaleMode) {
  const isEn = locale === "en";
  const reasonLabel = isEn ? "Archived:" : "Motivo:";
  const repository = project.github_repo_name?.toLowerCase();
  const justification = project.technical_justification?.trim();
  const savedReview = repository ? summaries[repository] : undefined;
  const curated = savedReview && justification && reviewFingerprint(justification) === savedReview.fingerprint
    ? savedReview[locale]
    : undefined;
  const sourceLanguage = project.source === "GITHUB_AI" ? "pt-BR" : undefined;

  const primaryLanguage = project.primary_language?.trim();
  const fallbackContext = primaryLanguage
    ? isEn ? `Primary language: ${primaryLanguage}.` : `Linguagem principal: ${primaryLanguage}.`
    : isEn ? "Repository reviewed for the portfolio." : "Repositório avaliado para o portfólio.";
  const context = curated?.context ?? shortenText(fallbackContext, 52);

  const fallbackReason = isEn ? "No technical review was recorded." : "Parecer técnico não registrado.";
  const reason = shortenText(curated?.reason ?? (justification || fallbackReason), SUMMARY_LIMIT - context.length - reasonLabel.length - 2);

  return { context, reason, reasonLabel, reflection: curated, sourceLanguage, reasonLanguage: !curated && justification ? sourceLanguage : undefined };
}
