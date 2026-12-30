# MOSS L32와 문구 가중치

[노드 찾기](README.ko.md) · [MOSS 프롬프트 스튜디오](moss-prompt-studio.ko.md) · [English](moss-text-encode.en.md)

**일반 KSampler에서는 긍정용 CLIP Text Encode 한 개만 교체하세요.** 두 노드 모두 `EasyUse Anima/Prompt`에 있습니다. CLIP은 Qwen3.5 9B를 `moss_image` 유형으로 불러오세요. 별도 L32 모델이나 외부 확장은 필요 없습니다.

| 하고 싶은 일 | 사용할 노드 | 레이어 |
| --- | --- | --- |
| L32만 적용 | MOSS L32 텍스트 인코딩 | 기본값 `L32 + α = 1.23` |
| 문구만 강조하거나 약화 | MOSS 문구 가중치 + L32 | 기본값 `Off` |
| 문구 가중치와 L32 함께 적용 | MOSS 문구 가중치 + L32 | `L32` 또는 `L32 + α = 1.23` |

**AiO를 쓰고 있다면** 기존 연결을 유지하고 [AiO Generator (MOSS)](anima-aio-generator.ko.md#moss)에서 **⋯ → 고급 옵션 → Conditioning**을 여세요. 여기서 MossYume L32와 문구 가중치를 따로 켭니다. 독립 노드를 추가할 필요가 없습니다.

## L32만 쓸 때

```mermaid
flowchart LR
  M["MOSS MODEL"] -->|model| K["KSampler"]
  C["CLIP"] --> L["MOSS L32 텍스트 인코딩"]
  L -->|positive| K
  C --> N["CLIP Text Encode · 네거티브"]
  N -->|negative| K
```

노드에 긍정 문장을 씁니다. `L32`는 마지막 블록의 출력을 정규화해 기본 인코딩과 결과가 비슷할 수 있습니다. `L32 + α = 1.23`은 마지막 블록이 바꾼 부분만 1.23배로 키웁니다. 같은 시드에서 `Off`와 비교해 보세요.

## 문구 가중치를 쓸 때

```mermaid
flowchart LR
  M["MOSS MODEL"] --> W["MOSS 문구 가중치 + L32"]
  C["CLIP"] --> W
  W -->|model| K["KSampler"]
  W -->|positive| K
  C --> N["CLIP Text Encode · 네거티브"]
  N -->|negative| K
```

**출력 두 개를 모두 연결하세요.** 특히 문구를 약하게 하거나 음수로 지정할 때는 샘플러가 이 노드의 MODEL을 써야 합니다. LoRA를 쓴다면 LoRA 적용 후의 MODEL과 CLIP을 넣으세요. 잠재 이미지와 VAE 연결은 그대로 둡니다.

`A woman carrying a (pink bouquet:1.3) in light (fog:0.5)`

가중치 강도는 1로 시작하세요. 위 문장은 분홍색 꽃다발을 강조하고 안개를 약하게 합니다. 레이어를 `Off`로 둬도 문구 가중치는 적용됩니다. 강도 0은 가중치 표기를 제거하고 `[rain|snow]` 혼합은 유지합니다.

## 스튜디오 문장을 연결할 때

[MOSS 프롬프트 스튜디오](moss-prompt-studio.ko.md)의 `positive_prompt`(STRING)를 선택한 노드의 `text`에, `negative_prompt`를 기존 네거티브 CLIP Text Encode에 연결하세요. 박스가 있으면 Studio 해상도와 잠재 이미지 크기를 맞추세요. 이 문자열은 PE 적용 전입니다. 칸별 PE는 **Studio → 프롬프트 강화 설정 → Input → AiO**에서 실행합니다.
