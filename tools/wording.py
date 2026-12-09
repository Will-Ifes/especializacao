"""Editorial wording used in the current edition and its catalog export."""

import re

EDITIONS = {
    "Afirmação do CV": "Competência em avaliação",
    "CV anterior": "referência de estudo",
    "prática técnica e carreira": "prática de engenharia",
    "tecnologia listada / carreira": "tecnologia complementar",
    "portfólio": "registro de projetos",
    "Use RH (CV anterior)": "Portal web (exercício histórico)",
    "Otus7 (CV anterior)": "Processamento de dados (exercício histórico)",
    "Use RH": "Portal web",
    "Otus7": "Processamento de dados",
    "SoftExpert": "Biblioteca de interface",
    "Atman": "Monitoramento em tempo real",
    "Career Mastery": "Prática em engenharia",
    "série LinkedIn": "série de engenharia",
    "Meu currículo": "Mapa da formação",
    "do seu currículo": "da formação",
    "no seu currículo": "na formação",
    "a partir do seu currículo": "a partir de cenários de produto",
    "Currículo e projetos": "Mapa da formação e projetos",
    "Treinar currículo": "Praticar decisões",
    "Defenda seu currículo": "Explique suas decisões",
    "defender currículo": "justificar decisões técnicas",
    "defesa do currículo": "análise de decisões",
    "defesa de currículo": "apresentação de decisões",
    "Currículo é promessa de competência": "Uma evidência permite verificar uma competência",
    "entrevistas e pilotos reais": "conversas com usuários e pilotos reais",
    "entrevista simulada de operador": "conversa guiada com operador",
    "explicação de entrevista": "explicação técnica",
    "Armadilha de entrevista": "Armadilha na análise",
    "Aprofundamento de entrevista": "Análise de uma decisão técnica",
    "resposta de entrevista": "resposta técnica",
    "entrevista simulada": "simulação de revisão técnica",
    "entrevista encadeada": "prática com perguntas progressivas",
    "entrevista sênior": "análise técnica avançada",
    "próxima entrevista": "próxima atividade prática",
    "diagnóstico do currículo e as experiências descritas anteriormente": "mapeamento de competências e os cenários didáticos",
    "Currículo": "Mapa da formação",
    "currículo": "plano de estudos",
    "currículos": "roteiros de formação",
    "Entrevistador": "Pessoa revisora",
    "entrevistador": "pessoa revisora",
    "Entrevistas": "Práticas técnicas",
    "entrevistas": "práticas técnicas",
    "Entrevista": "Prática técnica",
    "entrevista": "prática técnica",
}
pattern = re.compile(r"(?:(?<!\w)|(?<=\\n))(?:" + "|".join(map(re.escape, sorted(EDITIONS, key=len, reverse=True))) + r")(?!\w)")


def professional_wording(text):
    return pattern.sub(lambda match: EDITIONS[match.group()], text)
