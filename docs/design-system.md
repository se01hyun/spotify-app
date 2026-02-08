# SpotifySync Design System

프로젝트 UI/UX 작업 시 참조용 디자인 시스템. Tailwind CSS 4 기반.

## Color Tokens

```js
// tailwind.config.js extend.colors
{
  'spotify-green': '#1DB954',
  'spotify-green-light': '#1ed760',
  'spotify-green-bright': '#1FDF64',
  'spotify-dark': '#121212',
  'spotify-card': '#181818',
  'spotify-card-hover': '#202020',
  'spotify-border': '#282828',
  'spotify-gray': '#B3B3B3',
  'spotify-gray-dark': '#6a6a6a',
  'spotify-light-gray': '#535353',
  'card-purple': '#A259FF',
  'card-purple-light': '#B06AFF',
  'deep-purple': '#5038A0',
  'accent-pink': '#FF6B9D',
  'accent-pink-light': '#FF7DAA',
}
```

## Typography

```css
font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
```

Google Fonts:
```html
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
```

## Custom Components

### Mesh Gradient Background

어두운 배경에 녹색/보라색 그라데이션 오버레이.

```css
.mesh-bg {
  position: fixed;
  inset: 0;
  z-index: 0;
  background: #121212;
}
.mesh-bg::before {
  content: '';
  position: absolute;
  top: -20%;
  left: -10%;
  width: 60%;
  height: 60%;
  background: radial-gradient(circle, rgba(29, 185, 84, 0.15) 0%, transparent 70%);
  filter: blur(80px);
}
.mesh-bg::after {
  content: '';
  position: absolute;
  bottom: -20%;
  right: -10%;
  width: 60%;
  height: 60%;
  background: radial-gradient(circle, rgba(80, 56, 160, 0.15) 0%, transparent 70%);
  filter: blur(80px);
}
```

### Glass Card

```css
.glass-card {
  background: rgba(255, 255, 255, 0.05);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
}
```

### Glow Effects

Host (Green):
```css
.host-glow {
  border: 1px solid rgba(29, 185, 84, 0.5);
  box-shadow:
    0 0 40px rgba(29, 185, 84, 0.15),
    0 0 80px rgba(29, 185, 84, 0.1),
    0 8px 32px rgba(0, 0, 0, 0.4);
}
.host-glow:hover {
  border-color: rgba(29, 185, 84, 0.8);
  box-shadow:
    0 0 60px rgba(29, 185, 84, 0.25),
    0 0 100px rgba(29, 185, 84, 0.15),
    0 12px 40px rgba(0, 0, 0, 0.5);
  transform: translateY(-4px);
}
```

Guest (Purple):
```css
.guest-glow {
  border: 1px solid rgba(162, 89, 255, 0.5);
  box-shadow:
    0 0 40px rgba(162, 89, 255, 0.15),
    0 0 80px rgba(162, 89, 255, 0.1),
    0 8px 32px rgba(0, 0, 0, 0.4);
}
.guest-glow:hover {
  border-color: rgba(162, 89, 255, 0.8);
  box-shadow:
    0 0 60px rgba(162, 89, 255, 0.25),
    0 0 100px rgba(162, 89, 255, 0.15),
    0 12px 40px rgba(0, 0, 0, 0.5);
  transform: translateY(-4px);
}
```

### Gradient Buttons

```css
.btn-spotify-green {
  background: linear-gradient(90deg, #1DB954 0%, #1ed760 100%);
}
.btn-spotify-green:hover {
  background: linear-gradient(90deg, #1ed760 0%, #22e065 100%);
  transform: translateY(-4px);
  box-shadow: 0 8px 24px rgba(29, 185, 84, 0.4);
}

.btn-purple-pink {
  background: linear-gradient(90deg, #A259FF 0%, #FF6B9D 100%);
}
.btn-purple-pink:hover {
  background: linear-gradient(90deg, #B06AFF 0%, #FF7DAA 100%);
  transform: translateY(-4px);
  box-shadow: 0 8px 24px rgba(162, 89, 255, 0.4);
}
```

### Solid Button (Dashboard Style)

```css
.btn-primary {
  background: #1FDF64;
  color: #000;
  border-radius: 500px; /* pill shape */
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 1px;
}
.btn-primary:hover {
  background: #1ed760;
  transform: scale(1.02);
}

.btn-secondary {
  background: transparent;
  color: #fff;
  border: 2px solid #535353;
  border-radius: 500px;
}
.btn-secondary:hover {
  border-color: #fff;
  transform: scale(1.02);
}
```

### Icon Backgrounds

```css
.icon-green  { background: rgba(29, 185, 84, 0.15); }
.icon-blue   { background: rgba(59, 130, 246, 0.15); }
.icon-purple { background: rgba(162, 89, 255, 0.15); }
.icon-pink   { background: rgba(255, 107, 157, 0.15); }
```

### Status Badge

```css
.status-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: #1FDF64;
  color: #000;
  padding: 6px 16px;
  border-radius: 16px;
  font-size: 13px;
  font-weight: 700;
}
```

### Pulse Animation

```css
@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}
.pulse { animation: pulse 2s ease-in-out infinite; }
```

## Component Patterns

### Card

```
bg: #181818
border: 1px solid #282828
border-radius: 16px
padding: 24px
hover: bg #202020, border-color #1FDF64
```

### Device Item (List)

```
bg: #282828
border-radius: 12px
padding: 20px
hover: bg #333, translateX(4px)
active: border 2px solid #1FDF64, bg rgba(31, 223, 100, 0.1)
```

### User Avatar

```
size: 40px
border-radius: 50%
background: linear-gradient(135deg, #1FDF64 0%, #1ed760 100%)
text: #000, font-weight 700
```

## Transition Defaults

```css
transition: all 0.2s ease;  /* fast interactions */
transition: all 0.3s ease;  /* card hover, button effects */
```

## Responsive Breakpoints

Tailwind 기본값 사용:
- `md`: 768px (cards 2열 → 1열)
- `sm`: 640px (padding 축소)
- 480px (커스텀): 헤더/카드 축소

## Z-Index Scale

```
0: mesh-bg
10: main content
```
