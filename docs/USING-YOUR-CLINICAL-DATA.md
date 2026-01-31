# Using Your Clinical Data

## Overview
Este guia explica como usar seus dados reais de exames oftalmológicos para configurar o sistema VisionAid de forma personalizada.

---

## Dados Clínicos Úteis

### 1. Paquimetria Ultrassônica (Espessura Corneal)
**O que é**: Medida da espessura da córnea em micrômetros (μm)

**Valores Normais**: 520-550 μm
**Ceratocone**:
- Leve: 480-520 μm
- Moderado: 450-480 μm
- Avançado: 400-450 μm
- Severo: < 400 μm

**Exemplo do Usuário**:
- OD (Olho Direito): 450 μm → **Ceratocone Avançado**
- OS (Olho Esquerdo): 485 μm → **Normal/Borderline**

**Como Usar**:
1. Abra "Configure Profile"
2. Selecione "Keratoconus" para OD
3. Insira "450" no campo "Corneal Thickness"
4. Sistema automaticamente classifica como Stage 2-3

### 2. Ceratometria (K-Reading)
**O que é**: Medida da curvatura corneal em dioptrias (D)

**Valores Normais**: 42-46 D
**Ceratocone**:
- Leve: 48-50 D
- Moderado: 50-53 D
- Avançado: 53-55 D
- Severo: > 55 D

**Como Obter**: Exame de topografia ou ceratometria
**Formato no Exame**: "K1: 44.5 D, K2: 46.2 D" ou "Km: 45.3 D"

**Como Usar**:
- Use o valor mais alto (K2 ou Kmax)
- Insira no campo "Steepest K-Reading"

### 3. Refração (Grau dos Óculos)
**O que é**: Prescrição óptica

**Formato**: 
```
OD: -3.00 -2.50 × 135°
OS: -1.50 -1.00 × 120°
```

**Significado**:
- **-3.00**: Esférico (miopia)
- **-2.50**: Cilíndrico (astigmatismo)
- **135°**: Eixo do astigmatismo

**Como Usar**:
- Esférico → Campo "Spherical Power"
- Cilíndrico → Campo "Cylinder Power"
- Eixo → Campo "Astigmatism Axis"

### 4. Topografia Corneal
**O que é**: Mapa da curvatura corneal

**Dados Úteis**:
- **Localização do Cone**: Inferior, Inferior-Temporal, etc.
- **Irregularidade**: Índices como ISV, IVA, KI
- **Eixo Mais Íngreme**: Direção do astigmatismo

**Como Usar**:
- Localização → Campo "Cone Location"
- Irregularidade → Campo "Irregular Astigmatism"

### 5. Aberrometria (Wavefront)
**O que é**: Medida de aberrações ópticas de alta ordem

**Dados Úteis**:
- **Coma**: Aberração em forma de cometa
- **Trefoil**: Aberração triangular
- **RMS Total**: Magnitude total das aberrações

**Valores**:
- Normal: < 0.3 μm
- Leve: 0.3-0.5 μm
- Moderado: 0.5-1.5 μm
- Alto: > 1.5 μm

**Como Usar**:
- Coma → Campo "Coma Aberration Level"

---

## Seu Caso Específico

### Análise dos Seus Dados

**Paquimetria**:
- OD: 450 μm → Ceratocone Avançado (Stage 2-3)
- OS: 485 μm → Normal/Borderline

**Interpretação**:
- **Assimetria significativa** entre os olhos
- OD precisa de correção forte
- OS precisa de correção mínima ou nenhuma
- **Caso ideal para sistema binocular**

### Configuração Recomendada

#### Opção 1: Botão "My Personal Profile" (Mais Rápido)
1. Clique no botão **"👤 My Personal Profile"**
2. Sistema aplica automaticamente:
   - OD: Correções fortes (ceratocone avançado)
   - OS: Correções mínimas (normal)
   - Eixo 135° (típico inferior-temporal)
   - Contraste alto, texto grande, espaçamento amplo

#### Opção 2: Configuração Manual Detalhada
1. Clique em **"Configure Profile"**
2. Selecione **"Keratoconus"**
3. Configure:
   - **Stage**: 2 ou 3 (baseado em 450μm)
   - **Location**: Inferior-Temporal (típico)
   - **K-Reading**: Se tiver, use o valor do exame
   - **Thickness**: 450 μm
   - **Irregularity**: 4-6 D (estimado para stage 2-3)
   - **Coma**: Moderate ou High
   - **Affected Eye**: Right (OD)

4. Ative **"👁️👁️ Binocular Correction"**
   - Sistema aplica correção forte no lado direito
   - Correção mínima no lado esquerdo

---

## Dados Adicionais Úteis

### Se Você Tiver Esses Exames:

#### Topografia Pentacam/Orbscan
**Dados Importantes**:
- Kmax (K máximo)
- Localização do ponto mais fino
- Índices: ISV, IVA, KI, CKI
- Elevação posterior

**Como Usar**:
- Kmax → K-Reading
- Localização → Cone Location
- ISV/IVA alto → Irregularity alto

#### Tomografia (OCT Anterior)
**Dados Importantes**:
- Mapa paquimétrico completo
- Perfil de elevação
- Ângulo de abertura

**Como Usar**:
- Paquimetria mínima → Thickness
- Perfil ajuda a determinar Stage

#### Aberrometria
**Dados Importantes**:
- Coma vertical/horizontal
- Trefoil
- Aberração esférica
- RMS total

**Como Usar**:
- Coma > 1.0 μm → High
- Coma 0.5-1.0 μm → Moderate
- Coma < 0.5 μm → Low

---

## Interpretação de Resultados

### Paquimetria + K-Reading = Classificação

| Paquimetria | K-Reading | Stage | Correção |
|-------------|-----------|-------|----------|
| > 500 μm | < 48 D | Normal | Mínima |
| 480-500 μm | 48-50 D | Stage 1 | Leve |
| 450-480 μm | 50-53 D | Stage 2 | Moderada |
| 400-450 μm | 53-55 D | Stage 3 | Avançada |
| < 400 μm | > 55 D | Stage 4 | Severa |

**Seu Caso (OD)**:
- Paquimetria: 450 μm
- Estimativa: Stage 2-3
- Correção: Avançada

### Assimetria Entre Olhos

**Diferença de Paquimetria**:
- < 20 μm: Normal
- 20-40 μm: Leve assimetria
- **> 40 μm: Assimetria significativa** ← Seu caso (35 μm)

**Implicação**:
- Sistema binocular é **essencial**
- Cada olho precisa de correção diferente
- Lado direito precisa muito mais ajuda

---

## Como Adicionar Mais Dados

### Se Você Tiver Mais Exames

Edite o arquivo `src/presets/personal-profile.js`:

```javascript
applyMyPersonalProfile(visionAid) {
    // Adicione seus dados reais aqui
    const myData = {
        rightEye: {
            thickness: 450,        // Da paquimetria
            kReading: 52,          // Da ceratometria (se tiver)
            cylinder: -4.5,        // Da refração (se tiver)
            axis: 135,             // Da refração
            sphere: -6.0,          // Da refração
            visualAcuity: 0.3,     // Acuidade visual (se tiver)
            coma: 1.2,             // Da aberrometria (se tiver)
            location: 'inferior-temporal'
        },
        leftEye: {
            thickness: 485,
            kReading: 44,
            cylinder: -1.0,
            axis: 120,
            sphere: -2.5,
            visualAcuity: 0.8,
            coma: 0.3
        }
    };
    
    // Sistema usa esses dados automaticamente
}
```

---

## Testes e Ajustes

### Após Aplicar Seu Perfil

1. **Teste de Acuidade**:
   - Clique em "🔬 Clinical Test Mode"
   - Teste A: Consegue ler letras pequenas?
   - Compare Lens ON vs OFF

2. **Teste de Astigmatismo**:
   - Teste B: Linhas radiais ficam mais uniformes?
   - Ajuste o ângulo se necessário

3. **Teste de Ghosting**:
   - Teste C: Texto preto/branco tem menos sombras?
   - Especialmente importante para OD

### Ajustes Finos

Se precisar de mais/menos correção:

**Mais Correção OD**:
- Aumente "Irregularity" (5 → 6)
- Aumente "Text Aggressiveness" (2.0 → 2.2)
- Reduza "Saturation" (80 → 70)

**Menos Correção OS**:
- Mantenha configurações normais
- Sistema binocular já minimiza correção no lado esquerdo

---

## Limitações e Avisos

### O Sistema PODE:
✓ Usar seus dados de paquimetria
✓ Aplicar correções baseadas em espessura corneal
✓ Diferenciar olho direito vs esquerdo
✓ Ajustar intensidade por stage de ceratocone
✓ Melhorar legibilidade na tela

### O Sistema NÃO PODE:
✗ Substituir lentes de contato RGP/esclerais
✗ Corrigir visão fora da tela
✗ Parar progressão do ceratocone
✗ Substituir tratamento médico
✗ Diagnosticar condições

### Importante:
- **Continue usando suas lentes prescritas**
- **Mantenha acompanhamento oftalmológico**
- **Este sistema é apenas para telas**
- **Não substitui tratamento real**

---

## Próximos Passos

### Se Funcionar Bem:
1. Salve suas configurações (Export Metrics)
2. Ajuste fino baseado em conforto
3. Use regularmente para leitura/trabalho
4. Compartilhe feedback

### Se Precisar de Mais Dados:
Exames úteis para melhorar ainda mais:
- **Topografia corneal** (mapa completo)
- **K-readings** (curvatura exata)
- **Refração completa** (grau atualizado)
- **Aberrometria** (coma, trefoil)
- **Acuidade visual** (com/sem correção)

### Atualizações Futuras:
- Import de arquivos de topografia
- Análise de Zernike coefficients
- Tracking de progressão
- Perfis salvos na nuvem

---

## Suporte

Se tiver dúvidas ou mais dados para adicionar:
1. Abra o console (F12)
2. Veja logs detalhados
3. Use "Export Metrics" para análise
4. Ajuste parâmetros manualmente

**Seus dados são valiosos e o sistema foi projetado exatamente para casos como o seu - assimetria significativa entre os olhos!**
