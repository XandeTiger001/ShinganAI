# Binocular Correction System

## Overview
Sistema avançado de correção binocular que rastreia cada olho independentemente e aplica correções específicas baseadas em:
- **Distância da tela** (acomodação)
- **Ângulo de visão** (distorção periférica)
- **Posição do olhar** (correção regional)
- **Perfil individual de cada olho** (anisometropia)

---

## Conceitos Fundamentais

### Visão Binocular
- Cada olho vê uma perspectiva ligeiramente diferente
- O cérebro funde as duas imagens (fusão binocular)
- Diferenças entre os olhos (anisometropia) são comuns
- Lentes progressivas e multifocais consideram isso

### Parâmetros Medidos

#### 1. Distância da Tela (Z-axis)
**Medição**: 30-100 cm
**Método**: Largura facial normalizada (face maior = mais perto)
**Impacto**: 
- Perto (< 50cm): +20% contraste, +30% sharpness
- Longe (> 70cm): -10% contraste

#### 2. Posição do Olhar (X, Y)
**Medição**: Coordenadas 0-1 na tela
**Método**: Posição da íris relativa ao centro do olho
**Impacto**:
- Olho esquerdo: realça lado esquerdo
- Olho direito: realça lado direito

#### 3. Ângulo de Visão
**Horizontal**: -30° a +30°
**Vertical**: -20° a +20°
**Cálculo**: `atan2(posição_tela - centro, distância)`
**Impacto**:
- Visão periférica (>15°): +15% contraste, +20% sharpness
- Visão central (<5°): correção mínima

#### 4. Vergência (Convergência Ocular)
**Medição**: Diferença angular entre os olhos
**Significado**: Quanto os olhos convergem para focar
**Impacto**:
- Alta vergência (perto): +15% correção
- Baixa vergência (longe): correção padrão

---

## Arquitetura do Sistema

### Três Zonas de Correção

```
┌─────────────────────────────────────┐
│  LEFT EYE    │   FUSION   │  RIGHT  │
│   ZONE       │    ZONE    │  EYE    │
│              │            │  ZONE   │
│  (0-50%)     │  (25-75%)  │ (50-100%)│
└─────────────────────────────────────┘
```

#### Left Eye Zone (0-50%)
- Correção otimizada para olho esquerdo
- Realce baseado em gaze.x do olho esquerdo
- Borda verde para debug

#### Right Eye Zone (50-100%)
- Correção otimizada para olho direito
- Realce baseado em gaze.x do olho direito
- Borda azul para debug

#### Binocular Fusion Zone (25-75%)
- Média das correções de ambos os olhos
- Considera vergência (convergência)
- Zona de visão binocular confortável

---

## Algoritmos de Correção

### 1. Distance-Based Correction (Acomodação)
```javascript
optimalDistance = 60cm
deviation = |distance - optimal|
deviationFactor = deviation / optimal

if (distance < optimal):
    contrast += deviationFactor * 20
    sharpness += deviationFactor * 30
    brightness += deviationFactor * 5
else:
    contrast -= deviationFactor * 10
    brightness -= deviationFactor * 5
```

**Fundamento Óptico**: 
- Perto: olho precisa acomodar mais (músculo ciliar)
- Longe: menos acomodação, mas menor resolução angular

### 2. Angle-Based Correction (Distorção Periférica)
```javascript
totalAngle = sqrt(horizontal² + vertical²)
peripheralFactor = min(totalAngle / 30, 1)

contrast += peripheralFactor * 15
sharpness += peripheralFactor * 20
brightness -= peripheralFactor * 5
```

**Fundamento Óptico**:
- Visão periférica tem menor acuidade
- Aberrações ópticas aumentam na periferia
- Lentes asféricas compensam isso

### 3. Gaze-Based Correction (Preferência Ocular)
```javascript
isLeftEye ? preferredSide = (1 - gaze.x) : gaze.x
confidence = clamp(preferredSide, 0, 1)

contrast += confidence * 10
sharpness += confidence * 15
```

**Fundamento Óptico**:
- Cada olho vê melhor "seu lado"
- Dominância ocular natural
- Reduz conflito binocular

### 4. Vergence-Based Correction (Fusão Binocular)
```javascript
vergence = |leftEye.angle.horizontal - rightEye.angle.horizontal|
vergenceFactor = min(vergence / 10, 1)

fusionContrast = 100 + (vergenceFactor * 15)
fusionBrightness = 100 + (vergenceFactor * 5)
```

**Fundamento Óptico**:
- Alta vergência = visão próxima (leitura)
- Baixa vergência = visão distante
- Zona de Panum (fusão confortável)

---

## Comparação com Sistemas Reais

### Lentes Progressivas
**Real**: Diferentes zonas de correção (longe/perto/intermediário)
**Digital**: Correção baseada em distância e ângulo de visão

### Lentes Asféricas
**Real**: Reduz aberrações periféricas
**Digital**: Aumenta correção em ângulos maiores

### Prismas Ópticos
**Real**: Corrige desvios de alinhamento ocular
**Digital**: Ajusta correção baseada em vergência

### Anisometropia (Olhos Diferentes)
**Real**: Prescrições diferentes para cada olho
**Digital**: Perfis de correção independentes por olho

---

## Uso do Sistema

### Ativação
1. Ative "Eye Tracking" primeiro
2. Ative "👁️👁️ Binocular Correction"
3. Permita acesso à câmera
4. Posicione-se a 50-70cm da tela
5. Observe as informações de debug

### Informações de Debug
```
Left Eye:                Right Eye:
Distance: 58.3 cm        Distance: 59.1 cm
Gaze: (35%, 48%)         Gaze: (62%, 50%)
H: -8.2°, V: -2.1°       H: 12.5°, V: -1.8°

Vergence: 20.7° | Avg Distance: 58.7 cm
```

**Interpretação**:
- **Distance**: Distância estimada de cada olho
- **Gaze**: Onde cada olho está olhando na tela
- **H/V**: Ângulos horizontal e vertical
- **Vergence**: Convergência ocular (alto = perto)

### Configuração Individual dos Olhos
Use o modal "Configure Profile" para definir:
- Condição de cada olho (miopia, astigmatismo, ceratocone)
- Severidade individual
- Eixo de astigmatismo por olho
- Olho afetado (OD/OS/OU)

---

## Landmarks do MediaPipe Face Mesh

### Olho Esquerdo
- **33**: Canto externo
- **133**: Canto interno
- **159**: Pálpebra superior
- **145**: Pálpebra inferior
- **468**: Centro da íris (refineLandmarks)

### Olho Direito
- **263**: Canto externo
- **362**: Canto interno
- **386**: Pálpebra superior
- **374**: Pálpebra inferior
- **473**: Centro da íris (refineLandmarks)

### Referências Faciais
- **234**: Têmpora esquerda
- **454**: Têmpora direita
- **1**: Ponta do nariz

---

## Limitações e Considerações

### O que o Sistema PODE Fazer:
✓ Rastrear cada olho independentemente
✓ Estimar distância da tela
✓ Calcular ângulos de visão
✓ Aplicar correções regionais diferentes
✓ Compensar anisometropia (olhos diferentes)
✓ Simular lentes progressivas digitalmente

### O que o Sistema NÃO PODE Fazer:
✗ Medir refração real (precisa de refratômetro)
✗ Detectar doenças oculares
✗ Substituir exame oftalmológico
✗ Corrigir visão fora da tela
✗ Funcionar sem câmera
✗ Rastrear com precisão > 100cm

### Precisão Esperada:
- **Distância**: ±10 cm
- **Ângulo**: ±5°
- **Gaze**: ±10% da tela
- **Vergência**: ±3°

---

## Otimizações de Performance

### Temporal Smoothing
- Transições suaves (0.1s ease-out)
- Evita mudanças bruscas
- Reduz fadiga visual

### Update Rate
- Face Mesh: 30 FPS
- Correções: Aplicadas em tempo real
- Debug Info: Atualizado a cada 500ms

### Overlay Layers
- Z-index 24-25 (acima do conteúdo)
- Pointer-events: none (não bloqueia interação)
- Backdrop-filter (GPU-accelerated)

---

## Casos de Uso

### 1. Anisometropia
**Cenário**: Olho direito -3.0D, olho esquerdo -1.5D
**Solução**: Configure perfis diferentes para cada olho
**Resultado**: Cada lado da tela recebe correção apropriada

### 2. Astigmatismo Oblíquo Bilateral
**Cenário**: OD 120°, OS 60°
**Solução**: Eixos diferentes por olho
**Resultado**: Sharpening direcional independente

### 3. Ceratocone Unilateral
**Cenário**: Olho direito com ceratocone, esquerdo normal
**Solução**: Correção forte apenas no lado direito
**Resultado**: Visão balanceada

### 4. Leitura Prolongada
**Cenário**: Distância < 50cm, alta vergência
**Solução**: Aumento automático de contraste e tamanho
**Resultado**: Reduz fadiga em leitura próxima

---

## Pesquisa e Referências

### Conceitos Oftalmológicos:
- **Acomodação**: Mudança de foco para diferentes distâncias
- **Vergência**: Movimento convergente/divergente dos olhos
- **Fusão Binocular**: Combinação das imagens dos dois olhos
- **Anisometropia**: Diferença de refração entre os olhos
- **Zona de Panum**: Área de fusão binocular confortável

### Tecnologias Utilizadas:
- **MediaPipe Face Mesh**: 468 landmarks faciais + íris
- **Backdrop Filter**: Correções via CSS (GPU)
- **Canvas API**: Processamento de imagem
- **WebGL**: Aceleração por GPU (futuro)

### Inspiração em Lentes Reais:
- Varilux (lentes progressivas)
- Zeiss Individual (lentes personalizadas)
- Essilor Eyezen (lentes para telas)
- Hoya Sync III (lentes para dispositivos digitais)

---

## Desenvolvimento Futuro

### Planejado:
1. **Calibração IPD**: Medir distância interpupilar real
2. **Perfis Salvos**: Salvar configurações por usuário
3. **Modo Noturno**: Ajustes para baixa luminosidade
4. **Correção Cromática**: Compensar aberração cromática
5. **Integração WebXR**: Suporte para VR/AR

### Experimental:
1. **Predição de Movimento**: Antecipar movimento do olhar
2. **Foveated Rendering**: Maior qualidade no centro do olhar
3. **Depth Estimation**: Estimar profundidade 3D
4. **Blink Detection**: Pausar correções durante piscadas

---

## Troubleshooting

### Problema: Distância incorreta
**Solução**: Ajuste a iluminação, posicione-se frontalmente

### Problema: Gaze impreciso
**Solução**: Calibre olhando para os cantos da tela

### Problema: Correções muito fortes
**Solução**: Reduza a severidade nas configurações

### Problema: Lag/Atraso
**Solução**: Feche outras abas, reduza resolução da câmera

### Problema: Não detecta olhos
**Solução**: Melhore iluminação, remova óculos escuros

---

## Conclusão

O sistema de correção binocular representa um avanço significativo sobre correções globais, permitindo:
- **Personalização por olho** (anisometropia)
- **Adaptação à distância** (acomodação)
- **Compensação angular** (distorção periférica)
- **Otimização regional** (preferência ocular)

Inspirado em lentes progressivas e sistemas de realidade virtual, o sistema oferece uma experiência visual mais natural e confortável para usuários com diferentes necessidades em cada olho.

**Nota**: Este é um sistema assistivo para visualização em tela. Não substitui correção óptica real ou exame oftalmológico.
