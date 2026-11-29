// 마스킹된 보호 영역 위에 "🔒 보호 중" 안내 칩을 띄우는 일만 담당한다.
//
// 마스크 필터는 자식·가상요소까지 픽셀화하므로 라벨을 영역 안에 두면 함께 뭉개진다.
// 그래서 영역의 화면 위치에 맞춘 고정(position:fixed) 오버레이를 body 레벨에 띄워
// 라벨만 또렷하게 보이게 한다.
//
// 자연스러움을 위해 칩은 '지연 표시'한다 — 모자이크는 즉시 뜨지만(보안), 안내 칩은
// scheduleShow(delay) 후에야 나타난다. 잠깐 자리를 비웠다 바로 돌아오면(그 전에 hide)
// 칩은 아예 뜨지 않아 깜빡임이 없다.

// 워터마크(2147483646)보다 한 단계 아래 — 추적용 워터마크는 마스크 위에서도 보여야 한다.
const OVERLAY_Z = 2147483640
// 칩 페이드 시간. 라벨은 누출과 무관하므로 부드럽게 등장·퇴장한다.
const FADE_MS = 180
const SUBLABEL = '창으로 돌아오면 자동으로 해제돼요'
// 피그마 icon/lock_filled(828-3233) — 24px, #3D3F41
const LOCK_ICON_SVG =
  '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M6.30775 21.5C5.81058 21.5 5.385 21.323 5.031 20.969C4.677 20.615 4.5 20.1894 4.5 19.6923V10.3077C4.5 9.81058 4.677 9.385 5.031 9.031C5.385 8.677 5.81058 8.5 6.30775 8.5H7.5V6.5C7.5 5.25133 7.93783 4.18917 8.8135 3.3135C9.68917 2.43783 10.7513 2 12 2C13.2487 2 14.3108 2.43783 15.1865 3.3135C16.0622 4.18917 16.5 5.25133 16.5 6.5V8.5H17.6923C18.1894 8.5 18.615 8.677 18.969 9.031C19.323 9.385 19.5 9.81058 19.5 10.3077V19.6923C19.5 20.1894 19.323 20.615 18.969 20.969C18.615 21.323 18.1894 21.5 17.6923 21.5H6.30775ZM12 16.75C12.4858 16.75 12.899 16.5798 13.2395 16.2395C13.5798 15.899 13.75 15.4858 13.75 15C13.75 14.5142 13.5798 14.101 13.2395 13.7605C12.899 13.4202 12.4858 13.25 12 13.25C11.5142 13.25 11.101 13.4202 10.7605 13.7605C10.4202 14.101 10.25 14.5142 10.25 15C10.25 15.4858 10.4202 15.899 10.7605 16.2395C11.101 16.5798 11.5142 16.75 12 16.75ZM9 8.5H15V6.5C15 5.66667 14.7083 4.95833 14.125 4.375C13.5417 3.79167 12.8333 3.5 12 3.5C11.1667 3.5 10.4583 3.79167 9.875 4.375C9.29167 4.95833 9 5.66667 9 6.5V8.5Z" fill="#3D3F41"/></svg>'

export class MaskOverlay {
  private readonly selector: string
  private readonly label: string
  private overlays: HTMLElement[] = []
  private showTimer: number | null = null

  constructor(selector: string, label: string) {
    this.selector = selector
    this.label = label
  }

  // delayMs 뒤 안내 칩을 띄운다. 이미 예약/표시 중이면 중복 표시하지 않는다.
  scheduleShow(delayMs: number): void {
    if (this.showTimer !== null || this.overlays.length > 0) return
    if (delayMs <= 0) {
      this.show()
      return
    }
    this.showTimer = window.setTimeout(() => {
      this.showTimer = null
      this.show()
    }, delayMs)
  }

  // 예약을 취소하고 떠 있는 칩을 부드럽게 거둔다.
  hide(): void {
    this.clearShowTimer()
    const overlays = this.overlays
    this.overlays = []
    for (const overlay of overlays) {
      overlay.style.opacity = '0'
      window.setTimeout(() => overlay.remove(), FADE_MS)
    }
  }

  private show(): void {
    document
      .querySelectorAll<HTMLElement>(this.selector)
      .forEach((el) => this.addOverlay(el))
  }

  // 보호 영역의 현재 화면 위치에 맞춰 또렷한 안내 칩을 띄운다.
  // 마스킹은 '잠깐 자리를 비운' 순간에만 켜지므로 레이아웃은 사실상 고정 —
  // 적용 시점의 좌표 한 번으로 충분하다(스크롤 추적은 생략).
  private addOverlay(el: HTMLElement): void {
    const rect = el.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return

    const overlay = document.createElement('div')
    Object.assign(overlay.style, {
      position: 'fixed',
      left: `${rect.left}px`,
      top: `${rect.top}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
      display: 'grid',
      placeItems: 'center',
      pointerEvents: 'none',
      zIndex: String(OVERLAY_Z),
      opacity: '0',
      transition: `opacity ${FADE_MS}ms ease`,
      // Scrim(피그마 4866-21652) — Material/Scrim rgba(255,255,255,0.5)
      background: 'rgba(255,255,255,0.5)',
    } satisfies Partial<CSSStyleDeclaration>)

    // 안내 카드 — FEDIT 모달 언어: 흰 바탕·1px #E4E4E4·둥글기 16·Shadow/Modal(0 0 30 4%)
    // 안쪽 여백 24/32, 간격 12. 아이콘 lock_filled(피그마 828-3233) 24px를 48px 원(#F6F8FA) 안에.
    const chip = document.createElement('div')
    Object.assign(chip.style, {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '12px',
      maxWidth: '80%',
      padding: '24px 32px',
      borderRadius: '16px',
      background: '#FFFFFF',
      border: '1px solid #E4E4E4',
      boxShadow: '0 0 30px 0 rgba(0,0,0,0.04), 0 8px 24px 0 rgba(0,0,0,0.08)',
      textAlign: 'center',
      fontFamily: 'var(--font-family-base, "Pretendard Variable", sans-serif)',
      transform: 'translateY(4px)',
      transition: `transform ${FADE_MS}ms ease`,
    } satisfies Partial<CSSStyleDeclaration>)

    const icon = document.createElement('div')
    Object.assign(icon.style, {
      display: 'grid',
      placeItems: 'center',
      width: '48px',
      height: '48px',
      borderRadius: '9999px',
      background: '#F6F8FA',
    } satisfies Partial<CSSStyleDeclaration>)
    // 정적인 아이콘 마크업(사용자 입력 없음)
    icon.innerHTML = LOCK_ICON_SVG

    const text = document.createElement('div')
    Object.assign(text.style, {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '4px',
    } satisfies Partial<CSSStyleDeclaration>)

    // Title(sb)/medium 16·600·1.5·-0.08px #0B0E0F
    const title = document.createElement('div')
    title.textContent = this.label
    Object.assign(title.style, {
      fontSize: '16px',
      fontWeight: '600',
      lineHeight: '1.5',
      letterSpacing: '-0.08px',
      color: '#0B0E0F',
    } satisfies Partial<CSSStyleDeclaration>)
    // Body(md)/small 14·500·1.43·-0.07px #6F7173
    const sub = document.createElement('div')
    sub.textContent = SUBLABEL
    Object.assign(sub.style, {
      fontSize: '14px',
      fontWeight: '500',
      lineHeight: '1.43',
      letterSpacing: '-0.07px',
      color: '#6F7173',
      wordBreak: 'keep-all',
    } satisfies Partial<CSSStyleDeclaration>)

    text.append(title, sub)
    chip.append(icon, text)
    overlay.appendChild(chip)
    document.body.appendChild(overlay)
    this.overlays.push(overlay)
    // 다음 프레임에 opacity를 올려 페이드인(즉시 1로 두면 전환이 생략됨).
    // 그 사이 이미 hide됐다면 다시 띄우지 않는다.
    requestAnimationFrame(() => {
      if (!this.overlays.includes(overlay)) return
      overlay.style.opacity = '1'
      chip.style.transform = 'translateY(0)'
    })
  }

  private clearShowTimer(): void {
    if (this.showTimer === null) return
    clearTimeout(this.showTimer)
    this.showTimer = null
  }
}
