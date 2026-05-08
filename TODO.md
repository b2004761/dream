# TODO - rà soát & tối ưu game

## Phase 1: Fix lỗi rõ ràng (không gây đổi gameplay)
- [ ] 1. Kiểm tra & sửa Float Text pooling trong `game.js` (active/pool vs floatTexts list).
- [ ] 2. Fix lỗi cú pháp CSS trong `style.css` (selector `:contains()`/`:has()` không chuẩn).

## Phase 2: Tối ưu CPU/FPS
- [ ] 3. Cache kết quả `nearestInteractive()` theo frame.
- [ ] 4. Cache `endingScore()`/HUD text để tránh tính nặng mỗi frame.
- [ ] 5. Giảm gọi hàm tốn kém trong draw loop (audit theo profiler, tối giản state changes nếu có).

## Phase 3: Audio guard & safety
- [ ] 6. Tối ưu `AudioManager.playSound/playSynth`: không tạo oscillator khi mute (masterVolume==0) hoặc sfxVolume==0.
- [ ] 7. Audit fade music & updateMusic dt để tránh volume pop.

## Phase 4: Save/Load correctness
- [ ] 8. Audit save/load: đồng bộ `fragmentsCollected`/`narrativeTracker.fragments` và các mảng theo dõi.

## Phase 5: Test checklist
- [ ] 9. Test gameplay: tương tác nhanh/hazard spam/puzzle.
- [ ] 10. Test UI: audio mute/unmute (M + button), restart/load save.
- [ ] 11. Test mobile/touch: D-pad + interact + calm.

