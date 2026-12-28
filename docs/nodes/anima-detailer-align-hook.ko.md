# Anima Detailer Align Hook

[노드 찾기](README.ko.md) · [첫 그림](../../README.ko.md) · [English](anima-detailer-align-hook.en.md)

Impact Pack의 **DetailerForEach**에서 잘라낸 영역을 32픽셀 단위로 맞추려면 이 노드를 `detailer_hook`에 연결하고 `alignment`를 `32`로 설정하세요.

`EasyUse Anima/Detailer`

![Anima Detailer Align Hook](../images/nodes/anima-detailer-align-hook.png)

## 주요 동작

- `alignment=32`는 crop sampling width/height를 32배수로 올림 보정합니다.
- ANIMA/Spectrum workflow에서 16채널 VAE나 특수 VAE 경로가 32배수가 아닌 crop
  크기에서 실패하는 문제를 줄이기 위한 옵션입니다.
- 기존 `detailer_hook`을 연결하면 기존 hook 동작을 먼저 실행한 뒤 크기 정렬을
  적용합니다.
- `alignment=none`은 Impact Pack 원본 crop 크기를 유지합니다.
