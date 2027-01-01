# Easy Use CFG Cutoff

[노드 찾기](README.ko.md) · [English](easy-use-cfg-cutoff.en.md)

Anima와 MOSS에서 구도가 잡힌 뒤 네거티브 조건 계산을 줄여 보는 옵션입니다. 같은 시드에서도 가는 선이나 색, 글자 모양이 달라질 수 있습니다.

## 연결하기

- **AiO**에서는 **Easy Use CFG Cutoff Hook**을 생성기의 `aio_hook`에 연결합니다. 1차 생성에만 적용됩니다. 이미 다른 Hook을 쓰고 있으면 **Anima AiO Hook Combine**으로 묶습니다.
- **일반 워크플로우**에서는 **Easy Use CFG Cutoff**를 MODEL 선에 연결합니다. 출력은 KSampler의 `model`로 보냅니다. 후속 샘플러에 적용하고 싶지 않으면 그쪽에는 원래 모델을 연결하세요.

두 노드 중 한 가지를 고르세요. 시작값 **0.75**로 한 장 뽑고 **1.00**으로 비교하세요. 1.00은 끈 상태입니다. 손이나 글자가 달라지면 1에 가깝게 올리세요.

## 어떻게 적용되나요?

ComfyUI의 [CFG Override](https://github.com/Comfy-Org/ComfyUI/blob/v0.50.0/comfy_extras/nodes_custom_sampler.py#L1146-L1184)를 사용합니다. `cutoff`부터 끝까지 CFG를 1로 바꿉니다. 0.75는 전체 노이즈 일정 기준입니다. 스케줄러와 denoise에 따라 실제로 바뀌는 스텝 수가 다릅니다.

CFG 1 최적화가 가능한 경우 네거티브 예측을 생략합니다. Krea2 Turbo처럼 처음부터 CFG 1이면 줄일 연산이 없습니다. 일반 CFG를 사용하는 샘플러에서 확인했습니다. DualCFGGuider처럼 강도를 따로 관리하는 가이더에는 적용하지 마세요. 같은 구간에 다른 CFG 조절 노드가 있거나 네거티브 예측이 꼭 필요한 보정을 쓰면 먼저 분리해 비교하세요.
