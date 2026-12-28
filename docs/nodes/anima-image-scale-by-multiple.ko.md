# Anima Image Scale By Multiple

[노드 찾기](README.ko.md) · [첫 그림](../../README.ko.md) · [English](anima-image-scale-by-multiple.en.md)

이미지 크기를 32의 배수로 맞추려면 `multiple`을 `32`로 놓고 `scale_by`에 원하는 배율을 입력하세요. 비율을 유지하며 크기를 조정하므로 실제 배율은 `applied_scale`에서 확인하세요.

`EasyUse Anima/Image`

입력 `image` · `scale_by` · `upscale_method` · `multiple` · `max_long_edge`

출력 `image` · `width` · `height` · `applied_scale`

## 주요 동작

- `scale_by`는 요청 배율이고, 실제 적용 배율은 선택한 `multiple`에 맞는 가장
  가까운 값으로 보정됩니다.
- `multiple=32`는 ANIMA/Spectrum 계열 Highres 흐름에서 기본적으로 안전한 값입니다.
- `max_long_edge`를 0보다 크게 설정하면 긴 변이 이 값을 넘지 않는 유효 크기 중
  요청 배율에 가장 가까운 크기를 선택합니다.
- 제한 안에서 확대할 수 없으면 배수 조건을 만족하는 더 작은 크기를 선택합니다.
  제한이 선택한 배수보다 작으면 유효 크기가 없으므로 입력 오류를 표시합니다.
- 최종 크기와 실제 적용 배율은 `width`, `height`, `applied_scale` 출력으로 확인할
  수 있습니다.

## 사용 위치

Highres 전후 이미지 크기를 안정적으로 맞추거나, downstream 노드가 특정 배수의
width/height를 요구할 때 이미지 입력 앞에 연결합니다.
