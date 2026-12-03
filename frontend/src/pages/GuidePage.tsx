import { BookOpen } from 'lucide-react';
import { PageHeader } from '@/components/ui';

const SECTIONS = [
  {
    title: 'Frequência de treinamento',
    points: [
      'Treinar cada grupo muscular aproximadamente 2–3 vezes por semana.',
      'Distribuir o volume semanal entre diferentes sessões.',
      'Priorizar consistência e recuperação.',
    ],
  },
  {
    title: 'Volume de treinamento',
    points: [
      'Referência inicial de aproximadamente 5–10/12 séries por grupo muscular na semana.',
      'Avaliar a resposta individual antes de alterar o volume.',
      'Não aumentar o volume automaticamente.',
      'Considerar o estímulo indireto dos exercícios compostos.',
    ],
  },
  {
    title: 'Calorias',
    points: [
      'Estimar inicialmente a manutenção utilizando peso corporal × 33 (para 68 kg: 2.244 kcal).',
      'Manter a estimativa por 1–2 semanas para validar.',
      'Ajustar a ingestão em aproximadamente 5–10% conforme o objetivo.',
      'Avaliar a tendência do peso, não apenas um dia isolado.',
    ],
  },
  {
    title: 'Proteínas, Gorduras e Carboidratos',
    points: [
      'Proteínas: referência de 1,6–2,2 g/kg (meta inicial ~139 g/dia), distribuída entre 3–4+ refeições.',
      'Gorduras: referência aproximada de 1 g/kg, priorizando azeite, castanhas e abacate.',
      'Carboidratos: completar as calorias restantes favorecendo energia e desempenho.',
    ],
  },
  {
    title: 'Recuperação',
    points: [
      'Priorizar 7–9 horas de sono.',
      'Considerar o impacto do jiu-jitsu na recuperação muscular.',
      'Evitar acumular volume excessivo sem necessidade.',
    ],
  },
  {
    title: 'Monitoramento',
    points: [
      'Peso: registrar de 3–7 vezes por semana, pela manhã, após ir ao banheiro e antes de comer.',
      'Cintura: registrar semanalmente. Fotos: mensalmente. Cargas: em todos os treinos.',
      'Ajustes calóricos devem considerar tendências de 2–3 semanas, e não oscilações isoladas.',
    ],
  },
];

export function GuidePage() {
  return (
    <div className="flex flex-col gap-3">
      <PageHeader
        title="Princípios do planejamento"
        subtitle="Biblioteca de orientações e base científica"
        back="/perfil"
        action={<BookOpen className="mt-1 h-5 w-5 text-gold" />}
      />

      {SECTIONS.map((s) => (
        <section key={s.title} className="card">
          <h2 className="mb-2 font-semibold text-gold">{s.title}</h2>
          <ul className="flex flex-col gap-1.5 text-sm text-muted">
            {s.points.map((p) => (
              <li key={p}>• {p}</li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
