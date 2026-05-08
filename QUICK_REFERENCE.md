# Quick Reference Card
## Nơi Giấc Mơ Quay Lại - Cheat Sheet

---

## 🎮 Player Controls

```
┌─────────────────────────────────────────┐
│         KEYBOARD CONTROLS               │
├─────────────────────────────────────────┤
│ WASD / Arrow Keys  →  Move Player       │
│ E / Space          →  Interact          │
│ M                  →  Toggle Audio      │
│ R                  →  Restart Game      │
└─────────────────────────────────────────┘
```

```
┌─────────────────────────────────────────┐
│         MOBILE CONTROLS                 │
├─────────────────────────────────────────┤
│ D-Pad              →  Move Player       │
│ Green Button       →  Interact          │
│ 🔊 Button (Top)    →  Toggle Audio      │
└─────────────────────────────────────────┘
```

---

## 📊 Game Status HUD

```
┌─────────────────────────────────────────────────────────┐
│ Status Bar Layout:                                      │
├─────────────────────────────────────────────────────────┤
│ [Scene Name]    [Memories X/10]    [Will XXX%]         │
│                                                         │
│ Required Items Progress:                                │
│ [🟨] [🟨] [🟨] [🟨]   Laptop, Notes, Coffee, Key    │
│                                                         │
│ Scene Completion:                                       │
│ [🟨] [🟨] [🟨] [🟨] [🟨]   5 Scenes                 │
│                                                         │
│ Ending Prediction: SÁNG / ỔN / MỎNG                    │
│ (BRIGHT / OK / FRAGILE)                                │
└─────────────────────────────────────────────────────────┘
```

---

## 🎵 Audio System

### Volume Control

**Method 1: UI Button**
```
Click 🔊 button in top-right corner
🔊  = Audio ON
🔇  = Audio OFF
```

**Method 2: Keyboard**
```
Press M key to toggle
```

**Method 3: Game Settings**
```javascript
// In browser console:
audioManager.setMasterVolume(0.8)  // 80% volume
audioManager.setMasterVolume(0)    // Muted
```

### Audio Files

| File | Trigger | Duration |
|------|---------|----------|
| bgm-roomPast | Scene "Căn phòng năm 16" | Loop |
| bgm-city | Scene "Thành phố" | Loop |
| bgm-bridge | Scene "Cây cầu" | Loop |
| bgm-rooftop | Scene "Sân thượng" | Loop |
| bgm-roomNow | Scene "Căn phòng hiện tại" | Loop |
| sfx-collect-memory | Collect memory item | 0.5s |
| sfx-collect-item | Collect physical item | 0.4s |
| sfx-hazard-hit | Hit by hazard | 0.3s |
| sfx-transition | Scene change | 0.6s |
| sfx-ending | Game end screen | 3.0s |

---

## 🎯 Gameplay Mechanics

### Gathering Memories & Items

```
SCENE 1: Căn phòng năm 16
├─ Laptop (vật phẩm) ............ +18% will (if it's coffee)
├─ Thế giới đầu tiên (ký ức) ... +5% will
└─ Không phải quái vật (ký ức) . +5% will

SCENE 2: Thành phố
├─ Thành phố neon (ký ức) ....... +5% will
├─ Những câu nói (ký ức) ....... +5% will
├─ Hóa đơn (ký ức) ............. +5% will
└─ Bóng người (NPC) ............ -4% will

[Similar for all 5 scenes...]
```

### Hazards

```
Entity Type: Hazard (Vùng Tiếng Nói)
├─ Damage: 2-8 will points
├─ Cooldown: 54 frames between hits
├─ Damage Reduction:
│  ├─ If you have "Những câu nói": -45% damage
│  ├─ If you have "Phiên bản cũ": -45% damage
│  ├─ If you have "Người cần cứu": -50% damage
│  ├─ Per completed scene: -20% damage
│  ├─ With 3+ hazard hits: -15% damage
│  └─ With <35% will: -25% damage
└─ Min damage: 2 will points
```

### Will Management

```
GAINING WILL:
├─ Collect Memory ............ +5%
├─ Collect Notes ............. +10%
├─ Collect Coffee ............. +18%
├─ Complete Scene ............ +8%
└─ In Safe Room (2 + related memories): +2.5% per frame

LOSING WILL:
├─ Talk to NPC ............... -4%
├─ Hit by Hazard ............. -2% to -8%
├─ [Automatic loss if ≤0%] ... END (Bad ending)

WILL RANGES:
├─ 100% ← Maximum (Sáng - Bright)
├─ 70%  ← Good Ending threshold (Ỡn - OK)
├─ 40%  ← Required for final scene
└─ 0%   ← Game Over (Mong manh - Fragile)
```

---

## 🏆 Ending Conditions

### End Game Triggers

```
Terminal Access (Scene: Căn phòng hiện tại)
├─ Must have ALL 10 memories ........... ✓
├─ Must have ALL required items:
│  ├─ Laptop cũ ........................ ✓
│  ├─ Sổ phác thảo ..................... ✓
│  ├─ Lon cà phê ........................ ✓
│  └─ Build another world text ......... ✓
├─ Must have ≥40% will ................. ✓
└─ If ALL met → Interact with terminal → Ending!
```

### Ending Scores

```
SCORE CALCULATION:
├─ Memories: (X/10) × 35 points
├─ Scenes: (X/5) × 25 points
├─ Will: Will × 0.3 points
├─ Resilience: MAX(0, 10 - HazardHits) bonus
└─ Total: Sum of all above

ENDING TIERS:
├─ Score ≥90: "Giấc mơ quay lại" (SÁNG - Brightest)
├─ Score ≥70: "Một ánh đèn nhỏ" (ỔN - OK)
└─ Score <70: "Chưa tắt màn hình" (MỎNG - Fragile)
```

---

## 🚀 Developer Quick Reference

### Key Constants

```javascript
// Cooldowns (frames @ 60fps)
HAZARD_COOLDOWN = 54        // ~0.9 seconds
INTERACT_COOLDOWN = 12      // ~0.2 seconds

// Pooling
PARTICLE_POOL_SIZE = 200    // Max particles
FLOAT_TEXT_POOL_SIZE = 50   // Max float texts

// Canvas
W = 960  // Canvas width
H = 540  // Canvas height

// Game state
state.will                  // Current will (0-100)
state.memories              // Array of memory IDs
state.items                 // Array of item IDs
state.completedScenes       // Array of scene IDs
state.hazardHits            // Total hazard hits count
```

### Common Functions

```javascript
// Interaction
interact()                  // Handle E/Space key
addMemory(entity)          // Collect memory
addItem(entity)            // Collect item
setScene(id)               // Change scene with transition

// Audio
audioManager.playSound(name, vol)  // Play SFX
audioManager.playMusic(id, fade)   // Play BGM
audioManager.setMasterVolume(v)    // Set volume

// Particles
createParticles(x, y, count, color)     // Create particles
addFloatText(x, y, text)                // Show damage/text

// Game State
saveGame()                 // Save to localStorage
loadGame()                 // Load from localStorage
resetGame()                // Reset to start
```

### Object Structures

```javascript
// Player
{
  x: 72, y: 386,              // Position
  w: 22, h: 38,               // Size
  speed: 188,                 // Pixels/sec
  facing: 1,                  // -1 or 1
  walk: 0                     // Walk animation
}

// Scene
{
  id: "roomPast",
  name: "Căn phòng năm 16",
  floor: 424,                 // Ground Y
  palette: ["#10172b", ...],  // Background colors
  spawn: { x: 72, y: 386 },
  exits: [{ x, y, w, h, to, requires }],
  entities: [...]
}

// Entity
{
  kind: "memory|item|hazard|npc",
  id: "unique-id",
  label: "Display Name",
  x: 0, y: 0,
  text: "Description",
  w: 0, h: 0,                // For hazards
  damage: 6                   // For hazards
}
```

---

## 🐛 Debug Console Commands

```javascript
// Audio
audioManager.setMasterVolume(0)         // Mute
audioManager.setMasterVolume(1)         // Max volume
audioManager.playSound("collect-memory") // Test SFX

// Game State
console.log(state)                      // View all state
console.log(state.will)                 // View will %
console.log(state.memories)             // View memories
console.log(state.items)                // View items

// Teleport
setScene("city")                        // Jump to scene
player.x = 100; player.y = 200         // Move player

// Cheats (not recommended!)
state.will = 100                        // Max will
state.memories = story.flatMap(s => s.entities.filter(e => e.kind === "memory").map(e => e.id))  // Get all memories
state.items = requiredItems            // Get all items
```

---

## 📈 Performance Tips

### For Players
- Close other browser tabs
- Use a modern browser (Chrome/Firefox)
- Enable hardware acceleration
- Keep device temperature normal

### For Developers
```javascript
// Monitor performance
console.time("gameLoop");
// ... game code ...
console.timeEnd("gameLoop");

// Check memory
performance.memory.usedJSHeapSize / 1048576  // MB

// Profile
performance.mark("start");
// ... code ...
performance.mark("end");
performance.measure("myMeasure", "start", "end");
```

---

## 🎓 Tips & Tricks

### For New Players
1. **Collect all memories first** - Smallest will cost
2. **Talk to NPCs last** - They reduce will
3. **Find safe rooms** - Will slowly recovers there
4. **Listen for audio cues** - Sounds indicate item location
5. **Watch the will bar** - Plan your route before <40%

### For Speedrunners
1. Min-max will by collecting items first
2. Skip optional NPCs
3. Use shortest paths between scenes
4. Memorize hazard positions

### For Developers
1. Use Object.freeze() on config objects
2. Profile on target devices
3. Test on 2G/3G networks
4. Keep pool sizes moderate
5. Monitor memory leaks

---

## 📱 Platform-Specific Notes

### Desktop
- Use keyboard for precise controls
- Full screen recommended
- Audio works best with external speakers

### Mobile
- Use D-pad for 4-directional movement
- Ensure screen is in landscape
- Audio depends on device volume
- Battery drain minimal with audio on

### Tablet
- Touch controls scale to larger buttons
- Hybrid keyboard+touch works well
- Better performance than phones

---

## 🔗 Related Resources

- **Optimization Guide**: OPTIMIZATION_GUIDE.md
- **Full README**: README.md
- **Game Source**: game.js
- **Audio Setup**: audio-setup.js

---

**Version**: 2.0  
**Last Updated**: May 7, 2026  
**Quick Reference v1.0**

Keep this handy while playing or developing! 🎮✨
